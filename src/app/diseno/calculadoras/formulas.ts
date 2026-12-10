/**
 * Fórmulas de las calculadoras de tránsito y despidos, copiadas tal cual de
 * /admin/calculator/accidents-transit y /admin/calculator/dismissal para que
 * den exactamente los mismos números (incluido el manejo de fechas con
 * `new Date(str)` del original). La LRT usa directamente @/lib/lrt/calculo.
 */

export interface InteresFila {
	año: number;
	dias: number;
	interesDiario: number;
	interesDelAño: number;
}

/** Interés simple por año calendario, como en tránsito y despidos (hasta = vacío → hoy). */
export function interesesSimples(capital: number, tasaAnual: number, desde: string, hasta?: string): InteresFila[] {
	if (!desde || capital <= 0) return [];
	const fechaInicio = new Date(desde);
	const fechaFin = hasta ? new Date(hasta) : new Date();
	const añoInicio = fechaInicio.getFullYear();
	const añoFin = fechaFin.getFullYear();
	const filas: InteresFila[] = [];
	for (let año = añoInicio; año <= añoFin; año++) {
		let diasDelAño = 0;
		if (año === añoInicio && año === añoFin) {
			diasDelAño = Math.ceil((fechaFin.getTime() - fechaInicio.getTime()) / (1000 * 60 * 60 * 24));
		} else if (año === añoInicio) {
			const finDelAño = new Date(año, 11, 31, 23, 59, 59);
			diasDelAño = Math.ceil((finDelAño.getTime() - fechaInicio.getTime()) / (1000 * 60 * 60 * 24)) + 1;
		} else if (año === añoFin) {
			const inicioDelAño = new Date(año, 0, 1);
			diasDelAño = Math.ceil((fechaFin.getTime() - inicioDelAño.getTime()) / (1000 * 60 * 60 * 24)) + 1;
		} else {
			diasDelAño = año % 4 === 0 && (año % 100 !== 0 || año % 400 === 0) ? 366 : 365;
		}
		const interesDiario = (capital * (tasaAnual / 100)) / 365;
		filas.push({ año, dias: diasDelAño, interesDiario, interesDelAño: interesDiario * diasDelAño });
	}
	return filas;
}

// ── Accidente de tránsito ───────────────────────────────────────────

export type Formula = "vuotto" | "mendez" | "las_heras";

export const FORMULAS: { value: Formula; label: string }[] = [
	{ value: "vuotto", label: "Vuotto" },
	{ value: "mendez", label: "Méndez" },
	{ value: "las_heras", label: "Las Heras - Requena" },
];

export interface Rubro {
	id: string;
	nombre: string;
	monto: number | null;
	esCalculado: boolean;
}

export const RUBROS_DEFAULT: Rubro[] = [
	{ id: "incapacidad", nombre: "Incapacidad sobreviniente", monto: null, esCalculado: true },
	{ id: "dano_moral", nombre: "Daño moral", monto: null, esCalculado: false },
	{ id: "gastos_medicos", nombre: "Gastos médicos", monto: null, esCalculado: false },
	{ id: "dano_psicologico", nombre: "Daño psicológico", monto: null, esCalculado: false },
	{ id: "dano_estetico", nombre: "Daño estético", monto: null, esCalculado: false },
];

export function calcularTransito(p: {
	monthlyIncome: number | null;
	includeSAC: boolean;
	customerAge: number | null;
	retirementAge: number;
	disabilityPercentage: number | null;
	pureInterestRate: number;
	formulaType: Formula;
	activar20Porciento: boolean;
}) {
	const ingresoAnual = p.monthlyIncome ? p.monthlyIncome * (p.includeSAC ? 13 : 12) : 0;
	const ingresoMensualAjustado = ingresoAnual / 12;
	const anosRestantes = !p.customerAge || p.customerAge >= p.retirementAge ? 0 : p.retirementAge - p.customerAge;

	let capitalIncapacidad = 0;
	if (ingresoMensualAjustado && p.disabilityPercentage && anosRestantes > 0) {
		const i = p.pureInterestRate / 100;
		const n = anosRestantes;
		const A = ingresoMensualAjustado;
		const incap = p.disabilityPercentage / 100;
		if (i <= 0) capitalIncapacidad = A * n * 12 * incap;
		else if (p.formulaType === "vuotto" || p.formulaType === "mendez") {
			// C = A × (1 - V^n) / i × incapacidad, V = 1 / (1 + i)
			const V = 1 / (1 + i);
			capitalIncapacidad = ((A * (1 - V ** n)) / i) * incap;
		} else if (p.formulaType === "las_heras") {
			// C = A × 12 × (1 - (1+i)^-n) / i × incapacidad
			const factor = (1 - (1 + i) ** -n) / i;
			capitalIncapacidad = A * 12 * factor * incap;
		}
	}
	const veintePorCiento = p.activar20Porciento ? capitalIncapacidad * 0.2 : 0;
	return { ingresoAnual, ingresoMensualAjustado, anosRestantes, capitalIncapacidad, veintePorCiento, totalIncapacidadConAdicional: capitalIncapacidad + veintePorCiento };
}

// ── Despido ─────────────────────────────────────────────────────────

export type TipoDespido = "sin_causa" | "indirecto" | "con_causa" | "renuncia";

export const TIPO_DESPIDO_OPTIONS: { value: TipoDespido; label: string }[] = [
	{ value: "sin_causa", label: "Despido sin causa" },
	{ value: "indirecto", label: "Despido indirecto" },
	{ value: "con_causa", label: "Despido con causa" },
	{ value: "renuncia", label: "Renuncia" },
];

export function calcularAntiguedad(fechaIngreso: string, fechaEgreso: string) {
	const cero = { years: 0, months: 0, days: 0, totalMonths: 0, yearsForCalc: 0 };
	if (!fechaIngreso || !fechaEgreso) return cero;
	const start = new Date(fechaIngreso);
	const end = new Date(fechaEgreso);
	if (end <= start) return cero;
	let years = end.getFullYear() - start.getFullYear();
	let months = end.getMonth() - start.getMonth();
	let days = end.getDate() - start.getDate();
	if (days < 0) {
		months--;
		days += new Date(end.getFullYear(), end.getMonth(), 0).getDate();
	}
	if (months < 0) {
		years--;
		months += 12;
	}
	const totalMonths = years * 12 + months;
	// Art. 245: cada año o fracción mayor a 3 meses, mínimo 1
	let yearsForCalc = years;
	if (months > 3 || (months === 3 && days > 0)) yearsForCalc++;
	if (yearsForCalc < 1 && totalMonths >= 0) yearsForCalc = 1;
	return { years, months, days, totalMonths, yearsForCalc };
}

export function formatAntiguedad(a: { years: number; months: number; days: number }) {
	const parts: string[] = [];
	if (a.years > 0) parts.push(`${a.years} año${a.years > 1 ? "s" : ""}`);
	if (a.months > 0) parts.push(`${a.months} mes${a.months > 1 ? "es" : ""}`);
	if (a.days > 0) parts.push(`${a.days} día${a.days > 1 ? "s" : ""}`);
	return parts.length > 0 ? parts.join(", ") : "—";
}

export function calcularDespido(p: {
	fechaIngreso: string;
	fechaEgreso: string;
	mejorRemuneracion: number | null;
	topeCCT: number | null;
	tipoDespido: TipoDespido;
	activarArt2_25323: boolean;
	activarArt1_25323: boolean;
	activarArt80: boolean;
	activarDobleIndem: boolean;
}) {
	const { fechaEgreso, mejorRemuneracion, topeCCT } = p;
	const antiguedad = calcularAntiguedad(p.fechaIngreso, fechaEgreso);
	const esIndemnizable = p.tipoDespido === "sin_causa" || p.tipoDespido === "indirecto";
	const salarioDiario = (mejorRemuneracion || 0) / 30;
	const egreso = fechaEgreso ? new Date(fechaEgreso) : null;

	const diasTrabajadosMes = egreso ? egreso.getDate() : 0;
	const montoDiasTrabajados = salarioDiario * diasTrabajadosMes;

	let sacProporcional = 0;
	if (egreso && mejorRemuneracion) {
		const month = egreso.getMonth();
		const semesterStart = month < 6 ? new Date(egreso.getFullYear(), 0, 1) : new Date(egreso.getFullYear(), 6, 1);
		const daysInSemester = Math.ceil((egreso.getTime() - semesterStart.getTime()) / (1000 * 60 * 60 * 24));
		const totalSemesterDays = month < 6 ? 181 : 184;
		sacProporcional = (mejorRemuneracion / 2) * (daysInSemester / totalSemesterDays);
	}

	let vacaciones = 0;
	if (egreso && p.fechaIngreso && mejorRemuneracion) {
		const totalYears = antiguedad.years;
		let diasVacaciones = 14;
		if (totalYears > 20) diasVacaciones = 35;
		else if (totalYears > 10) diasVacaciones = 28;
		else if (totalYears > 5) diasVacaciones = 21;
		const startOfYear = new Date(egreso.getFullYear(), 0, 1);
		const daysInYear = Math.ceil((egreso.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24));
		const propDays = (diasVacaciones * daysInYear) / 365;
		// Art. 155: salario / 25 por día de vacación
		vacaciones = (propDays * mejorRemuneracion) / 25;
	}
	const sacSobreVacaciones = vacaciones / 12;

	let preaviso = 0;
	if (esIndemnizable && mejorRemuneracion) {
		if (antiguedad.totalMonths < 3) preaviso = salarioDiario * 15;
		else if (antiguedad.totalMonths < 60) preaviso = mejorRemuneracion;
		else preaviso = mejorRemuneracion * 2;
	}
	const sacSobrePreaviso = preaviso / 12;

	let integracion = 0;
	let diasIntegracion: number | null = null;
	if (egreso) {
		const lastDay = new Date(egreso.getFullYear(), egreso.getMonth() + 1, 0).getDate();
		diasIntegracion = egreso.getDate() === lastDay ? 0 : lastDay - egreso.getDate();
		if (esIndemnizable && mejorRemuneracion && diasIntegracion > 0) integracion = salarioDiario * diasIntegracion;
	}
	const sacSobreIntegracion = integracion / 12;

	const art245 = esIndemnizable && mejorRemuneracion ? (topeCCT ? Math.min(mejorRemuneracion, topeCCT) : mejorRemuneracion) * antiguedad.yearsForCalc : 0;

	const multaArt2_25323 = p.activarArt2_25323 ? (preaviso + integracion + art245) * 0.5 : 0;
	const multaArt1_25323 = p.activarArt1_25323 ? art245 : 0;
	const multaArt80 = p.activarArt80 ? (mejorRemuneracion || 0) * 3 : 0;
	const dobleIndem = p.activarDobleIndem ? art245 : 0;

	const totalLiquidacionFinal = montoDiasTrabajados + sacProporcional + vacaciones + sacSobreVacaciones;
	const totalIndemnizacion = preaviso + sacSobrePreaviso + integracion + sacSobreIntegracion + art245;
	const totalMultas = multaArt2_25323 + multaArt1_25323 + multaArt80 + dobleIndem;
	const totalGeneral = totalLiquidacionFinal + totalIndemnizacion + totalMultas;

	return {
		antiguedad, esIndemnizable, salarioDiario, diasTrabajadosMes, montoDiasTrabajados, sacProporcional, vacaciones, sacSobreVacaciones,
		preaviso, sacSobrePreaviso, integracion, diasIntegracion, sacSobreIntegracion, art245,
		multaArt2_25323, multaArt1_25323, multaArt80, dobleIndem,
		totalLiquidacionFinal, totalIndemnizacion, totalMultas, totalGeneral,
	};
}
