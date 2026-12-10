// Conversaciones de ejemplo: nombres y mensajes inventados.

export type Area = "Legales" | "Ventas";
export type Estado = "enviado" | "entregado" | "leido";

export interface Mensaje {
	id: string;
	de: "yo" | "cliente";
	dia: string;
	hora: string;
	tipo: "texto" | "audio" | "documento";
	texto?: string;
	duracion?: string;
	archivo?: { nombre: string; peso: string };
	estado?: Estado;
}

export interface Conversacion {
	id: string;
	nombre: string;
	telefono: string;
	area: Area;
	online: boolean;
	noLeidos: number;
	caso?: { id: number; titulo: string };
	etiquetas: string[];
	localidad: string;
	desde: string;
	mensajes: Mensaje[];
}

let n = 0;
const m = (de: Mensaje["de"], dia: string, hora: string, texto: string, estado: Estado = "leido"): Mensaje => ({
	id: `m${++n}`,
	de,
	dia,
	hora,
	tipo: "texto",
	texto,
	estado: de === "yo" ? estado : undefined,
});

export const CONVERSACIONES: Conversacion[] = [
	{
		id: "c1",
		nombre: "Mariela Gómez",
		telefono: "+54 9 3492 41-2280",
		area: "Legales",
		online: true,
		noLeidos: 2,
		caso: { id: 101, titulo: "Gómez c/ Aseguradora" },
		etiquetas: ["Tránsito", "Audiencia próxima"],
		localidad: "Rafaela",
		desde: "marzo 2026",
		mensajes: [
			m("cliente", "Ayer", "18:02", "Hola, ¿cómo va mi causa? Me llegó una cédula a casa."),
			m("yo", "Ayer", "18:20", "Hola Mariela, sí: es la citación a la audiencia de conciliación del jueves a las 9:30."),
			{ id: "m-doc1", de: "yo", dia: "Ayer", hora: "18:21", tipo: "documento", archivo: { nombre: "Cedula_audiencia.pdf", peso: "214 KB" }, estado: "leido" },
			m("cliente", "Ayer", "18:40", "Perfecto, ¿tengo que llevar algo?"),
			m("yo", "Hoy", "09:05", "Traé el DNI original y los últimos recibos de gastos médicos que tengas."),
			{ id: "m-aud1", de: "cliente", dia: "Hoy", hora: "09:31", tipo: "audio", duracion: "0:42" },
			m("cliente", "Hoy", "09:32", "Te mandé un audio con lo que me dijo el traumatólogo"),
		],
	},
	{
		id: "c2",
		nombre: "Diego Suárez",
		telefono: "+54 9 3492 50-1173",
		area: "Legales",
		online: false,
		noLeidos: 0,
		caso: { id: 102, titulo: "Suárez c/ ART" },
		etiquetas: ["Laboral ART", "Comisión médica"],
		localidad: "Sunchales",
		desde: "agosto 2026",
		mensajes: [
			m("yo", "Hoy", "08:10", "Diego, mañana a las 14:30 tenés la comisión médica. Te esperamos 14:00 en la puerta."),
			m("cliente", "Hoy", "08:45", "Dale, ahí voy a estar. Gracias!"),
		],
	},
	{
		id: "c3",
		nombre: "Martina Quiroga",
		telefono: "+54 9 3492 66-4021",
		area: "Ventas",
		online: true,
		noLeidos: 3,
		etiquetas: ["Lead Instagram", "Tránsito"],
		localidad: "Rafaela",
		desde: "hoy",
		mensajes: [
			m("cliente", "Hoy", "10:12", "Hola! Vi el anuncio. Tuve un choque en moto la semana pasada."),
			m("cliente", "Hoy", "10:13", "Me lastimé la rodilla y el seguro del otro no me contesta."),
			m("cliente", "Hoy", "10:15", "¿Me pueden ayudar?"),
		],
	},
	{
		id: "c4",
		nombre: "Ana Molina",
		telefono: "+54 9 3492 43-7712",
		area: "Legales",
		online: false,
		noLeidos: 0,
		caso: { id: 103, titulo: "Molina c/ Empleador" },
		etiquetas: ["Despido", "Negociación"],
		localidad: "Lehmann",
		desde: "junio 2026",
		mensajes: [
			m("yo", "Ayer", "16:30", "Ana, la empresa hizo una contraoferta. Te llamamos mañana para contarte los detalles."),
			m("cliente", "Ayer", "17:02", "Bueno, quedo atenta."),
			m("yo", "Hoy", "11:00", "Te llamamos en 5 minutos", "entregado"),
		],
	},
	{
		id: "c5",
		nombre: "Ezequiel Domínguez",
		telefono: "+54 9 3492 58-0934",
		area: "Ventas",
		online: false,
		noLeidos: 1,
		etiquetas: ["Lead web", "Laboral ART"],
		localidad: "Esperanza",
		desde: "ayer",
		mensajes: [
			m("cliente", "Ayer", "21:47", "Buenas noches, llené el formulario. Me caí en la obra y la ART me dio el alta pero sigo con dolor."),
		],
	},
	{
		id: "c6",
		nombre: "Luis Ferreyra",
		telefono: "+54 9 3492 47-3388",
		area: "Legales",
		online: true,
		noLeidos: 0,
		caso: { id: 104, titulo: "Ferreyra c/ Aseguradora" },
		etiquetas: ["Tránsito", "Demanda"],
		localidad: "Rafaela",
		desde: "enero 2026",
		mensajes: [
			m("cliente", "Lunes", "12:20", "¿Ya presentaron la demanda?"),
			m("yo", "Lunes", "12:41", "Sí Luis, se presentó el viernes. Ahora esperamos que la aseguradora conteste."),
			{ id: "m-doc2", de: "yo", dia: "Lunes", hora: "12:42", tipo: "documento", archivo: { nombre: "Demanda_cargo.pdf", peso: "1,2 MB" }, estado: "leido" },
		],
	},
	{
		id: "c7",
		nombre: "Valeria Medina",
		telefono: "+54 9 3492 61-2219",
		area: "Ventas",
		online: false,
		noLeidos: 0,
		etiquetas: ["Lead Instagram", "Despido"],
		localidad: "Rafaela",
		desde: "anteayer",
		mensajes: [
			m("yo", "Ayer", "10:05", "Hola Valeria, ¿nos mandás fotos del DNI y del telegrama de despido?"),
			m("cliente", "Ayer", "10:30", "Sí, a la tarde te los mando."),
		],
	},
	{
		id: "c8",
		nombre: "Federico Luna",
		telefono: "+54 9 3492 52-6650",
		area: "Ventas",
		online: true,
		noLeidos: 0,
		etiquetas: ["Propuesta enviada", "Laboral ART"],
		localidad: "Frontera",
		desde: "noviembre 2026",
		mensajes: [
			m("yo", "Hoy", "09:50", "Federico, te paso el link para firmar el contrato y el poder."),
			m("cliente", "Hoy", "10:02", "Genial, lo firmo hoy a la noche."),
		],
	},
	{
		id: "c9",
		nombre: "Sofía Cabrera",
		telefono: "+54 9 3492 44-9013",
		area: "Ventas",
		online: false,
		noLeidos: 0,
		etiquetas: ["Referido", "Tránsito"],
		localidad: "Susana",
		desde: "noviembre 2026",
		mensajes: [m("yo", "Lunes", "15:10", "Sofía, ¿pudiste ver la propuesta que te mandamos?", "entregado")],
	},
	{
		id: "c10",
		nombre: "Nicolás Herrera",
		telefono: "+54 9 3492 59-7745",
		area: "Legales",
		online: false,
		noLeidos: 0,
		etiquetas: ["Laboral ART", "Pericia"],
		localidad: "Rafaela",
		desde: "octubre 2026",
		mensajes: [
			m("cliente", "Viernes", "13:15", "Gracias por avisarme de la pericia."),
			m("yo", "Viernes", "13:20", "De nada Nicolás, cualquier cosa escribinos."),
		],
	},
];

export const RESPUESTAS_RAPIDAS = ["Te paso el link para firmar", "¿Nos mandás fotos del DNI?", "Te llamamos en 5 minutos"];

export const AUTO_RESPUESTAS = [
	"Dale, muchas gracias!",
	"Perfecto, quedo atento/a.",
	"Buenísimo, ahora lo veo.",
	"Ok, cualquier cosa te escribo.",
];
