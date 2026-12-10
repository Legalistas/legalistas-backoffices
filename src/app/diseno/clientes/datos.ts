// Datos de ejemplo para /diseno/clientes: nombres inventados, solo para ver el diseño.

export type EstadoCliente = "activo" | "potencial" | "cerrado";

export interface CasoCliente {
	id: number;
	titulo: string;
	estado: string;
}

export interface Contacto {
	fecha: string;
	canal: "whatsapp" | "llamada" | "email" | "reunion";
	texto: string;
}

export interface Cliente {
	id: number;
	nombre: string;
	dni: string;
	ciudad: string;
	telefono: string;
	email: string;
	estado: EstadoCliente;
	alta: string; // ISO
	ultimoContacto: number; // días atrás
	casos: CasoCliente[];
	contactos: Contacto[];
	documentos: { nombre: string; tipo: string; peso: string }[];
	origen: string;
}

const hoy = new Date();
const haceDias = (n: number) => {
	const d = new Date(hoy);
	d.setDate(d.getDate() - n);
	return d.toISOString();
};

const docsBase = [
	{ nombre: "DNI frente y dorso", tipo: "PDF", peso: "820 KB" },
	{ nombre: "Poder general judicial", tipo: "PDF", peso: "1,2 MB" },
];

const historial = (canal: Contacto["canal"], dias: number, texto: string): Contacto => ({ fecha: haceDias(dias), canal, texto });

export const CLIENTES: Cliente[] = [
	{
		id: 1, nombre: "Mariela Gómez", dni: "31.245.678", ciudad: "Rafaela", telefono: "3492 45-1234", email: "mariela.gomez@correo.com",
		estado: "activo", alta: haceDias(120), ultimoContacto: 1, origen: "Recomendación",
		casos: [{ id: 101, titulo: "Gómez, Mariela c/ Aseguradora", estado: "Prueba" }],
		contactos: [
			historial("whatsapp", 1, "Le confirmamos la audiencia de conciliación."),
			historial("llamada", 9, "Consultó por el estado de la pericia médica."),
			historial("reunion", 30, "Firma del poder en el estudio."),
		],
		documentos: [...docsBase, { nombre: "Certificado médico", tipo: "PDF", peso: "540 KB" }, { nombre: "Fotos del siniestro", tipo: "ZIP", peso: "8,4 MB" }],
	},
	{
		id: 2, nombre: "Diego Suárez", dni: "28.912.003", ciudad: "Sunchales", telefono: "3493 42-7781", email: "dsuarez@correo.com",
		estado: "activo", alta: haceDias(75), ultimoContacto: 3, origen: "Facebook",
		casos: [{ id: 102, titulo: "Suárez, Diego c/ ART", estado: "Comisión médica" }],
		contactos: [
			historial("whatsapp", 3, "Recordatorio del turno en Comisión Médica."),
			historial("email", 20, "Envió los recibos de sueldo."),
		],
		documentos: [...docsBase, { nombre: "Recibos de sueldo", tipo: "PDF", peso: "2,1 MB" }],
	},
	{
		id: 3, nombre: "Ana Molina", dni: "35.678.120", ciudad: "Esperanza", telefono: "3496 40-2219", email: "ana.molina@correo.com",
		estado: "activo", alta: haceDias(18), ultimoContacto: 6, origen: "Instagram",
		casos: [{ id: 103, titulo: "Molina, Ana c/ Empleador", estado: "Negociación" }],
		contactos: [
			historial("llamada", 6, "Le contamos la oferta del empleador."),
			historial("reunion", 18, "Primera entrevista en el estudio."),
		],
		documentos: [...docsBase, { nombre: "Telegrama laboral", tipo: "PDF", peso: "310 KB" }],
	},
	{
		id: 4, nombre: "Luis Ferreyra", dni: "26.334.901", ciudad: "Rafaela", telefono: "3492 50-6612", email: "lferreyra@correo.com",
		estado: "activo", alta: haceDias(210), ultimoContacto: 12, origen: "Web",
		casos: [
			{ id: 104, titulo: "Ferreyra, Luis c/ Aseguradora", estado: "Demanda" },
		],
		contactos: [
			historial("email", 12, "Se le envió copia de la demanda presentada."),
			historial("whatsapp", 40, "Mandó la denuncia del siniestro."),
		],
		documentos: [...docsBase, { nombre: "Denuncia de siniestro", tipo: "PDF", peso: "450 KB" }],
	},
	{
		id: 5, nombre: "Carla Bustos", dni: "38.002.455", ciudad: "Frontera", telefono: "3564 41-0098", email: "carlab@correo.com",
		estado: "potencial", alta: haceDias(4), ultimoContacto: 2, origen: "Google",
		casos: [], contactos: [historial("whatsapp", 2, "Consulta por accidente in itinere."), historial("llamada", 4, "Primer contacto.")],
		documentos: [],
	},
	{
		id: 6, nombre: "Hernán Villalba", dni: "30.771.208", ciudad: "Lehmann", telefono: "3492 61-4410", email: "hvillalba@correo.com",
		estado: "activo", alta: haceDias(160), ultimoContacto: 34, origen: "Recomendación",
		casos: [{ id: 1187, titulo: "Villalba c/ Transporte del Oeste", estado: "Pericias" }],
		contactos: [historial("llamada", 34, "Se lo citó para revisión médica.")],
		documentos: docsBase,
	},
	{
		id: 7, nombre: "Rocío Albornoz", dni: "40.123.876", ciudad: "Sunchales", telefono: "3493 45-3321", email: "rocio.a@correo.com",
		estado: "potencial", alta: haceDias(8), ultimoContacto: 8, origen: "Instagram",
		casos: [], contactos: [historial("whatsapp", 8, "Pidió presupuesto por despido.")],
		documentos: [],
	},
	{
		id: 8, nombre: "Gustavo Peralta", dni: "24.556.017", ciudad: "Rafaela", telefono: "3492 43-8870", email: "gperalta@correo.com",
		estado: "cerrado", alta: haceDias(400), ultimoContacto: 65, origen: "Web",
		casos: [{ id: 982, titulo: "Peralta c/ Aseguradora", estado: "Cobrado" }],
		contactos: [historial("reunion", 65, "Entrega del cheque de la liquidación."), historial("llamada", 90, "Aviso de sentencia favorable.")],
		documentos: [...docsBase, { nombre: "Sentencia", tipo: "PDF", peso: "1,8 MB" }],
	},
	{
		id: 9, nombre: "Valeria Ocampo", dni: "33.908.442", ciudad: "Humberto Primo", telefono: "3492 47-1200", email: "vocampo@correo.com",
		estado: "activo", alta: haceDias(22), ultimoContacto: 5, origen: "Facebook",
		casos: [{ id: 1240, titulo: "Ocampo c/ ART", estado: "Inicio" }, { id: 1241, titulo: "Ocampo c/ Empleador", estado: "Intimación" }],
		contactos: [historial("whatsapp", 5, "Envió fotos del certificado."), historial("llamada", 22, "Entrevista inicial.")],
		documentos: docsBase,
	},
	{
		id: 10, nombre: "Martín Zapata", dni: "29.411.590", ciudad: "Santa Fe", telefono: "342 15-552-8890", email: "mzapata@correo.com",
		estado: "activo", alta: haceDias(300), ultimoContacto: 45, origen: "Recomendación",
		casos: [{ id: 1102, titulo: "Zapata c/ Aseguradora", estado: "Alegatos" }],
		contactos: [historial("email", 45, "Se le informó el cierre del período de prueba.")],
		documentos: docsBase,
	},
	{
		id: 11, nombre: "Florencia Ibarra", dni: "39.650.733", ciudad: "Esperanza", telefono: "3496 42-7090", email: "fibarra@correo.com",
		estado: "potencial", alta: haceDias(1), ultimoContacto: 1, origen: "Google",
		casos: [], contactos: [historial("llamada", 1, "Consulta por choque en ruta 34.")],
		documentos: [],
	},
	{
		id: 12, nombre: "Ramón Quiroga", dni: "22.187.664", ciudad: "Pilar", telefono: "3404 49-3321", email: "rquiroga@correo.com",
		estado: "cerrado", alta: haceDias(520), ultimoContacto: 120, origen: "Web",
		casos: [{ id: 870, titulo: "Quiroga c/ ART", estado: "Acuerdo homologado" }],
		contactos: [historial("reunion", 120, "Firma del acuerdo.")],
		documentos: docsBase,
	},
	{
		id: 13, nombre: "Soledad Funes", dni: "36.442.118", ciudad: "Rafaela", telefono: "3492 56-9014", email: "sfunes@correo.com",
		estado: "activo", alta: haceDias(11), ultimoContacto: 4, origen: "Instagram",
		casos: [{ id: 1252, titulo: "Funes c/ Aseguradora", estado: "Reclamo extrajudicial" }],
		contactos: [historial("whatsapp", 4, "Le pedimos el presupuesto del taller.")],
		documentos: docsBase,
	},
	{
		id: 14, nombre: "Pablo Medina", dni: "27.890.345", ciudad: "Ataliva", telefono: "3492 49-6677", email: "pmedina@correo.com",
		estado: "potencial", alta: haceDias(38), ultimoContacto: 38, origen: "Facebook",
		casos: [], contactos: [historial("llamada", 38, "Dijo que lo iba a pensar.")],
		documentos: [],
	},
];
