import type { Tone } from "@/components/nuevo/ui";

/** Datos de ejemplo de Potenciales (consultas del bot de WhatsApp y de la app). */

export type Fuente = "PAGA" | "ORGANICA" | "APP";
export type Estado = "BOT" | "FACTIBLE" | "NO_FACTIBLE" | "FUERA_DE_ALCANCE" | "DUDOSA" | "TOMADA";
export type Rama = "LABORAL" | "ENFERMEDAD" | "TRANSITO" | "OTRA" | "CLIENTE";

export interface Potencial {
	id: number;
	creada: string;
	fuente: Fuente;
	estado: Estado;
	rama: Rama | null;
	motivo: string | null;
	leadId: number | null;
	contactId: number | null;
	nombre: string | null;
	telefono: string | null;
	localidad: string | null;
	tomadaPor: string | null;
}

export const ESTADOS: Record<Estado, { texto: string; tone: Tone; dot: string }> = {
	BOT: { texto: "Bot", tone: "violet", dot: "bg-violet-500" },
	FACTIBLE: { texto: "Factible", tone: "emerald", dot: "bg-emerald-500" },
	NO_FACTIBLE: { texto: "No factible", tone: "slate", dot: "bg-slate-400" },
	FUERA_DE_ALCANCE: { texto: "Fuera de alcance", tone: "slate", dot: "bg-slate-300" },
	DUDOSA: { texto: "Dudosa", tone: "amber", dot: "bg-amber-500" },
	TOMADA: { texto: "Tomada", tone: "blue", dot: "bg-blue-500" },
};
/** "Para atender" en el original: lo que todavía no se resolvió. */
export const ABIERTAS: Estado[] = ["BOT", "DUDOSA", "TOMADA"];

export const FUENTES: Record<Fuente, { texto: string; tone: Tone }> = {
	PAGA: { texto: "Paga", tone: "rose" },
	ORGANICA: { texto: "Orgánica", tone: "teal" },
	APP: { texto: "App", tone: "blue" },
};

export const RAMAS: Record<Rama, string> = {
	LABORAL: "Accidente de trabajo",
	ENFERMEDAD: "Enfermedad profesional",
	TRANSITO: "Accidente de tránsito",
	OTRA: "Otra consulta",
	CLIENTE: "Ya es cliente",
};

const p = (
	id: number,
	creada: string,
	fuente: Fuente,
	estado: Estado,
	nombre: string | null,
	telefono: string | null,
	localidad: string | null,
	rama: Rama | null,
	motivo: string | null = null,
	extra: Partial<Potencial> = {},
): Potencial => ({
	id,
	creada,
	fuente,
	estado,
	nombre,
	telefono,
	localidad,
	rama,
	motivo,
	leadId: estado === "FACTIBLE" ? 4000 + id : null,
	contactId: fuente === "APP" && !telefono ? null : 900 + id,
	tomadaPor: null,
	...extra,
});

export const POTENCIALES: Potencial[] = [
	p(1, "2026-12-09T11:42", "PAGA", "BOT", "Matías Gauna", "3492 55-1234", "Rafaela", "LABORAL", "Falta: fecha del accidente"),
	p(2, "2026-12-09T10:58", "ORGANICA", "DUDOSA", "Rosa Benítez", "342 611-0987", "Santa Fe", "ENFERMEDAD", "Infarto o ACV: la revisa una vendedora"),
	p(3, "2026-12-09T10:15", "PAGA", "FACTIBLE", "Lucas Ferreyra", "3492 40-7788", "Sunchales", "TRANSITO", "Choque en moto hace 4 meses, con lesiones"),
	p(4, "2026-12-09T09:31", "APP", "FACTIBLE", "Daniela Ojeda", "3493 42-1100", "Esperanza", "LABORAL", "Nuevo accidente desde la app"),
	p(5, "2026-12-09T08:47", "ORGANICA", "BOT", null, "341 522-3344", null, null, "Todavía no dijo nombre ni localidad"),
	p(6, "2026-12-08T19:20", "PAGA", "TOMADA", "Javier Acosta", "3492 66-8899", "Rafaela", "OTRA", "Pregunta por un despido", { tomadaPor: "Candela Ríos" }),
	p(7, "2026-12-08T18:05", "PAGA", "NO_FACTIBLE", "Marta Leiva", "3404 45-2211", "San Jorge", "ENFERMEDAD", "Estrés laboral: patología no factible"),
	p(8, "2026-12-08T16:40", "ORGANICA", "FUERA_DE_ALCANCE", "Hernán Quiroga", "342 455-6677", "Santo Tomé", "OTRA", "Consulta por una sucesión"),
	p(9, "2026-12-08T15:12", "PAGA", "DUDOSA", "Gisela Romero", "3492 31-4455", "Lehmann", "TRANSITO", "Accidente de hace 2 años y 10 meses"),
	p(10, "2026-12-08T12:33", "APP", "FACTIBLE", "Sergio Paz", "3492 70-1212", "Rafaela", "TRANSITO", "Nuevo accidente desde la app"),
	p(11, "2026-12-08T10:02", "ORGANICA", "BOT", "Noelia Castro", "3401 52-9090", "El Trébol", "LABORAL", "Falta: si hizo la denuncia a la ART"),
	p(12, "2026-12-07T21:48", "PAGA", "FACTIBLE", "Ramón Villalba", "3492 58-3030", "Frontera", "LABORAL", "Caída en altura, con ART"),
	p(13, "2026-12-07T18:15", "ORGANICA", "TOMADA", "Florencia Medina", "342 590-1414", "Santa Fe", "TRANSITO", "Quiere hablar con una persona", { tomadaPor: "Valeria Sosa" }),
	p(14, "2026-12-07T13:27", "PAGA", "NO_FACTIBLE", "Diego Barrios", "3492 47-5656", "Susana", "TRANSITO", "Daños materiales debajo del monto"),
	p(15, "2026-12-06T17:50", "ORGANICA", "FACTIBLE", "Patricia Luna", "3493 44-7171", "Humboldt", "ENFERMEDAD", "Hipoacusia por ruido en planta"),
	p(16, "2026-12-06T11:09", "PAGA", "DUDOSA", "Carlos Méndez", "3492 63-2828", "Rafaela", "ENFERMEDAD", "No sabe si tiene ART"),
	p(17, "2026-12-05T20:31", "APP", "NO_FACTIBLE", "Ana Godoy", null, "Rafaela", "LABORAL", "Accidente de hace más de 2 años", { contactId: null }),
	p(18, "2026-12-05T16:44", "ORGANICA", "FUERA_DE_ALCANCE", "Mirta Sánchez", "3492 39-6060", "Bella Italia", "CLIENTE", "Ya es cliente: se pasó a su abogada"),
	p(19, "2026-12-05T09:12", "PAGA", "FACTIBLE", "Gustavo Ruiz", "3408 41-2323", "San Cristóbal", "TRANSITO", "Atropellado en bici, internación 5 días"),
	p(20, "2026-12-04T18:38", "PAGA", "TOMADA", "Silvina Torres", "3492 52-8484", "Rafaela", "LABORAL", "Pidió hablar con una persona", { tomadaPor: "Candela Ríos" }),
	p(21, "2026-12-04T10:20", "ORGANICA", "NO_FACTIBLE", "Pablo Ibarra", "342 410-5757", "Recreo", "ENFERMEDAD", "Presión arterial: no factible"),
	p(22, "2026-12-03T15:55", "APP", "FACTIBLE", "Lorena Díaz", "3492 61-0303", "Rafaela", "ENFERMEDAD", "Nuevo accidente desde la app"),
];

// ── KPIs por mes ───────────────────────────────────────────────────

export interface Cifra {
	consultas: number;
	factibles: number;
}
export type FilaKpi = { mes: number } & Record<Fuente | "TOTAL", Cifra>;

export const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

const mes = (m: number, paga: [number, number], org: [number, number], app: [number, number]): FilaKpi => ({
	mes: m,
	PAGA: { consultas: paga[0], factibles: paga[1] },
	ORGANICA: { consultas: org[0], factibles: org[1] },
	APP: { consultas: app[0], factibles: app[1] },
	TOTAL: { consultas: paga[0] + org[0] + app[0], factibles: paga[1] + org[1] + app[1] },
});

export const KPIS: Record<number, FilaKpi[]> = {
	2026: [
		mes(1, [64, 21], [38, 11], [9, 6]),
		mes(2, [58, 19], [41, 13], [11, 7]),
		mes(3, [72, 26], [45, 15], [14, 9]),
		mes(4, [69, 22], [40, 12], [12, 8]),
		mes(5, [81, 30], [52, 17], [18, 12]),
		mes(6, [77, 27], [49, 14], [16, 10]),
		mes(7, [70, 23], [44, 13], [15, 9]),
		mes(8, [88, 33], [55, 19], [21, 14]),
		mes(9, [92, 35], [58, 20], [24, 16]),
		mes(10, [96, 38], [61, 22], [27, 18]),
		mes(11, [104, 44], [66, 25], [31, 21]),
		mes(12, [29, 12], [18, 6], [8, 5]),
	],
	2025: [mes(11, [22, 6], [15, 4], [0, 0]), mes(12, [41, 12], [27, 8], [3, 2])],
};

export const factibilidad = (c: Cifra) => (c.consultas === 0 ? null : c.factibles / c.consultas);
export const pct = (v: number | null) => (v === null ? "—" : `${(v * 100).toLocaleString("es-AR", { maximumFractionDigits: 1 })} %`);

// ── Configuración del bot ──────────────────────────────────────────

export type Resultado = "FACTIBLE" | "NO_FACTIBLE" | "DUDOSA";

export interface Config {
	vendedoraId: number | null;
	plazoArtAnios: number;
	plazoTransitoAnios: number;
	montoDanos: number;
	patologias: { id: string; texto: string; resultado: Resultado }[];
	mensajes: { factible: string; dudosa: string; noFactible: string };
	bot: {
		activo: boolean;
		presentaComo: string;
		bienvenida: string;
		derivacion: string;
		fueraDeAlcance: string;
		dudosa: string;
		receso: { activo: boolean; texto: string; fechaRegreso: string };
	};
}

export const RESULTADOS: { valor: Resultado; texto: string; tone: Tone }[] = [
	{ valor: "FACTIBLE", texto: "Pasa al CRM", tone: "emerald" },
	{ valor: "DUDOSA", texto: "La revisa una vendedora", tone: "amber" },
	{ valor: "NO_FACTIBLE", texto: "Se descarta", tone: "slate" },
];

export const VENDEDORAS = [
	{ id: 31, name: "Candela Ríos" },
	{ id: 32, name: "Valeria Sosa" },
	{ id: 33, name: "Micaela Bustos" },
];

export const CONFIG: Config = {
	vendedoraId: 31,
	plazoArtAnios: 2,
	plazoTransitoAnios: 3,
	montoDanos: 6_000_000,
	patologias: [
		{ id: "psicologica", texto: "Estrés, depresión, ansiedad, acoso u otro problema psicológico", resultado: "NO_FACTIBLE" },
		{ id: "presion", texto: "Presión arterial", resultado: "NO_FACTIBLE" },
		{ id: "cardio", texto: "Infarto o ACV", resultado: "DUDOSA" },
		{ id: "otra", texto: "Otra enfermedad o dolencia (columna, articulaciones, audición…)", resultado: "FACTIBLE" },
	],
	mensajes: {
		factible: "¡Listo, {nombre}! Ya cargamos tu consulta. En breve te va a contactar una persona de nuestro equipo para seguir con tu caso.",
		dudosa: "Gracias, {nombre}. Una persona de nuestro equipo va a revisar tu consulta y te va a contactar.",
		noFactible: "Disculpá, en este tipo de casos no podemos ayudarte. ¡Gracias por tu interés en Legalistas!",
	},
	bot: {
		activo: true,
		presentaComo: "Candela",
		bienvenida:
			"¡Hola! ¿Cómo estás? Soy {presentaComo}, de Legalistas. Para poder orientarte, necesito que me indiques tu nombre, de qué localidad sos y si tu consulta es por un accidente laboral, una enfermedad profesional o un accidente de tránsito. Por favor, envíanos todos estos datos en un solo mensaje. ¡Muchas gracias!",
		derivacion:
			"¡Perfecto, {nombre}! Ya estoy procesando tu consulta. En breve te va a contactar una persona de nuestro equipo de atención al cliente para seguir con tu caso.{receso} Mientras tanto, ya podés descargar nuestra app, donde vas a poder aprovechar toda la información y los recursos que tenemos para acompañarte:\nAndroid: {android}\niPhone: {ios}",
		fueraDeAlcance:
			"Disculpá, en este tipo de casos no podemos ayudarte: en Legalistas nos dedicamos solo a accidentes de trabajo, enfermedades profesionales y accidentes de tránsito. ¡Gracias por tu interés!",
		dudosa: "",
		receso: { activo: false, texto: " Estamos en receso: te contactamos a partir del {fecha}.", fechaRegreso: "11/01" },
	},
};
