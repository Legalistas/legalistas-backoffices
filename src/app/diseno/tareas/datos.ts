// Datos de ejemplo para /diseno/tareas: equipos, proyectos (tableros), secciones
// y tareas inventadas. Replica la forma del workspace de /admin/workspace.

export type Prioridad = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type Privacidad = "TEAM" | "PRIVATE";
export type RolEquipo = "ADMIN" | "MEMBER";
export type RolProyecto = "ADMIN" | "EDITOR" | "COMMENTER" | "VIEWER";

export interface Persona {
	id: number;
	name: string;
	puesto: string;
}

export interface Equipo {
	id: number;
	name: string;
	members: { userId: number; role: RolEquipo }[];
}

export interface Proyecto {
	id: number;
	name: string;
	description: string;
	color: string;
	icon: string;
	privacy: Privacidad;
	teamId: number;
	/** Personas agregadas a mano (además del equipo). */
	members: { userId: number; role: RolProyecto }[];
	favorito?: boolean;
}

export interface Seccion {
	id: number;
	projectId: number;
	name: string;
	position: number;
	isDone: boolean;
}

export interface Adjunto {
	id: number;
	fileName: string;
	size: string;
	kind: "pdf" | "image" | "doc" | "audio";
	cover?: boolean;
	uploadedBy: number;
}

export interface Comentario {
	id: number;
	authorId: number;
	text: string;
	at: string;
}

export interface Actividad {
	id: number;
	actorId: number;
	text: string;
	at: string;
}

export interface Tarea {
	id: number;
	projectId: number;
	columnId: number;
	position: number;
	parentId: number | null;
	title: string;
	description: string;
	assignees: number[];
	dueDate: string | null;
	priority: Prioridad;
	completedAt: string | null;
	createdAt: string;
	updatedAt: string;
	createdBy: number;
	likes: number[];
	cases: { id: number; titulo: string; sub: string }[];
	leads: { id: number; name: string; sub: string }[];
	attachments: Adjunto[];
	comments: Comentario[];
	activity: Actividad[];
}

export interface Estado {
	people: Persona[];
	direction: { userId: number; role: "OWNER" | "ADMIN" }[];
	teams: Equipo[];
	projects: Proyecto[];
	columns: Seccion[];
	tasks: Tarea[];
}

// ── Constantes ─────────────────────────────────────────────────────

export const YO = 1;

export const PRIORITY_LABEL: Record<Prioridad, string> = { LOW: "Baja", MEDIUM: "Media", HIGH: "Alta", URGENT: "Urgente" };
export const PRIORITY_RANK: Record<Prioridad, number> = { URGENT: 3, HIGH: 2, MEDIUM: 1, LOW: 0 };

export const ROL_EQUIPO: Record<RolEquipo, string> = { ADMIN: "Administra", MEMBER: "Miembro" };
export const ROL_PROYECTO: Record<RolProyecto, string> = { ADMIN: "Administra", EDITOR: "Edita", COMMENTER: "Comenta", VIEWER: "Solo ve" };

export const PROJECT_COLORS = ["#4ECBC4", "#E58EEA", "#F1BD6C", "#7A6FF0", "#62D26F", "#F06A6A", "#4573D2", "#FC979A"];

export const CASOS_DEMO = [
	{ id: 101, titulo: "Gómez c/ Aseguradora", sub: "Daños y perjuicios · Expte. 1234/2025" },
	{ id: 102, titulo: "Suárez c/ ART", sub: "Accidente laboral · Expte. 877/2025" },
	{ id: 103, titulo: "Molina c/ Empleador", sub: "Despido · Expte. 455/2026" },
	{ id: 104, titulo: "Ferreyra c/ Aseguradora", sub: "Tránsito · Expte. 2210/2025" },
];

export const LEADS_DEMO = [
	{ id: 5012, name: "Romina Aguirre", sub: "Lead #5012 · Choque en moto" },
	{ id: 5020, name: "Héctor Villalba", sub: "Lead #5020 · Despido sin causa" },
	{ id: 5033, name: "Natalia Coria", sub: "Lead #5033 · Accidente in itinere" },
];

// ── Fechas ─────────────────────────────────────────────────────────

const pad = (n: number) => String(n).padStart(2, "0");
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayKey = () => dayKey(new Date());
export const enDias = (n: number) => {
	const d = new Date();
	d.setDate(d.getDate() + n);
	return dayKey(d);
};
const haceHoras = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

export const formatDay = (key: string) => {
	const [y, m, d] = key.split("-").map(Number);
	const fecha = new Date(y, m - 1, d);
	const hoy = todayKey();
	if (key === hoy) return "Hoy";
	if (key === enDias(1)) return "Mañana";
	if (key === enDias(-1)) return "Ayer";
	const mismoAnio = y === new Date().getFullYear();
	return fecha.toLocaleDateString("es-AR", { day: "numeric", month: "short", ...(mismoAnio ? {} : { year: "numeric" }) }).replace(".", "");
};
export const isOverdue = (due: string | null, done: boolean) => !done && !!due && due < todayKey();

export const ago = (iso: string) => {
	const min = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
	if (min < 1) return "recién";
	if (min < 60) return `hace ${min} min`;
	const h = Math.round(min / 60);
	if (h < 24) return `hace ${h} h`;
	const d = Math.round(h / 24);
	return d === 1 ? "ayer" : `hace ${d} días`;
};

// ── Semilla ────────────────────────────────────────────────────────

const PEOPLE: Persona[] = [
	{ id: 1, name: "Jonatan Vilella", puesto: "Sistemas" },
	{ id: 2, name: "Dra. Valeria Ríos", puesto: "Abogada" },
	{ id: 3, name: "Dr. Martín Paz", puesto: "Abogado" },
	{ id: 4, name: "Lucía Benítez", puesto: "Ventas" },
	{ id: 5, name: "Camila Ortiz", puesto: "Administración" },
	{ id: 6, name: "Sofía Acosta", puesto: "Dirección" },
	{ id: 7, name: "Tomás Gil", puesto: "Clientes" },
	{ id: 8, name: "Paula Sosa", puesto: "Marketing" },
	{ id: 9, name: "Diego Romero", puesto: "Procurador" },
];

const TEAMS: Equipo[] = [
	{ id: 1, name: "Legales", members: [{ userId: 2, role: "ADMIN" }, { userId: 3, role: "MEMBER" }, { userId: 9, role: "MEMBER" }, { userId: 7, role: "MEMBER" }, { userId: 1, role: "MEMBER" }] },
	{ id: 2, name: "Ventas", members: [{ userId: 4, role: "ADMIN" }, { userId: 8, role: "MEMBER" }, { userId: 1, role: "MEMBER" }] },
	{ id: 3, name: "Administración", members: [{ userId: 5, role: "ADMIN" }, { userId: 6, role: "MEMBER" }] },
	{ id: 4, name: "Sistemas", members: [{ userId: 1, role: "ADMIN" }, { userId: 6, role: "MEMBER" }] },
];

const PROJECTS: Proyecto[] = [
	{ id: 1, name: "Escritos y presentaciones", description: "Todo lo que hay que presentar en el juzgado.", color: "#4ECBC4", icon: "scale", privacy: "TEAM", teamId: 1, members: [{ userId: 5, role: "COMMENTER" }], favorito: true },
	{ id: 2, name: "Audiencias y pericias", description: "Preparación de audiencias, turnos con peritos y puntos de pericia.", color: "#7A6FF0", icon: "gavel", privacy: "TEAM", teamId: 1, members: [] },
	{ id: 3, name: "Seguimiento de clientes", description: "Llamados, documentación faltante y novedades para clientes.", color: "#62D26F", icon: "users", privacy: "TEAM", teamId: 1, members: [] },
	{ id: 4, name: "Cierres y acuerdos", description: "Propuestas, negociaciones y firmas.", color: "#F1BD6C", icon: "handshake", privacy: "TEAM", teamId: 2, members: [{ userId: 2, role: "EDITOR" }], favorito: true },
	{ id: 5, name: "Campañas de diciembre", description: "Pauta, contenidos y landing de fin de año.", color: "#E58EEA", icon: "megaphone", privacy: "TEAM", teamId: 2, members: [] },
	{ id: 6, name: "Caja y gastos", description: "Rendiciones, tasas y pagos del mes.", color: "#F06A6A", icon: "wallet", privacy: "PRIVATE", teamId: 3, members: [{ userId: 1, role: "VIEWER" }] },
	{ id: 7, name: "Mejoras del backoffice", description: "Pedidos y errores del sistema.", color: "#4573D2", icon: "code", privacy: "TEAM", teamId: 4, members: [] },
	{ id: 8, name: "Planificación 2027", description: "Objetivos y prioridades del año que viene.", color: "#FC979A", icon: "target", privacy: "PRIVATE", teamId: 3, members: [{ userId: 1, role: "ADMIN" }] },
];

const SECCIONES_BASE = ["Por hacer", "En curso", "En revisión", "Hecho"];

function seedColumns(): Seccion[] {
	const cols: Seccion[] = [];
	let id = 1;
	for (const p of PROJECTS) {
		const nombres = p.id === 7 ? ["Pedidos", "Por hacer", "En curso", "Para probar", "Hecho"] : p.id === 5 ? ["Ideas", "En producción", "Publicado"] : SECCIONES_BASE;
		nombres.forEach((name, i) => {
			cols.push({ id: id++, projectId: p.id, name, position: i, isDone: i === nombres.length - 1 });
		});
	}
	return cols;
}

// [proyecto, sección (índice), título, responsables, días al vencimiento | null, prioridad, subtareas [título, hecha][], extras]
type Extra = Partial<Pick<Tarea, "description" | "cases" | "leads" | "likes">> & { comments?: [number, string, number][]; adjuntos?: [string, Adjunto["kind"], string][]; creador?: number; hecha?: number };
type Fila = [number, number, string, number[], number | null, Prioridad, [string, boolean][], Extra?];

const C = (id: number) => CASOS_DEMO.find((c) => c.id === id) ?? CASOS_DEMO[0];
const L = (id: number) => LEADS_DEMO.find((l) => l.id === id) ?? LEADS_DEMO[0];

const FILAS: Fila[] = [
	// 1 · Escritos y presentaciones
	[1, 0, "Contestar traslado de la demandada", [2], 1, "HIGH", [["Leer contestación", true], ["Redactar respuesta", false], ["Revisión final", false]], { cases: [C(103)], comments: [[3, "Ojo que el plazo corre desde el lunes.", 20]], likes: [3] }],
	[1, 0, "Redactar alegato", [2], 3, "HIGH", [["Resumen de prueba", false], ["Borrador", false], ["Revisión", false]], { cases: [C(104)] }],
	[1, 0, "Revisar plantilla de demanda de tránsito", [1], 8, "LOW", [["Actualizar jurisprudencia", false], ["Revisar cuantificación", false]], { description: "Actualizar con la Acordada 39/2025 y los nuevos topes del baremo." }],
	[1, 0, "Pedir beneficio de litigar sin gastos", [9], null, "MEDIUM", [], { cases: [C(102)] }],
	[1, 1, "Presentar escrito de ofrecimiento de prueba", [2, 9], 0, "URGENT", [["Armar listado de testigos", true], ["Adjuntar documental", true], ["Firmar y subir al SISFE", false]], { description: "Vence hoy a las 18 h. Revisar que la documental esté completa.", cases: [C(101)], adjuntos: [["ofrecimiento-prueba.pdf", "pdf", "184 KB"], ["foto-siniestro.jpg", "image", "2,1 MB"]], comments: [[2, "Ya subí la documental, falta firmar.", 3], [9, "Lo firmo ni bien llego al estudio.", 2]], likes: [1, 9] }],
	[1, 1, "Ampliar demanda por daño psicológico", [3], 5, "MEDIUM", [["Informe de la psicóloga", true], ["Calcular incapacidad", false]], { cases: [C(104)] }],
	[1, 2, "Revisar escrito de expresión de agravios", [2], 2, "HIGH", [["Leer sentencia", true], ["Marcar agravios", true]], { cases: [C(101)], comments: [[1, "Dejé comentarios en el documento.", 26]] }],
	[1, 3, "Firmar poder especial", [2], -3, "HIGH", [["Turno en escribanía", true], ["Firma del cliente", true]], { cases: [C(104)], hecha: 30 }],
	[1, 3, "Subir sentencia al expediente digital", [3], -1, "MEDIUM", [], { cases: [C(101)], hecha: 50, adjuntos: [["sentencia-gomez.pdf", "pdf", "420 KB"]] }],
	// 2 · Audiencias y pericias
	[2, 0, "Preparar pericia médica", [3], 4, "HIGH", [["Coordinar turno con perito", true], ["Enviar puntos de pericia", false]], { cases: [C(102)] }],
	[2, 0, "Citar testigos para la audiencia del 18", [9], 6, "MEDIUM", [], { cases: [C(103)] }],
	[2, 1, "Pedir historia clínica al hospital", [3], -2, "MEDIUM", [["Nota firmada por cliente", true], ["Enviar por mail", false]], { cases: [C(102)], comments: [[3, "Reclamé por teléfono, dicen que esta semana.", 30]] }],
	[2, 1, "Preparar al cliente para la audiencia de vista de causa", [2, 7], 2, "HIGH", [["Repasar declaración", false]], { cases: [C(101)] }],
	[2, 3, "Audiencia preliminar Suárez", [3], -6, "MEDIUM", [], { cases: [C(102)], hecha: 140 }],
	// 3 · Seguimiento de clientes
	[3, 0, "Llamar a cliente por documentación faltante", [1, 7], 0, "MEDIUM", [["Pedir recibos de sueldo", false], ["Pedir certificado médico", false]], { cases: [C(103)] }],
	[3, 0, "Avisar novedades del expediente a Ferreyra", [7], 1, "LOW", [], { cases: [C(104)] }],
	[3, 1, "Responder mensajes de WhatsApp pendientes", [5, 7], 0, "LOW", [["Bandeja Legales", true], ["Bandeja Ventas", false]]],
	[3, 3, "Enviar resumen mensual a clientes con sentencia", [7], -4, "LOW", [], { hecha: 90 }],
	// 4 · Cierres y acuerdos
	[4, 0, "Llamar a Romina Aguirre para cerrar honorarios", [4], 0, "HIGH", [], { leads: [L(5012)] }],
	[4, 1, "Enviar propuesta de acuerdo", [4, 2], 2, "MEDIUM", [["Calcular monto", true], ["Redactar propuesta", true], ["Aprobación del socio", false]], { cases: [C(103)], comments: [[4, "Le mandé el borrador a la Dra. Ríos.", 8]], likes: [2] }],
	[4, 2, "Revisar liquidación de representantes", [1], 1, "MEDIUM", [["Cruzar con planilla de cobros", true], ["Validar comisiones", false]]],
	[4, 3, "Onboarding de cliente nuevo", [4], -2, "MEDIUM", [["Contrato firmado", true], ["Alta en sistema", true]], { leads: [L(5020)], hecha: 40 }],
	// 5 · Campañas
	[5, 0, "Ideas de reels para fin de año", [8], 10, "LOW", []],
	[5, 1, "Landing de accidentes in itinere", [8, 1], 4, "MEDIUM", [["Textos", true], ["Diseño", false], ["Formulario", false]], { leads: [L(5033)] }],
	[5, 2, "Pauta de noviembre", [8], -8, "MEDIUM", [], { hecha: 200 }],
	// 6 · Caja y gastos
	[6, 0, "Cargar gastos del mes en caja", [5], -1, "MEDIUM", [["Tickets de movilidad", false], ["Tasas de justicia", false]]],
	[6, 1, "Rendición de tasas de justicia", [5], 3, "LOW", []],
	// 7 · Mejoras del backoffice
	[7, 0, "Exportar tareas a Excel", [1], null, "LOW", [], { creador: 6, likes: [6, 4] }],
	[7, 1, "Integración con e-SRT", [1], 7, "HIGH", [["Certificado ARCA", true], ["Mis Expedientes", false]], { description: "Falta el HAR de Mis Expedientes para terminar el scraping." }],
	[7, 2, "Notificaciones por WhatsApp de vencimientos", [1], 2, "URGENT", [["Plantilla aprobada", true], ["Envío programado", false]]],
	[7, 3, "Filtros por área en WhatsApp", [1], -1, "MEDIUM", [], { hecha: 20, likes: [4, 5, 7] }],
	// 8 · Planificación 2027
	[8, 0, "Armar presentación del mes para socios", [1, 6], 5, "MEDIUM", [["Números de ventas", true], ["Números de legales", false], ["Diapositivas", false]]],
	[8, 1, "Objetivos por área 2027", [6], 12, "HIGH", []],
];

export function estadoInicial(): Estado {
	const columns = seedColumns();
	const tasks: Tarea[] = [];
	let id = 1;
	let sub = 1;
	const pos: Record<number, number> = {};
	for (const [projectId, colIdx, title, assignees, dias, priority, subtareas, extra = {}] of FILAS) {
		const cols = columns.filter((c) => c.projectId === projectId);
		const col = cols[Math.min(colIdx, cols.length - 1)];
		pos[col.id] = (pos[col.id] ?? 0) + 1;
		const creador = extra.creador ?? assignees[0] ?? YO;
		const createdAt = haceHoras(48 + id * 7);
		const taskId = id++;
		const done = col.isDone;
		tasks.push({
			id: taskId,
			projectId,
			columnId: col.id,
			position: pos[col.id],
			parentId: null,
			title,
			description: extra.description ?? "",
			assignees,
			dueDate: dias === null ? null : enDias(dias),
			priority,
			completedAt: done ? haceHoras(extra.hecha ?? 24) : null,
			createdAt,
			updatedAt: haceHoras(id * 2),
			createdBy: creador,
			likes: extra.likes ?? [],
			cases: extra.cases ?? [],
			leads: extra.leads ?? [],
			attachments: (extra.adjuntos ?? []).map(([fileName, kind, size], i) => ({ id: taskId * 100 + i, fileName, kind, size, uploadedBy: creador })),
			comments: (extra.comments ?? []).map(([authorId, text, h], i) => ({ id: taskId * 100 + i, authorId, text, at: haceHoras(h) })),
			activity: [
				{ id: taskId * 100, actorId: creador, text: "creó esta tarea", at: createdAt },
				...(assignees.length ? [{ id: taskId * 100 + 1, actorId: creador, text: "asignó responsables", at: haceHoras(40 + taskId) }] : []),
			],
		});
		for (const [st, hecha] of subtareas) {
			tasks.push({
				id: 1000 + sub,
				projectId,
				columnId: col.id,
				position: sub++,
				parentId: taskId,
				title: st,
				description: "",
				assignees: assignees.slice(0, 1),
				dueDate: null,
				priority: "MEDIUM",
				completedAt: hecha || done ? haceHoras(10) : null,
				createdAt,
				updatedAt: createdAt,
				createdBy: creador,
				likes: [],
				cases: [],
				leads: [],
				attachments: [],
				comments: [],
				activity: [{ id: (1000 + sub) * 100, actorId: creador, text: "creó esta subtarea", at: createdAt }],
			});
		}
	}
	return {
		people: PEOPLE,
		direction: [
			{ userId: 6, role: "OWNER" },
			{ userId: 1, role: "ADMIN" },
		],
		teams: TEAMS,
		projects: PROJECTS,
		columns,
		tasks,
	};
}
