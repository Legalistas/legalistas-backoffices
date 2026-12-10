// Datos de ejemplo para /diseno/casos: nombres y números inventados.
import type { Tone } from "@/components/nuevo/ui";

export type Tipo = "Acc. de tránsito" | "LRT" | "Despido" | "Daños";
export type Etapa = "Demanda" | "Prueba" | "Comisión médica" | "Negociación" | "Sentencia";

export const ETAPAS: Etapa[] = ["Demanda", "Prueba", "Comisión médica", "Negociación", "Sentencia"];

export const TIPO_TONE: Record<Tipo, Tone> = {
	"Acc. de tránsito": "blue",
	LRT: "violet",
	Despido: "amber",
	Daños: "rose",
};

export const ETAPA_TONE: Record<Etapa, Tone> = {
	Demanda: "blue",
	Prueba: "amber",
	"Comisión médica": "violet",
	Negociación: "emerald",
	Sentencia: "teal",
};

/** Avance aproximado del caso según la etapa (para la barra). */
export const ETAPA_PROGRESO: Record<Etapa, number> = {
	"Comisión médica": 20,
	Demanda: 30,
	Negociación: 50,
	Prueba: 60,
	Sentencia: 85,
};

/** Pasos del recorrido completo de un caso (stepper del detalle). */
export const PASOS = ["Consulta", "Demanda", "Prueba", "Alegatos", "Sentencia", "Cobro"] as const;
export const ETAPA_PASO: Record<Etapa, number> = {
	"Comisión médica": 0,
	Negociación: 1,
	Demanda: 1,
	Prueba: 2,
	Sentencia: 4,
};

export const ABOGADOS = ["Dra. Ríos", "Dr. Paz", "Dra. Benítez", "Dr. Acosta"];

export interface Caso {
	id: number;
	caratula: string;
	cliente: string;
	expediente: string;
	juzgado: string;
	tipo: Tipo;
	etapa: Etapa;
	responsable: string | null;
	/** Días hasta el próximo vencimiento (negativo = vencido). */
	vence: number;
	venceQue: string;
	reclamado: number;
	telefono: string;
	email: string;
	cerradoEsteMes?: boolean;
}

export const CASOS: Caso[] = [
	{ id: 101, caratula: "Gómez, Mariela c/ Aseguradora", cliente: "Mariela Gómez", expediente: "21-01234-5/2025", juzgado: "Juzgado Civil y Comercial N.º 2 — Rafaela", tipo: "Acc. de tránsito", etapa: "Prueba", responsable: "Dra. Ríos", vence: 0, venceQue: "Ofrecimiento de prueba", reclamado: 18_450_000, telefono: "+54 9 3492 41-2233", email: "mariela.gomez@correo.com" },
	{ id: 102, caratula: "Suárez, Diego c/ ART", cliente: "Diego Suárez", expediente: "CM 21 — 004512/2026", juzgado: "Comisión Médica N.º 21 — Rafaela", tipo: "LRT", etapa: "Comisión médica", responsable: "Dr. Paz", vence: 5, venceQue: "Presentar pericia", reclamado: 9_800_000, telefono: "+54 9 3492 55-8810", email: "dsuarez@correo.com" },
	{ id: 103, caratula: "Molina, Ana c/ Empleador", cliente: "Ana Molina", expediente: "21-00987-1/2026", juzgado: "Juzgado Laboral N.º 1 — Rafaela", tipo: "Despido", etapa: "Negociación", responsable: "Dra. Ríos", vence: 1, venceQue: "Contestar traslado", reclamado: 12_300_000, telefono: "+54 9 3492 60-1122", email: "ana.molina@correo.com" },
	{ id: 104, caratula: "Ferreyra, Luis c/ Aseguradora", cliente: "Luis Ferreyra", expediente: "21-01410-3/2026", juzgado: "Juzgado Civil y Comercial N.º 1 — Rafaela", tipo: "Acc. de tránsito", etapa: "Demanda", responsable: null, vence: 3, venceQue: "Presentar demanda", reclamado: 22_700_000, telefono: "+54 9 3492 33-4455", email: "lferreyra@correo.com" },
	{ id: 105, caratula: "Paredes, Sofía c/ Transportes del Sur", cliente: "Sofía Paredes", expediente: "21-00755-8/2025", juzgado: "Juzgado Civil y Comercial N.º 3 — Rafaela", tipo: "Acc. de tránsito", etapa: "Sentencia", responsable: "Dra. Benítez", vence: 12, venceQue: "Expresar agravios", reclamado: 31_200_000, telefono: "+54 9 3492 44-9001", email: "sofi.paredes@correo.com" },
	{ id: 106, caratula: "Ledesma, Hugo c/ ART", cliente: "Hugo Ledesma", expediente: "CM 21 — 003998/2026", juzgado: "Comisión Médica N.º 21 — Rafaela", tipo: "LRT", etapa: "Comisión médica", responsable: "Dr. Acosta", vence: 2, venceQue: "Audiencia médica", reclamado: 7_450_000, telefono: "+54 9 3492 50-7788", email: "hledesma@correo.com" },
	{ id: 107, caratula: "Rossi, Carla c/ Consorcio Edificio Norte", cliente: "Carla Rossi", expediente: "21-01102-6/2025", juzgado: "Juzgado Civil y Comercial N.º 2 — Rafaela", tipo: "Daños", etapa: "Prueba", responsable: "Dra. Benítez", vence: 8, venceQue: "Pericia de ingeniería", reclamado: 6_900_000, telefono: "+54 9 3492 47-3321", email: "carla.rossi@correo.com" },
	{ id: 108, caratula: "Acuña, Martín c/ Distribuidora Litoral", cliente: "Martín Acuña", expediente: "21-01377-0/2026", juzgado: "Juzgado Laboral N.º 2 — Rafaela", tipo: "Despido", etapa: "Demanda", responsable: "Dr. Paz", vence: 6, venceQue: "Ampliar demanda", reclamado: 15_600_000, telefono: "+54 9 3492 52-6610", email: "macuna@correo.com" },
	{ id: 109, caratula: "Benítez, Rocío c/ Aseguradora", cliente: "Rocío Benítez", expediente: "21-00640-2/2025", juzgado: "Juzgado Civil y Comercial N.º 1 — Rafaela", tipo: "Acc. de tránsito", etapa: "Negociación", responsable: "Dr. Acosta", vence: -1, venceQue: "Responder oferta", reclamado: 11_250_000, telefono: "+54 9 3492 58-2040", email: "rbenitez@correo.com" },
	{ id: 110, caratula: "Villalba, Jorge c/ ART", cliente: "Jorge Villalba", expediente: "21-01055-9/2025", juzgado: "Juzgado Laboral N.º 1 — Rafaela", tipo: "LRT", etapa: "Prueba", responsable: "Dra. Ríos", vence: 4, venceQue: "Impugnar pericia médica", reclamado: 13_900_000, telefono: "+54 9 3492 61-7314", email: "jvillalba@correo.com" },
	{ id: 111, caratula: "Ortiz, Daniela c/ Clínica del Parque", cliente: "Daniela Ortiz", expediente: "21-00512-4/2024", juzgado: "Juzgado Civil y Comercial N.º 3 — Rafaela", tipo: "Daños", etapa: "Sentencia", responsable: "Dr. Acosta", vence: 20, venceQue: "Liquidación", reclamado: 27_800_000, telefono: "+54 9 3492 43-1180", email: "dortiz@correo.com", cerradoEsteMes: true },
	{ id: 112, caratula: "Castro, Pablo c/ Empleador", cliente: "Pablo Castro", expediente: "21-01290-7/2026", juzgado: "Juzgado Laboral N.º 2 — Rafaela", tipo: "Despido", etapa: "Negociación", responsable: "Dra. Benítez", vence: 9, venceQue: "Audiencia SECLO", reclamado: 8_750_000, telefono: "+54 9 3492 57-9922", email: "pcastro@correo.com", cerradoEsteMes: true },
];

export const pesos = (n: number) => n.toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

/** Color y texto del vencimiento según urgencia. */
export function urgencia(dias: number): { tone: Tone; texto: string } {
	if (dias < 0) return { tone: "rose", texto: `Vencido hace ${-dias} d` };
	if (dias === 0) return { tone: "rose", texto: "Vence hoy" };
	if (dias === 1) return { tone: "amber", texto: "Vence mañana" };
	if (dias <= 5) return { tone: "amber", texto: `En ${dias} días` };
	return { tone: "emerald", texto: `En ${dias} días` };
}
