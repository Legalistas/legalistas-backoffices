/**
 * Datos de ejemplo de las calculadoras (demo sin backend).
 *
 * El RIPTE real se carga en /admin/calculator/ripte y lo lee el backend
 * (statistics/monthly, type=estadistica_general). Acá va una serie estática
 * armada con variaciones mensuales verosímiles (2015 → oct-2026); nov y dic de
 * 2026 quedan "faltantes" a propósito, como en la pantalla original.
 */
import { MESES, type RipteMensual } from "@/lib/lrt/calculo";

export { MESES };

/** Suba anual aproximada de salarios registrados por año (solo para la demo). */
const SUBA_ANUAL: Record<number, number> = {
	2015: 0.3, 2016: 0.33, 2017: 0.27, 2018: 0.26, 2019: 0.4, 2020: 0.3,
	2021: 0.5, 2022: 0.85, 2023: 1.6, 2024: 1.8, 2025: 0.38, 2026: 0.27,
};
const ULTIMO = { anio: 2026, mes: 10 };

function generarRiptes(): RipteMensual[] {
	const out: RipteMensual[] = [];
	let valor = 10_512.37;
	let id = 1;
	for (let anio = 2015; anio <= ULTIMO.anio; anio++) {
		const base = (1 + SUBA_ANUAL[anio]) ** (1 / 12) - 1;
		for (let mes = 1; mes <= 12; mes++) {
			if (anio === ULTIMO.anio && mes > ULTIMO.mes) break;
			// Variación del mes con un vaivén estable (mismo resultado siempre).
			const vaiven = Math.sin(anio * 7.3 + mes * 1.9) * 0.35 + (mes === 3 || mes === 7 ? 0.25 : 0);
			const pct = id === 1 ? 2.41 : Math.max(0.4, Number((base * 100 * (1 + vaiven)).toFixed(2)));
			if (id > 1) valor = valor * (1 + pct / 100);
			out.push({ id, month: MESES[mes - 1], year: anio, value: Number(valor.toFixed(2)), percentage: pct });
			id++;
		}
	}
	return out;
}

export const RIPTES: RipteMensual[] = generarRiptes();

// ── Causas para "Vincular causa" ────────────────────────────────────

export interface ExpedienteDemo {
	id: number;
	caseId: number;
	cuij: string;
	accidentDate: string | null;
	disabilityPercentage: number | null;
	juzgado: string;
}

export interface CausaDemo {
	id: number;
	tipo: "LRT" | "Acc. de tránsito" | "Despido";
	customer: { id: number; name: string; birthDate: string | null };
	files: ExpedienteDemo[];
}

export const CAUSAS: CausaDemo[] = [
	{ id: 102, tipo: "LRT", customer: { id: 9002, name: "Diego Suárez", birthDate: "1984-06-02" }, files: [{ id: 5102, caseId: 102, cuij: "21-04512-2/2026", accidentDate: "2025-11-18", disabilityPercentage: 18, juzgado: "Comisión Médica N.º 21 — Rafaela" }] },
	{ id: 106, tipo: "LRT", customer: { id: 9006, name: "Hugo Ledesma", birthDate: "1971-09-20" }, files: [{ id: 5106, caseId: 106, cuij: "21-03998-7/2026", accidentDate: "2025-03-04", disabilityPercentage: 12, juzgado: "Comisión Médica N.º 21 — Rafaela" }] },
	{
		id: 110,
		tipo: "LRT",
		customer: { id: 9010, name: "Jorge Villalba", birthDate: "1979-01-11" },
		files: [
			{ id: 5110, caseId: 110, cuij: "21-01055-9/2025", accidentDate: "2024-08-21", disabilityPercentage: 25, juzgado: "Juzgado Laboral N.º 1 — Rafaela" },
			{ id: 5111, caseId: 110, cuij: "21-01056-0/2025", accidentDate: "2024-08-21", disabilityPercentage: 31.5, juzgado: "Cámara de Apelación Laboral — Rafaela" },
		],
	},
	{ id: 101, tipo: "Acc. de tránsito", customer: { id: 9001, name: "Mariela Gómez", birthDate: "1990-04-09" }, files: [{ id: 5101, caseId: 101, cuij: "21-01234-5/2025", accidentDate: "2025-02-14", disabilityPercentage: 22, juzgado: "Juzgado Civil y Comercial N.º 2 — Rafaela" }] },
	{ id: 104, tipo: "Acc. de tránsito", customer: { id: 9004, name: "Luis Ferreyra", birthDate: "1987-12-03" }, files: [{ id: 5104, caseId: 104, cuij: "21-01410-3/2026", accidentDate: "2026-01-30", disabilityPercentage: 15, juzgado: "Juzgado Civil y Comercial N.º 1 — Rafaela" }] },
	{ id: 109, tipo: "Acc. de tránsito", customer: { id: 9009, name: "Rocío Benítez", birthDate: null }, files: [{ id: 5109, caseId: 109, cuij: "21-00640-2/2025", accidentDate: "2024-10-05", disabilityPercentage: 9, juzgado: "Juzgado Civil y Comercial N.º 1 — Rafaela" }] },
	{ id: 103, tipo: "Despido", customer: { id: 9003, name: "Ana Molina", birthDate: "1992-02-17" }, files: [{ id: 5103, caseId: 103, cuij: "21-00987-1/2026", accidentDate: null, disabilityPercentage: null, juzgado: "Juzgado Laboral N.º 1 — Rafaela" }] },
	{ id: 108, tipo: "Despido", customer: { id: 9008, name: "Martín Acuña", birthDate: "1981-07-29" }, files: [{ id: 5108, caseId: 108, cuij: "21-01377-0/2026", accidentDate: null, disabilityPercentage: null, juzgado: "Juzgado Laboral N.º 2 — Rafaela" }] },
	{ id: 112, tipo: "Despido", customer: { id: 9012, name: "Pablo Castro", birthDate: "1975-11-02" }, files: [{ id: 5112, caseId: 112, cuij: "21-01290-7/2026", accidentDate: null, disabilityPercentage: null, juzgado: "Juzgado Laboral N.º 2 — Rafaela" }] },
];

/** Casos que existen en la demo de /diseno/casos. */
export const CASOS_CON_FICHA = new Set([101, 102, 103, 104]);

// ── Liquidaciones LRT guardadas en la causa (carpeta 5_LIQUIDACIONES) ──

export interface LiquidacionGuardada {
	id: number;
	caseId: number;
	fileId: number;
	fileName: string;
	uploadedAt: string;
	uploadedBy: string;
	haberes: string[];
	activar20Porciento: boolean;
	tasaInteresAnual: number;
}

const HABERES_SUAREZ = ["1180000", "1180000", "1215000", "1215000", "1260000", "1260000", "1310000", "1310000", "1355000", "1355000", "1402000", "1402000"];

export const LIQUIDACIONES: LiquidacionGuardada[] = [
	{ id: 1, caseId: 102, fileId: 5102, fileName: "Liquidacion_LRT_Diego Suárez_02-12-2026.json", uploadedAt: "2026-12-02", uploadedBy: "Dr. Paz", haberes: HABERES_SUAREZ, activar20Porciento: true, tasaInteresAnual: 8 },
	{ id: 2, caseId: 102, fileId: 5102, fileName: "Liquidacion_LRT_Diego Suárez_14-10-2026.json", uploadedAt: "2026-10-14", uploadedBy: "Dra. Ríos", haberes: HABERES_SUAREZ.map(() => "1180000"), activar20Porciento: false, tasaInteresAnual: 6 },
	{ id: 3, caseId: 110, fileId: 5110, fileName: "Liquidacion_LRT_Jorge Villalba_30-09-2026.json", uploadedAt: "2026-09-30", uploadedBy: "Dra. Ríos", haberes: Array(12).fill("865000"), activar20Porciento: true, tasaInteresAnual: 8 },
];

export const EJEMPLO_HABERES = HABERES_SUAREZ;

// ── Formato ─────────────────────────────────────────────────────────

export const pesos = (n: number) => `$${n.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const ars = (n: number) => new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
