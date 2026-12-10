// Datos de ejemplo del embudo comercial (CRM): nombres y números inventados.
// Catálogos con los mismos nombres y orden que el CRM actual (src/constant/crm.ts).

export type Status = "IN_PROGRESS" | "WON" | "LOST";

/** Columnas del embudo, en el orden del tablero original. */
export const COLUMNAS = [
	{ id: 1, titulo: "Nueva Consulta" },
	{ id: 2, titulo: "Reunión a concretar" },
	{ id: 3, titulo: "Reunión Coordinada" },
	{ id: 4, titulo: "En Tratamiento" },
	{ id: 12, titulo: "Telegramas" },
	{ id: 5, titulo: "Pendiente De Confirmación" },
	{ id: 13, titulo: "Derivado a Partner" },
	{ id: 6, titulo: "Coordinar Reunión Poder" },
	{ id: 8, titulo: "Pendiente Poder" },
	{ id: 9, titulo: "Ganado - Trajo Poder" },
	{ id: 10, titulo: "Perdida" },
	{ id: 11, titulo: "Archivados" },
] as const;
export type ColumnaId = (typeof COLUMNAS)[number]["id"];
export const COL_GANADO = 9;
export const COL_PERDIDA = 10;
export const COL_ARCHIVADOS = 11;
export const COLUMNAS_FINALES: number[] = [9, 10, 11];
export const tituloColumna = (id: number) => COLUMNAS.find((c) => c.id === id)?.titulo ?? `Etapa ${id}`;

export const SERVICIOS = [
	{ id: 1, label: "Acc. de trabajo" },
	{ id: 2, label: "Acc. de tránsito" },
	{ id: 3, label: "Jubilaciones" },
	{ id: 4, label: "Sucesiones" },
	{ id: 5, label: "Daños y Materiales" },
	{ id: 6, label: "Civil" },
	{ id: 7, label: "Ejecutivos" },
];
export const servicio = (id: number) => SERVICIOS.find((s) => s.id === id)?.label ?? "Servicio desconocido";

/** Canales de ingreso activos, en el orden del CRM. */
export const CANALES = [
	{ id: 2, nombre: "Telemarketing" },
	{ id: 3, nombre: "Facebook" },
	{ id: 4, nombre: "Instagram" },
	{ id: 11, nombre: "TikTok" },
	{ id: 13, nombre: "Pauta" },
	{ id: 1, nombre: "Formulario" },
	{ id: 8, nombre: "Referido" },
	{ id: 14, nombre: "Plan de referidos" },
	{ id: 5, nombre: "Google" },
	{ id: 6, nombre: "Whatsapp" },
	{ id: 7, nombre: "Radio" },
	{ id: 12, nombre: "Bot Precalificación" },
	{ id: 10, nombre: "Otros" },
	{ id: 15, nombre: "Cliente" },
	{ id: 16, nombre: "App iOS" },
	{ id: 17, nombre: "App Android" },
];
export const canal = (id: number) => CANALES.find((c) => c.id === id)?.nombre ?? "Desconocido";

export const MOTIVOS_PERDIDA = [
	{ value: "PRESCRIPTO", label: "Caso prescrito" },
	{ value: "YA_TIENE_ABOGADO", label: "Ya tiene abogado" },
	{ value: "SIN_COBERTURA", label: "No tiene ART / seguro / cobertura" },
	{ value: "DESESTIMO", label: "Desestimó el servicio / no quiere avanzar el trámite" },
	{ value: "OTROS", label: "Otros", requiereDetalle: true },
] as const;
export type MotivoPerdida = (typeof MOTIVOS_PERDIDA)[number]["value"];

export const TIPOS_REUNION = [
	{ id: "VIDEO_CALL", nombre: "Videollamada" },
	{ id: "IN_PERSON_MEETING", nombre: "Reunión presencial" },
	{ id: "POWER_MEETING", nombre: "Reunión poder" },
] as const;
export type TipoReunion = (typeof TIPOS_REUNION)[number]["id"];

export const PROVINCIAS = ["Santa Fe", "Córdoba", "Entre Ríos", "Buenos Aires"];

export interface Persona {
	id: number;
	nombre: string;
}
export const VENDEDORAS: Persona[] = [
	{ id: 1, nombre: "Carla Benítez" },
	{ id: 2, nombre: "Tomás Aguirre" },
	{ id: 3, nombre: "Lucía Ferraro" },
	{ id: 4, nombre: "Milena Sosa" },
];
export const ABOGADOS_INTERNOS: Persona[] = [
	{ id: 11, nombre: "Dra. Paula Ríos" },
	{ id: 12, nombre: "Dr. Martín Paz" },
];
export const ABOGADOS_RESPONSABLES: Persona[] = [
	{ id: 21, nombre: "Dr. Esteban Vera" },
	{ id: 22, nombre: "Dra. Inés Calvo" },
	{ id: 23, nombre: "Dr. Ramiro Ojeda" },
];
const TODOS = [...VENDEDORAS, ...ABOGADOS_INTERNOS, ...ABOGADOS_RESPONSABLES];
export const persona = (id?: number) => TODOS.find((p) => p.id === id)?.nombre ?? "Sin asignar";
/** Usuario de la demo (para "Ver todas las oportunidades"). */
export const YO = 1;

// ── Tipos de lead ──────────────────────────────────────────────────

export interface Nota {
	id: number;
	texto: string;
	autor: string;
	fecha: string;
}
export interface Reunion {
	id: number;
	tipo: TipoReunion;
	fecha: string;
	nota: string;
	abogadoId: number;
	miembro: string;
	realizada: boolean;
	link?: string;
}
export interface Documento {
	id: number;
	nombre: string;
	categoria: string;
	peso: string;
	fecha: string;
}
export type TipoLog = "CREATED" | "EMAIL" | "CALL" | "MEETING" | "NOTE" | "TASK" | "STATUS_CHANGE" | "OTHER";
export interface Log {
	id: number;
	tipo: TipoLog;
	titulo: string;
	descripcion?: string;
	autor: string;
	fecha: string;
}

export interface Lead {
	id: number;
	nombre: string;
	email: string;
	telefono: string;
	servicioId: number;
	canalId: number;
	provincia: string;
	ciudad: string;
	columnId: number;
	status: Status;
	/** Etapa más avanzada a la que llegó (para el embudo de estadísticas). */
	alcanzo: number;
	vendedorId: number;
	abogInternoId?: number;
	abogRespId?: number;
	creado: string;
	accidente?: string;
	art?: string;
	seguro?: string;
	lesion?: string;
	docCompleta: boolean;
	favorito: boolean;
	motivoPerdida?: string;
	/** Minutos hasta el primer contacto. */
	respuestaMin: number;
	notas: Nota[];
	reuniones: Reunion[];
	documentos: Documento[];
	logs: Log[];
}

// ── Fechas (fijas para que el servidor y el navegador muestren lo mismo) ──

export const HOY = new Date(2026, 11, 9, 12, 0);
export function parse(iso: string) {
	const [d, t = "09:00"] = iso.split("T");
	const [y, m, dd] = d.split("-").map(Number);
	const [h, mi] = t.split(":").map(Number);
	return new Date(y, m - 1, dd, h, mi);
}
export const fecha = (iso?: string) => (iso ? parse(iso).toLocaleDateString("es-AR", { day: "2-digit", month: "short", year: "numeric" }) : "—");
export const fechaCorta = (iso: string) => parse(iso).toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" });
export const hora = (iso: string) => {
	const d = parse(iso);
	return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};
export const horasDesde = (iso: string) => (HOY.getTime() - parse(iso).getTime()) / 3_600_000;
export function hace(iso: string) {
	const h = horasDesde(iso);
	if (h < 1) return "hace minutos";
	if (h < 24) return `hace ${Math.round(h)} h`;
	const d = Math.round(h / 24);
	return `hace ${d} ${d === 1 ? "día" : "días"}`;
}

// ── Leads ──────────────────────────────────────────────────────────

// [nombre, servicio, canal, provincia, ciudad, columna, vendedora, abog. interno, abog. responsable, creado, doc completa, lesión, min. respuesta, alcanzó]
type Semilla = [string, number, number, string, string, number, number, number | 0, number | 0, string, boolean, string, number, number?];

const SEMILLAS: Semilla[] = [
	["Martina Quiroga", 2, 4, "Santa Fe", "Rafaela", 1, 1, 0, 0, "2026-12-09T10:15", false, "Esguince de rodilla", 0],
	["Ezequiel Domínguez", 1, 1, "Santa Fe", "Esperanza", 1, 2, 0, 0, "2026-12-07T21:47", false, "Lumbalgia post caída", 0],
	["Rocío Albornoz", 6, 6, "Santa Fe", "Sunchales", 1, 3, 0, 0, "2026-12-09T08:40", false, "", 0],
	["Gustavo Peralta", 2, 13, "Córdoba", "San Francisco", 1, 1, 0, 0, "2026-12-09T11:30", false, "Cervicalgia", 0],
	["Natalia Correa", 1, 16, "Santa Fe", "Rafaela", 1, 4, 0, 0, "2026-12-08T07:20", false, "Tendinitis", 0],
	["Joaquín Sosa", 2, 2, "Santa Fe", "Santa Fe", 2, 2, 11, 0, "2026-12-06T16:00", false, "Fractura de muñeca", 14],
	["Valeria Medina", 6, 3, "Santa Fe", "Rafaela", 2, 3, 12, 0, "2026-12-05T09:10", false, "", 22],
	["Hernán Godoy", 1, 12, "Entre Ríos", "Paraná", 3, 4, 11, 21, "2026-12-04T13:00", false, "Lesión de hombro in itinere", 8],
	["Camila Ríos", 2, 8, "Santa Fe", "Rafaela", 3, 1, 12, 22, "2026-12-03T18:30", false, "Traumatismo de tobillo", 35],
	["Diego Ledesma", 1, 5, "Santa Fe", "Rafaela", 4, 2, 11, 21, "2026-12-02T10:00", false, "Hernia lumbar", 12],
	["Florencia Ortiz", 2, 11, "Córdoba", "Córdoba", 4, 3, 12, 23, "2026-11-28T15:20", true, "Traumatismo de hombro", 19],
	["Matías Villalba", 6, 6, "Santa Fe", "Rafaela", 12, 4, 11, 22, "2026-11-27T11:45", false, "", 6],
	["Agustina Paz", 2, 1, "Santa Fe", "Sunchales", 5, 1, 12, 21, "2026-12-01T09:30", true, "Cirugía de tobillo", 25],
	["Federico Luna", 1, 14, "Santa Fe", "Frontera", 5, 2, 11, 23, "2026-11-30T14:00", false, "Amputación parcial de dedo", 10],
	["Sofía Cabrera", 2, 8, "Buenos Aires", "La Plata", 13, 3, 12, 22, "2026-11-25T17:10", true, "Fractura de cadera", 41],
	["Ramiro Acosta", 5, 3, "Santa Fe", "Rafaela", 6, 4, 11, 21, "2026-12-03T12:00", true, "Daños en vehículo", 16],
	["Lorena Vázquez", 2, 17, "Santa Fe", "Rafaela", 6, 1, 12, 23, "2026-12-04T19:40", false, "Golpe en la cabeza", 5],
	["Pablo Benavídez", 1, 2, "Santa Fe", "Lehmann", 8, 2, 11, 22, "2026-11-29T10:30", true, "Quemadura en mano", 9],
	["Marisa Toledo", 3, 15, "Santa Fe", "Rafaela", 8, 3, 12, 21, "2026-12-02T08:50", false, "", 30],
	["Paula Giménez", 2, 8, "Santa Fe", "Rafaela", 9, 1, 11, 22, "2026-12-01T16:00", true, "Politraumatismo", 7],
	["Nicolás Herrera", 1, 1, "Santa Fe", "Esperanza", 9, 4, 12, 21, "2026-12-03T09:15", true, "Lesión de columna", 11],
	["Brenda Olmos", 2, 13, "Córdoba", "San Francisco", 9, 2, 11, 23, "2026-12-05T13:30", true, "Fractura de clavícula", 4],
	["Julieta Romero", 6, 6, "Santa Fe", "Rafaela", 10, 3, 0, 0, "2026-12-02T10:00", false, "", 55, 2],
	["Bruno Castillo", 2, 4, "Santa Fe", "Santa Fe", 10, 2, 11, 0, "2026-12-04T15:00", false, "Contusiones leves", 18, 3],
	["Celeste Arias", 1, 3, "Entre Ríos", "Paraná", 10, 4, 12, 21, "2026-11-26T11:20", false, "Lumbalgia", 70, 4],
	["Andrés Molina", 4, 10, "Santa Fe", "Rafaela", 11, 1, 0, 0, "2026-11-20T09:00", false, "", 120, 2],
	["Gisela Ferreyra", 2, 5, "Santa Fe", "Rosario", 2, 1, 11, 0, "2026-11-18T10:00", false, "Esguince cervical", 27],
	["Leandro Bustos", 1, 7, "Santa Fe", "Sunchales", 4, 3, 12, 22, "2026-11-15T14:00", false, "Fractura de pie", 13],
	["Daniela Prado", 7, 2, "Santa Fe", "Rafaela", 9, 2, 11, 23, "2026-11-12T12:00", true, "", 6],
	["Mauro Gutiérrez", 2, 4, "Córdoba", "Córdoba", 10, 4, 0, 0, "2026-11-10T16:30", false, "Golpe en rodilla", 90, 1],
];

const ARTS = ["Galeno ART", "Experta ART", "La Segunda ART", "Provincia ART", "Asociart ART"];
const SEGUROS = ["La Segunda", "Sancor Seguros", "San Cristóbal", "Federación Patronal", "Rivadavia"];
const MOTIVOS = ["DESESTIMO", "SIN_COBERTURA", "YA_TIENE_ABOGADO", "PRESCRIPTO", "OTROS"];

function sumarDias(iso: string, dias: number, h = 10) {
	const d = parse(iso);
	d.setDate(d.getDate() + dias);
	d.setHours(h, 0, 0, 0);
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}T${String(h).padStart(2, "0")}:00`;
}

const ORDEN: number[] = [1, 2, 3, 4, 12, 5, 13, 6, 8, 9];
export const ordenEtapa = (col: number) => ORDEN.indexOf(col);

export const LEADS: Lead[] = SEMILLAS.map((s, i) => {
	const [nombre, servicioId, canalId, provincia, ciudad, columnId, vendedorId, abInt, abResp, creado, docCompleta, lesion, respuestaMin, alcanzoLost] = s;
	const id = 1480 + i * 3;
	const status: Status = columnId === 9 ? "WON" : columnId === 10 ? "LOST" : "IN_PROGRESS";
	const alcanzo = alcanzoLost ?? columnId;
	const vend = persona(vendedorId);
	const pos = ordenEtapa(alcanzo);
	const logs: Log[] = [{ id: 1, tipo: "CREATED", titulo: "Oportunidad creada", descripcion: `Ingresó por ${canal(canalId)}`, autor: "Sistema", fecha: creado }];
	const notas: Nota[] = [];
	const reuniones: Reunion[] = [];
	const documentos: Documento[] = [];
	if (pos >= 1 || status !== "IN_PROGRESS") {
		logs.push({ id: 2, tipo: "CALL", titulo: "Llamada de primer contacto", descripcion: "Cuenta cómo fue el hecho y qué atención médica recibió.", autor: vend, fecha: sumarDias(creado, 0, 12) });
		notas.push({ id: 1, texto: `Primer contacto OK. ${lesion ? `Refiere ${lesion.toLowerCase()}.` : "Consulta por despido."} Pide que lo llamemos a la tarde.`, autor: vend, fecha: sumarDias(creado, 0, 12) });
	}
	if (pos >= 2) {
		reuniones.push({ id: 1, tipo: "VIDEO_CALL", fecha: sumarDias(creado, 2, 11), nota: "Entrevista inicial con abogado", abogadoId: abResp || 21, miembro: vend, realizada: pos >= 3, link: "https://meet.google.com/abc-defg-hij" });
		logs.push({ id: 3, tipo: "MEETING", titulo: "Videollamada coordinada", autor: vend, fecha: sumarDias(creado, 1, 10) });
	}
	if (pos >= 3) {
		documentos.push({ id: 1, nombre: "DNI_frente_dorso.pdf", categoria: "Identidad", peso: "412 KB", fecha: sumarDias(creado, 2, 15) });
		documentos.push({ id: 2, nombre: servicioId === 1 ? "Denuncia_ART.pdf" : "Denuncia_policial.pdf", categoria: "Denuncia", peso: "1,1 MB", fecha: sumarDias(creado, 3, 9) });
		notas.push({ id: 2, texto: "Legales confirma factibilidad. Falta certificado médico actualizado.", autor: persona(abInt || 11), fecha: sumarDias(creado, 3, 16) });
	}
	if (pos >= 7) {
		reuniones.push({ id: 2, tipo: "POWER_MEETING", fecha: sumarDias(creado, 5, 10), nota: "Firma de poder en Alem 80", abogadoId: abResp || 21, miembro: vend, realizada: status === "WON" });
		logs.push({ id: 4, tipo: "EMAIL", titulo: "Email de etapa enviado", descripcion: "Coordinar Reunión Poder", autor: "Sistema", fecha: sumarDias(creado, 4, 9) });
	}
	if (status === "WON") {
		documentos.push({ id: 3, nombre: "Poder_firmado.pdf", categoria: "Poder", peso: "860 KB", fecha: sumarDias(creado, 5, 12) });
		logs.push({ id: 5, tipo: "STATUS_CHANGE", titulo: "Ganado - Trajo Poder", descripcion: `Caso #${2200 + i} creado desde el CRM`, autor: vend, fecha: sumarDias(creado, 5, 13) });
	}
	const motivo = status === "LOST" ? MOTIVOS[i % MOTIVOS.length] : undefined;
	if (status === "LOST") logs.push({ id: 6, tipo: "STATUS_CHANGE", titulo: "Perdida", descripcion: MOTIVOS_PERDIDA.find((m) => m.value === motivo)?.label, autor: vend, fecha: sumarDias(creado, 3, 17) });
	return {
		id,
		nombre,
		email: `${nombre.split(" ")[0].toLowerCase()}.${nombre.split(" ")[1].toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")}@correo.com`,
		telefono: `+54 9 3492 ${40 + ((i * 7) % 50)}-${String(1000 + ((i * 1373) % 9000)).slice(0, 4)}`,
		servicioId,
		canalId,
		provincia,
		ciudad,
		columnId,
		status,
		alcanzo,
		vendedorId,
		abogInternoId: abInt || undefined,
		abogRespId: abResp || undefined,
		creado,
		accidente: lesion ? sumarDias(creado, -6 - (i % 9), 8) : undefined,
		art: servicioId === 1 ? ARTS[i % ARTS.length] : undefined,
		seguro: servicioId === 2 ? SEGUROS[i % SEGUROS.length] : undefined,
		lesion: lesion || undefined,
		docCompleta,
		favorito: i % 7 === 0,
		motivoPerdida: motivo,
		respuestaMin,
		notas: notas.reverse(),
		reuniones,
		documentos,
		logs: logs.reverse(),
	};
});
