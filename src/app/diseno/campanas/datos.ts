// Datos de ejemplo de Agendas y campañas (copia de /admin/whatsapp/agendas, sin backend).

export interface Agenda {
	id: number;
	nombre: string;
}

export interface Contacto {
	id: number;
	nombre: string;
	telefono: string;
	vendedor: string | null;
	agendaIds: number[];
	baja: boolean;
}

export interface Plantilla {
	sid: string;
	nombre: string;
	categoria: string | null;
	texto: string;
	variables: { key: string; ejemplo: string }[];
}

export type EstadoDest = "PENDIENTE" | "ENVIADO" | "OMITIDO" | "ERROR";
export type StatusTwilio = "sent" | "delivered" | "read" | "failed" | "undelivered";

export interface Destinatario {
	id: number;
	nombre: string;
	waId: string;
	estado: EstadoDest;
	status?: StatusTwilio;
	errorCode?: string;
	detalle?: string;
}

export interface Campana {
	id: number;
	nombre: string;
	plantillaNombre: string;
	agendaId: number | null;
	autor: string;
	fecha: string;
	estado: "ENVIANDO" | "ENVIADA";
	destinatarios: Destinatario[];
	agendaNoEnviados?: string;
}

export interface Resumen {
	total: number;
	enviados: number;
	entregados: number;
	leidos: number;
	fallidos: number;
	omitidos: number;
	pendientes: number;
}

export const AGENDAS: Agenda[] = [
	{ id: 1, nombre: "Accidentes de tránsito 2026" },
	{ id: 2, nombre: "Consultas sin cerrar" },
	{ id: 3, nombre: "Clientes Rafaela" },
	{ id: 4, nombre: "No enviados · Fin de año" },
];

const VENDEDORES = ["Candela Ruiz", "Micaela Gómez", "Sofía Bianchi", null];
const NOMBRES = [
	"Alvarez Raúl", "Monjes Braian", "Peralta Lucía", "Fernández Marcos", "Ríos Daiana", "Godoy Esteban", "Sosa Valentina",
	"Ledesma Iván", "Acosta Romina", "Benítez Franco", "Cabrera Julieta", "Domínguez Tomás", "Herrera Agostina", "Ibarra Nicolás",
	"Juárez Camila", "Luna Gastón", "Medina Florencia", "Navarro Ezequiel", "Ojeda Milagros", "Paz Leandro", "Quiroga Antonella",
	"Romero Matías", "Suárez Belén", "Toledo Damián", "Vera Celeste", "Zalazar Joaquín", "Aguirre Pilar", "Bustos Facundo",
	"Correa Rocío", "Díaz Hernán", "Escobar Melina", "Figueroa Lautaro", "Gutiérrez Abril", "Molina Sergio", "Ponce Carla",
	"Ramírez Diego", "Silva Noelia", "Torres Bruno", "Villalba Ayelén", "Gómez Ramiro",
];
const CARACT = ["3492", "342", "341", "351", "381", "3496", "3404"];

export const CONTACTOS: Contacto[] = NOMBRES.map((nombre, i) => {
	const c = CARACT[i % CARACT.length];
	const resto = String(4000000 + ((i * 7919) % 5999999)).slice(0, 10 - c.length);
	const agendaIds = [1, 2, 3].filter((a) => (i + a) % (a + 2) === 0);
	if (i % 9 === 4) agendaIds.push(4);
	return {
		id: i + 1,
		nombre: i === 17 ? "" : nombre,
		telefono: `${c} ${resto}`,
		vendedor: VENDEDORES[i % VENDEDORES.length],
		agendaIds,
		baja: i % 11 === 6,
	};
});

export const PLANTILLAS: Plantilla[] = [
	{
		sid: "HX1a2b",
		nombre: "seguimiento_consulta",
		categoria: "MARKETING",
		texto: "Hola {{1}}, te escribe {{2}} de Legalistas. ¿Pudiste juntar la documentación del accidente? Si querés lo vemos juntos esta semana. Respondé BAJA si no querés recibir más mensajes.",
		variables: [
			{ key: "1", ejemplo: "{nombre}" },
			{ key: "2", ejemplo: "{vendedor}" },
		],
	},
	{
		sid: "HX3c4d",
		nombre: "saludo_fin_de_anio",
		categoria: "MARKETING",
		texto: "¡Hola {{1}}! Desde Legalistas te deseamos felices fiestas 🎄. {{2}}",
		variables: [
			{ key: "1", ejemplo: "{nombre}" },
			{ key: "2", ejemplo: "Seguimos atendiendo hasta el 23/12." },
		],
	},
	{
		sid: "HX5e6f",
		nombre: "recordatorio_turno",
		categoria: "UTILITY",
		texto: "Hola {{1}}, te recordamos tu reunión con el estudio el {{2}}. Cualquier cambio avisanos por acá.",
		variables: [
			{ key: "1", ejemplo: "{nombre}" },
			{ key: "2", ejemplo: "jueves 11/12 a las 10 h" },
		],
	},
];

export const MOTIVOS_TWILIO: Record<string, string> = {
	"30008": "Error desconocido de WhatsApp; probá de nuevo más tarde",
	"63003": "El número no existe en WhatsApp",
	"63016": "Pasaron más de 24 h del último mensaje del cliente: solo se le puede escribir con una plantilla",
	"63024": "El número no tiene WhatsApp o no puede recibir mensajes",
	"63049": "Meta no lo entregó: limita cuántos mensajes de marketing recibe cada persona",
};
export const motivoTwilio = (code: string) => MOTIVOS_TWILIO[code] ?? `Error de Twilio ${code}`;

export const waId = (tel: string) => `549${tel.replace(/\D/g, "")}`;

/** Destinatarios de una agenda con resultados variados (determinístico). */
export function destinatariosDe(contactos: Contacto[], semilla: number, pendientes = 0): Destinatario[] {
	const errores = Object.keys(MOTIVOS_TWILIO);
	return contactos.map((c, i) => {
		const base = { id: semilla * 1000 + c.id, nombre: c.nombre, waId: waId(c.telefono) };
		if (i >= contactos.length - pendientes) return { ...base, estado: "PENDIENTE" };
		if (c.baja) return { ...base, estado: "OMITIDO", detalle: "Pidió la BAJA" };
		const r = (i * 37 + semilla * 13) % 20;
		if (r === 0) return { ...base, estado: "ERROR", detalle: "El número no es un celular válido" };
		if (r <= 2) return { ...base, estado: "ENVIADO", status: "undelivered", errorCode: errores[(i + semilla) % errores.length] };
		if (r <= 5) return { ...base, estado: "ENVIADO", status: "sent" };
		if (r <= 11) return { ...base, estado: "ENVIADO", status: "delivered" };
		return { ...base, estado: "ENVIADO", status: "read" };
	});
}

export const enAgenda = (agendaId: number | null) => (agendaId === null ? CONTACTOS : CONTACTOS.filter((c) => c.agendaIds.includes(agendaId)));

export const CAMPANAS: Campana[] = [
	{
		id: 3,
		nombre: "Consultas sin cerrar · 05/12/2026",
		plantillaNombre: "seguimiento_consulta",
		agendaId: 2,
		autor: "Candela Ruiz",
		fecha: "2026-12-05T10:42",
		estado: "ENVIADA",
		destinatarios: destinatariosDe(enAgenda(2), 3),
	},
	{
		id: 2,
		nombre: "Fin de año · Clientes",
		plantillaNombre: "saludo_fin_de_anio",
		agendaId: null,
		autor: "Milagros Paz",
		fecha: "2026-12-01T09:15",
		estado: "ENVIADA",
		destinatarios: destinatariosDe(CONTACTOS, 2),
		agendaNoEnviados: "No enviados · Fin de año",
	},
	{
		id: 1,
		nombre: "Accidentes de tránsito · noviembre",
		plantillaNombre: "seguimiento_consulta",
		agendaId: 1,
		autor: "Candela Ruiz",
		fecha: "2026-11-18T16:03",
		estado: "ENVIADA",
		destinatarios: destinatariosDe(enAgenda(1), 1),
	},
];

export function resumen(ds: Destinatario[]): Resumen {
	const r: Resumen = { total: ds.length, enviados: 0, entregados: 0, leidos: 0, fallidos: 0, omitidos: 0, pendientes: 0 };
	for (const d of ds) {
		if (d.estado === "PENDIENTE") r.pendientes++;
		else if (d.estado === "OMITIDO") r.omitidos++;
		else if (d.estado === "ERROR") r.fallidos++;
		else {
			r.enviados++;
			if (d.status === "failed" || d.status === "undelivered") r.fallidos++;
			if (d.status === "delivered" || d.status === "read") r.entregados++;
			if (d.status === "read") r.leidos++;
		}
	}
	return r;
}

/** Nombre de pila del vendedor, como lo completa el backend en {vendedor}. */
export const nombreVendedor = (nombre: string | null) => {
	const partes = nombre?.trim().split(/\s+/).filter(Boolean) ?? [];
	return partes[0] ?? "parte del equipo";
};

export const fecha = (iso: string) =>
	new Date(iso).toLocaleString("es-AR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });
