// Datos de ejemplo para la lista de /diseno/casos: nombres y números inventados.
// Usa el mismo modelo que el gestor de casos real (servicios, etapas 1–7,
// subetapas, nota, abogado responsable e interno, eventos, reseña de Google).
import type { Tone } from "@/components/nuevo/ui";
import { CASOS } from "../datos";

// ── Catálogos (los mismos que src/lib/constant.ts) ─────────────────

export const SERVICIOS: { id: number; label: string; tone: Tone }[] = [
	{ id: 1, label: "Acc. de trabajo", tone: "violet" },
	{ id: 2, label: "Acc. de tránsito", tone: "blue" },
	{ id: 3, label: "Jubilaciones", tone: "teal" },
	{ id: 4, label: "Sucesiones", tone: "slate" },
	{ id: 5, label: "Daños y materiales", tone: "rose" },
	{ id: 6, label: "Despidos", tone: "amber" },
	{ id: 7, label: "Civil", tone: "emerald" },
	{ id: 8, label: "Ejecutivos", tone: "slate" },
	{ id: 9, label: "Accidente in itinere", tone: "violet" },
	{ id: 10, label: "Enfermedad profesional", tone: "violet" },
];

export const ETAPA_ARCHIVADO = 7;

export const ETAPAS_LISTA: { id: number; label: string; tone: Tone; avance: number }[] = [
	{ id: 1, label: "Documentación", tone: "blue", avance: 10 },
	{ id: 2, label: "Administrativo", tone: "violet", avance: 30 },
	{ id: 3, label: "Judicial", tone: "amber", avance: 55 },
	{ id: 4, label: "Incapacidad", tone: "rose", avance: 70 },
	{ id: 5, label: "Cierre", tone: "emerald", avance: 85 },
	{ id: 6, label: "Experiencia", tone: "teal", avance: 100 },
	{ id: 7, label: "Archivado", tone: "slate", avance: 100 },
];

/** Etapas que se ven en la pestaña Activos (Archivado vive aparte). */
export const ETAPAS_ACTIVAS = ETAPAS_LISTA.filter((e) => e.id !== ETAPA_ARCHIVADO);

export const SUBETAPAS = {
	documentacion: [
		{ value: "PENDIENTE", label: "Pendiente" },
		{ value: "COMPLETADA", label: "Completada" },
	],
	administrativo: [
		{ value: "INICIADO", label: "1. Iniciado" },
		{ value: "ESTUDIOS_MEDICOS", label: "2. Estudios médicos" },
		{ value: "RECHAZO", label: "3. Rechazo" },
		{ value: "PRONTO_DESPACHO", label: "4. Pronto despacho" },
		{ value: "RECIBOS_SUELDO", label: "5. Recibos de sueldos" },
	],
	cierre: [
		{ value: "EN_CIERRE", label: "En cierre" },
		{ value: "CONVENIO", label: "Convenio" },
	],
} as const;

const SERVICIOS_ART = [1, 9, 10];

/** Las opciones de subetapa del caso en su etapa actual, o null si esa etapa no tiene. */
export function subetapasDe(etapa: number, servicio: number): readonly { value: string; label: string }[] | null {
	if (etapa === 1) return SUBETAPAS.documentacion;
	if (etapa === 2 && SERVICIOS_ART.includes(servicio)) return SUBETAPAS.administrativo;
	if (etapa === 5) return SUBETAPAS.cierre;
	return null;
}

export type Resultado = "IN_PROGRESS" | "WON" | "LOST";
export const RESULTADOS: { value: Resultado; label: string; tone: Tone }[] = [
	{ value: "IN_PROGRESS", label: "En progreso", tone: "blue" },
	{ value: "WON", label: "Ganado", tone: "emerald" },
	{ value: "LOST", label: "Perdido", tone: "rose" },
];

/** Abogados representantes (responsables): los de datos.ts y dos más. */
export const RESPONSABLES = ["Dra. Ríos", "Dr. Paz", "Dra. Benítez", "Dr. Acosta", "Dra. Quiroga", "Dr. Medina"];
/** Asistentes legales (abogado interno). */
export const INTERNOS = ["Lucía Fernández", "Tomás Herrera", "Valentina Sosa", "Joaquín Ibarra"];
/** Abogados de la contraparte (filtro por parte). */
export const CONTRAPARTES = ["Dr. Gustavo Lerner", "Dra. Paula Sánchez", "Dr. Ezequiel Moreno", "Dra. Inés Carballo"];

export interface Expediente {
	cuij: string;
	/** 1 = administrativo, 2 = judicial. */
	tipo: 1 | 2;
}

export interface CasoLista {
	id: number;
	numero: number;
	clienteId: number;
	cliente: string;
	titulo: string;
	expedientes: Expediente[];
	servicio: number;
	etapa: number;
	subetapa?: string;
	nota?: { texto: string; fecha: string };
	responsable: string | null;
	interno: string | null;
	eventos: number;
	resenaGoogle: boolean;
	resultado: Resultado;
	/** Fecha de creación (YYYY-MM-DD). */
	creado: string;
	telefono: string;
	email: string;
	demandado: string;
	contraparte: string | null;
	/** Días hasta el próximo vencimiento (negativo = vencido). */
	vence: number;
	venceQue: string;
}

// ── Los 12 casos de datos.ts, llevados al modelo del gestor ─────────

const BASE: Record<number, Partial<CasoLista> & Pick<CasoLista, "servicio" | "etapa" | "demandado">> = {
	101: { servicio: 2, etapa: 3, demandado: "La Segunda Seguros", interno: "Lucía Fernández", eventos: 3, contraparte: "Dr. Gustavo Lerner", nota: { texto: "Se ofreció prueba testimonial, falta pericial mecánica", fecha: "2026-12-07T10:20:00" } },
	102: { servicio: 1, etapa: 2, subetapa: "ESTUDIOS_MEDICOS", demandado: "Prevención ART", interno: "Tomás Herrera", eventos: 1, nota: { texto: "Turno de estudios médicos el 14/12", fecha: "2026-12-05T16:45:00" } },
	103: { servicio: 6, etapa: 5, subetapa: "EN_CIERRE", demandado: "Metalúrgica San Martín S.A.", interno: "Valentina Sosa", eventos: 2, contraparte: "Dra. Paula Sánchez", nota: { texto: "Contraoferta de la empresa: 70% del reclamo", fecha: "2026-12-08T09:10:00" } },
	104: { servicio: 2, etapa: 1, subetapa: "PENDIENTE", demandado: "Federación Patronal", interno: null, eventos: 0 },
	105: { servicio: 2, etapa: 3, demandado: "Transportes del Sur S.R.L.", interno: "Lucía Fernández", eventos: 4, contraparte: "Dr. Ezequiel Moreno", resultado: "WON", nota: { texto: "Sentencia favorable, la contraria apeló", fecha: "2026-12-02T12:00:00" } },
	106: { servicio: 1, etapa: 2, subetapa: "PRONTO_DESPACHO", demandado: "Galeno ART", interno: "Joaquín Ibarra", eventos: 1, nota: { texto: "Se presentó pronto despacho", fecha: "2026-11-29T11:30:00" } },
	107: { servicio: 5, etapa: 3, demandado: "Consorcio Edificio Norte", interno: "Valentina Sosa", eventos: 2, contraparte: "Dra. Inés Carballo" },
	108: { servicio: 6, etapa: 3, demandado: "Distribuidora Litoral S.A.", interno: "Tomás Herrera", eventos: 0, nota: { texto: "Falta liquidación final firmada", fecha: "2026-12-01T15:05:00" } },
	109: { servicio: 2, etapa: 5, subetapa: "CONVENIO", demandado: "La Segunda Seguros", interno: "Lucía Fernández", eventos: 2, contraparte: "Dr. Gustavo Lerner", nota: { texto: "Convenio presentado, esperando homologación", fecha: "2026-12-06T17:40:00" } },
	110: { servicio: 1, etapa: 4, demandado: "Prevención ART", interno: "Joaquín Ibarra", eventos: 3, nota: { texto: "Pericia médica: 18% de incapacidad, impugnamos", fecha: "2026-12-04T10:00:00" } },
	111: { servicio: 5, etapa: 6, demandado: "Clínica del Parque", interno: "Valentina Sosa", eventos: 5, resultado: "WON", contraparte: "Dra. Inés Carballo", nota: { texto: "Cobro total, pedir reseña", fecha: "2026-11-27T13:20:00" } },
	112: { servicio: 6, etapa: 7, demandado: "Panificadora El Trigal", interno: "Tomás Herrera", eventos: 2, resultado: "WON", resenaGoogle: true, nota: { texto: "Acuerdo SECLO cumplido. Archivado", fecha: "2026-11-20T09:00:00" } },
};

function telAzar(i: number) {
	return `+54 9 3492 ${40 + (i % 30)}-${String(1000 + ((i * 7919) % 9000)).slice(0, 4)}`;
}

const desdeDatos: CasoLista[] = CASOS.map((c, i) => {
	const b = BASE[c.id];
	return {
		id: c.id,
		numero: 1000 + c.id,
		clienteId: 4200 + i * 13,
		cliente: c.cliente,
		titulo: c.caratula,
		expedientes: [{ cuij: c.expediente, tipo: b.etapa === 2 || c.expediente.startsWith("CM") ? 1 : 2 }],
		responsable: c.responsable,
		interno: null,
		eventos: 0,
		resenaGoogle: false,
		resultado: "IN_PROGRESS",
		creado: `2026-${String(1 + (i % 11)).padStart(2, "0")}-${String(3 + i * 2).padStart(2, "0")}`,
		telefono: c.telefono,
		email: c.email,
		contraparte: null,
		vence: c.vence,
		venceQue: c.venceQue,
		...b,
	};
});

// ── Casos extra para que los filtros y la paginación tengan sentido ──

type Extra = [
	cliente: string,
	demandado: string,
	servicio: number,
	etapa: number,
	responsable: string | null,
	interno: string | null,
	eventos: number,
	vence: number,
	venceQue: string,
	creado: string,
	extra?: Partial<CasoLista>,
];

const EXTRAS: Extra[] = [
	["Nicolás Bustos", "Prevención ART", 10, 2, "Dr. Medina", "Joaquín Ibarra", 1, 7, "Presentar estudios", "2026-10-14", { subetapa: "INICIADO" }],
	["Gabriela Funes", "Sancor Seguros", 2, 3, "Dra. Quiroga", "Lucía Fernández", 2, 15, "Audiencia preliminar", "2026-06-02", { contraparte: "Dr. Ezequiel Moreno" }],
	["Ramiro Toledo", "ANSES", 3, 2, "Dra. Ríos", "Valentina Sosa", 0, 30, "Reiterar pedido", "2026-09-21"],
	["Elena Maldonado", "Sucesión de Héctor Maldonado", 4, 3, "Dr. Acosta", null, 1, 11, "Publicar edictos", "2026-04-18", { expedientes: [{ cuij: "21-02011-4/2026", tipo: 2 }] }],
	["Cristian Godoy", "Galeno ART", 9, 4, "Dr. Paz", "Tomás Herrera", 3, -3, "Alegar sobre pericia", "2026-02-10", { contraparte: "Dra. Paula Sánchez" }],
	["Florencia Arce", "Lácteos del Centro S.A.", 6, 1, "Dra. Benítez", "Valentina Sosa", 0, 2, "Pedir recibos de sueldo", "2026-11-28", { subetapa: "PENDIENTE" }],
	["Marcelo Vega", "Banco Regional", 8, 3, "Dr. Medina", "Joaquín Ibarra", 1, 18, "Intimación de pago", "2026-05-09", { contraparte: "Dr. Gustavo Lerner" }],
	["Julieta Peralta", "Constructora Andina", 7, 3, "Dra. Quiroga", null, 0, 6, "Contestar excepción", "2026-07-30"],
	["Sergio Correa", "Prevención ART", 1, 5, "Dr. Paz", "Lucía Fernández", 4, 9, "Firmar convenio", "2026-01-22", { subetapa: "CONVENIO", resultado: "WON" }],
	["Natalia Romero", "La Segunda Seguros", 2, 6, "Dra. Ríos", "Tomás Herrera", 3, 25, "Encuesta de experiencia", "2025-11-12", { resultado: "WON" }],
	["Federico Luna", "Federación Patronal", 5, 3, "Dr. Acosta", "Valentina Sosa", 2, 1, "Pericia accidentológica", "2026-03-15", { contraparte: "Dra. Inés Carballo" }],
	["Mónica Ledesma", "Experta ART", 10, 2, "Dra. Benítez", null, 0, 4, "Rechazo: preparar recurso", "2026-10-03", { subetapa: "RECHAZO" }],
	["Agustín Herrera", "Supermercados Avenida", 6, 3, "Dr. Medina", "Joaquín Ibarra", 1, 13, "Audiencia de vista de causa", "2026-02-27", { contraparte: "Dra. Paula Sánchez" }],
	["Camila Ojeda", "Sancor Seguros", 2, 1, null, null, 0, 5, "Completar documentación", "2026-12-03", { subetapa: "PENDIENTE" }],
	["Héctor Giménez", "ANSES", 3, 5, "Dra. Quiroga", "Lucía Fernández", 2, 21, "Cobro retroactivo", "2025-12-19", { subetapa: "EN_CIERRE" }],
	["Paula Domínguez", "Prevención ART", 1, 2, "Dr. Paz", "Tomás Herrera", 1, 0, "Recibos de sueldo", "2026-08-08", { subetapa: "RECIBOS_SUELDO" }],
	["Leandro Sosa", "Transportes del Sur S.R.L.", 2, 4, "Dra. Ríos", "Valentina Sosa", 2, 10, "Pericia psicológica", "2026-04-01", { contraparte: "Dr. Ezequiel Moreno" }],
	["Verónica Paz", "Clínica San Roque", 5, 7, "Dr. Acosta", "Joaquín Ibarra", 3, 40, "—", "2025-08-14", { resultado: "LOST", resenaGoogle: false }],
	["Ignacio Ferro", "La Segunda Seguros", 2, 7, "Dra. Benítez", "Lucía Fernández", 4, 40, "—", "2025-06-30", { resultado: "WON", resenaGoogle: true }],
	["Lorena Quintana", "Galeno ART", 1, 7, "Dr. Medina", null, 1, 40, "—", "2025-09-05", { resultado: "WON", resenaGoogle: false }],
];

const NOTAS = [
	"Cliente envió la documentación por WhatsApp",
	"Llamar al cliente para actualizar",
	"Esperando respuesta de la aseguradora",
	"Se cargó el escrito, falta firma",
	"Pedir certificado médico actualizado",
];

const desdeExtras: CasoLista[] = EXTRAS.map(([cliente, demandado, servicio, etapa, responsable, interno, eventos, vence, venceQue, creado, extra], i) => {
	const id = 113 + i;
	const [nombre, apellido] = cliente.split(" ");
	const judicial = etapa >= 3 && servicio !== 3;
	const anio = creado.slice(0, 4);
	return {
		id,
		numero: 1000 + id,
		clienteId: 4400 + i * 17,
		cliente,
		titulo: `${apellido}, ${nombre} c/ ${demandado}`,
		expedientes: judicial
			? [{ cuij: `21-0${(1500 + i * 37) % 10000}-${i % 10}/${anio}`, tipo: 2 }]
			: SERVICIOS_ART.includes(servicio)
				? [{ cuij: `CM 21 — 00${4100 + i * 23}/${anio}`, tipo: 1 }]
				: [],
		servicio,
		etapa,
		responsable,
		interno,
		eventos,
		resenaGoogle: false,
		resultado: "IN_PROGRESS",
		creado,
		telefono: telAzar(i + 3),
		email: `${nombre.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")}.${apellido.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")}@correo.com`,
		demandado,
		contraparte: null,
		vence,
		venceQue,
		nota: i % 3 === 2 ? undefined : { texto: NOTAS[i % NOTAS.length], fecha: `2026-12-0${1 + (i % 8)}T${10 + (i % 8)}:${i % 2 ? "15" : "40"}:00` },
		...extra,
	};
});

// Un caso con dos expedientes (administrativo + judicial), como en el real.
desdeExtras[4].expedientes = [
	{ cuij: "CM 21 — 002210/2025", tipo: 1 },
	{ cuij: "21-00871-3/2026", tipo: 2 },
];

export const CASOS_LISTA: CasoLista[] = [...desdeDatos, ...desdeExtras];

// ── Ayudas ─────────────────────────────────────────────────────────

export const servicioDe = (id: number) => SERVICIOS.find((s) => s.id === id) ?? SERVICIOS[0];
export const etapaDe = (id: number) => ETAPAS_LISTA.find((e) => e.id === id) ?? ETAPAS_LISTA[0];
export const resultadoDe = (v: Resultado) => RESULTADOS.find((r) => r.value === v) ?? RESULTADOS[0];

/** "2 expedientes · Nº 21-…, CM 21 — …" (igual que resumenExpedientes del original). */
export function resumenExpedientes(exps: Expediente[]) {
	if (exps.length === 0) return "Sin expedientes";
	return `${exps.length} ${exps.length === 1 ? "expediente" : "expedientes"} · Nº ${exps.map((e) => e.cuij).join(", ")}`;
}

/** "23/09/2026 14:30". */
export function fechaHora(iso: string) {
	const d = new Date(iso);
	const p = (n: number) => String(n).padStart(2, "0");
	return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function fecha(iso: string) {
	const [y, m, d] = iso.slice(0, 10).split("-");
	return `${d}/${m}/${y}`;
}

/** Demandados con su cantidad de causas (sugerencias del filtro, como el original). */
export const DEMANDADOS_SUGERIDOS = Object.entries(
	CASOS_LISTA.reduce<Record<string, number>>((acc, c) => {
		acc[c.demandado] = (acc[c.demandado] ?? 0) + 1;
		return acc;
	}, {}),
)
	.map(([nombre, causas]) => ({ nombre, causas }))
	.sort((a, b) => b.causas - a.causas);
