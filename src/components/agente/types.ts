// Tipos del módulo Agente IA (backend modules/agente).

export type ModoAgente = "apagado" | "compartido" | "propio";

export interface UsuarioAgente {
	id: number;
	name: string;
	email: string | null;
	image: string | null;
}

export interface Vinculo {
	id: number;
	waId: string;
	activo: boolean;
	createdAt: string;
	user: UsuarioAgente;
}

export interface MiVinculo {
	modo: ModoAgente;
	numero: string | null;
	vinculos: { id: number; waId: string; telefono: string; activo: boolean; createdAt: string }[];
	codigo: { codigo: string; expira: string } | null;
}

export interface CodigoVinculo {
	codigo: string;
	expira: string;
	numero: string | null;
	instrucciones: string;
}

export interface EstadoAgente {
	modo: ModoAgente;
	numero: string | null;
	proveedor: "openai" | "anthropic";
	modelo: string;
	herramientas: { nombre: string; descripcion: string; escritura: boolean; app: string }[];
}

export interface ResumenConversacion {
	usuario: UsuarioAgente;
	ultimoMensaje: { direccion: "ENTRANTE" | "SALIENTE"; texto: string; createdAt: string } | null;
	ultimaGestion: { herramienta: string; ok: boolean; link: string | null; createdAt: string } | null;
}

export interface MensajeAgente {
	id: number;
	direccion: "ENTRANTE" | "SALIENTE";
	texto: string;
	esAudio: boolean;
	createdAt: string;
}

export interface GestionAgente {
	id: number;
	mensajeId: number | null;
	herramienta: string;
	app: string;
	escritura: boolean;
	argumentos: unknown;
	ok: boolean;
	resultado: string | null;
	link: string | null;
	createdAt: string;
}

export interface Conversacion {
	usuario: UsuarioAgente;
	mensajes: MensajeAgente[];
	gestiones: GestionAgente[];
}

/** Nombre legible de cada herramienta. */
export const NOMBRE_HERRAMIENTA: Record<string, string> = {
	mis_tareas: "Consultó sus tareas",
	listar_tableros: "Listó tableros",
	ver_tablero: "Miró un tablero",
	crear_tarea: "Creó una tarea",
	editar_tarea: "Editó una tarea",
	agregar_checklist: "Agregó un checklist",
	buscar_persona: "Buscó a una persona",
	sumar_al_tablero: "Sumó a alguien a un tablero",
	enviar_aviso: "Mandó un aviso",
	completar_tarea: "Completó una tarea",
	mover_tarea: "Movió una tarea",
	reasignar_tarea: "Reasignó una tarea",
	cambiar_vencimiento: "Cambió un vencimiento",
	mi_agenda: "Consultó la agenda",
	buscar_causa: "Buscó una causa",
	mis_causas: "Consultó sus causas",
	causas_de_persona: "Miró las causas de alguien",
	detalle_causa: "Miró el detalle de una causa",
	contacto_cliente: "Pidió el contacto de un cliente",
	agendar_evento_causa: "Agendó un evento en una causa",
	agregar_nota_causa: "Agregó una nota a una causa",
	decretos_sisfe: "Consultó decretos del SISFE",
	kpis_gestion: "Consultó KPIs",
	consulta_gestion: "Consulta de gestión",
};

export const MODO_LABEL: Record<ModoAgente, string> = {
	apagado: "Apagado",
	compartido: "Número de la bandeja",
	propio: "Número propio",
};

export const fechaHora = (iso: string) =>
	new Date(iso).toLocaleString("es-AR", {
		day: "2-digit",
		month: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
	});
