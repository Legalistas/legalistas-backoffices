// Datos de ejemplo para /diseno/finanzas: montos inventados, solo para ver el diseño.
import type { Tone } from "@/components/nuevo/ui";

export type Tipo = "ingreso" | "egreso";
export type Periodo = "mes" | "trimestre" | "anio";

export interface Movimiento {
	id: number;
	tipo: Tipo;
	monto: number;
	categoria: string;
	descripcion: string;
	fecha: string; // yyyy-mm-dd
}

export const CATEGORIAS: Record<Tipo, { nombre: string; tone: Tone }[]> = {
	ingreso: [
		{ nombre: "Honorarios", tone: "emerald" },
		{ nombre: "Consultas", tone: "teal" },
		{ nombre: "Aportes", tone: "blue" },
	],
	egreso: [
		{ nombre: "Sueldos", tone: "violet" },
		{ nombre: "Alquiler", tone: "amber" },
		{ nombre: "Publicidad", tone: "rose" },
		{ nombre: "Servicios", tone: "blue" },
		{ nombre: "Tasas y sellados", tone: "slate" },
	],
};

export const toneCategoria = (c: string): Tone =>
	[...CATEGORIAS.ingreso, ...CATEGORIAS.egreso].find((x) => x.nombre === c)?.tone ?? "slate";

const hoy = new Date();
const dia = (n: number) => {
	const d = new Date(hoy);
	d.setDate(d.getDate() - n);
	return d.toISOString().slice(0, 10);
};

export const MOVIMIENTOS: Movimiento[] = [
	{ id: 1, tipo: "ingreso", monto: 2_850_000, categoria: "Honorarios", descripcion: "Honorarios Peralta c/ Aseguradora", fecha: dia(0) },
	{ id: 2, tipo: "egreso", monto: 185_000, categoria: "Publicidad", descripcion: "Campaña Meta Ads diciembre", fecha: dia(1) },
	{ id: 3, tipo: "ingreso", monto: 45_000, categoria: "Consultas", descripcion: "Consulta laboral · Carla Bustos", fecha: dia(1) },
	{ id: 4, tipo: "egreso", monto: 62_400, categoria: "Tasas y sellados", descripcion: "Tasa de justicia · Ferreyra", fecha: dia(2) },
	{ id: 5, tipo: "ingreso", monto: 1_420_000, categoria: "Honorarios", descripcion: "Acuerdo Quiroga c/ ART (cuota 2/3)", fecha: dia(3) },
	{ id: 6, tipo: "egreso", monto: 980_000, categoria: "Alquiler", descripcion: "Alquiler oficina Bv. Santa Fe", fecha: dia(4) },
	{ id: 7, tipo: "egreso", monto: 74_300, categoria: "Servicios", descripcion: "Internet y telefonía", fecha: dia(5) },
	{ id: 8, tipo: "ingreso", monto: 600_000, categoria: "Aportes", descripcion: "Aporte de socios", fecha: dia(6) },
	{ id: 9, tipo: "egreso", monto: 3_400_000, categoria: "Sueldos", descripcion: "Sueldos noviembre", fecha: dia(7) },
	{ id: 10, tipo: "ingreso", monto: 38_000, categoria: "Consultas", descripcion: "Consulta accidente · Florencia Ibarra", fecha: dia(8) },
	{ id: 11, tipo: "egreso", monto: 41_800, categoria: "Servicios", descripcion: "Energía eléctrica", fecha: dia(9) },
	{ id: 12, tipo: "ingreso", monto: 1_975_000, categoria: "Honorarios", descripcion: "Honorarios Zapata c/ Aseguradora", fecha: dia(11) },
	{ id: 13, tipo: "egreso", monto: 120_000, categoria: "Publicidad", descripcion: "Google Ads", fecha: dia(13) },
	{ id: 14, tipo: "egreso", monto: 28_500, categoria: "Tasas y sellados", descripcion: "Sellado de poder · Ocampo", fecha: dia(15) },
];

/** Últimos 6 meses (en millones de pesos), el último es el actual. */
export function meses() {
	const vals = [
		[7.8, 5.9],
		[8.6, 6.2],
		[7.1, 6.4],
		[9.4, 6.1],
		[10.2, 6.8],
		[0, 0],
	];
	return vals.map(([ing, egr], i) => {
		const d = new Date(hoy.getFullYear(), hoy.getMonth() - (5 - i), 1);
		return { label: d.toLocaleDateString("es-AR", { month: "short" }).replace(".", ""), ingresos: ing * 1_000_000, egresos: egr * 1_000_000 };
	});
}

/** Saldo de caja antes de los movimientos listados. */
export const SALDO_INICIAL = 4_820_000;

/** Lo acumulado en el período ANTES de los movimientos de este mes (base histórica). */
export const BASE_PERIODO: Record<Periodo, { ingresos: number; egresos: number; porCobrar: number; aportes: number; variacion: number }> = {
	mes: { ingresos: 0, egresos: 0, porCobrar: 6_350_000, aportes: 0, variacion: 12 },
	trimestre: { ingresos: 19_600_000, egresos: 13_300_000, porCobrar: 9_800_000, aportes: 1_200_000, variacion: 8 },
	anio: { ingresos: 92_400_000, egresos: 68_700_000, porCobrar: 14_200_000, aportes: 4_800_000, variacion: 21 },
};
