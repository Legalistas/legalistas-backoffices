// Datos de ejemplo del detalle de un caso (/diseno/casos/[id]). Todo inventado.
import type { Caso, Etapa, Tipo } from "../datos";

// ── Catálogos (mismos valores que el backoffice) ───────────────────

/** Etapas del caso (lib/constant stageCases + stage-mapping mainSteps). */
export const ETAPAS_CASO = ["Documentación", "Administrativo", "Judicial", "Incapacidad", "Cierre", "Experiencia", "Archivado"] as const;

export const SERVICIOS = [
	"Acc. de trabajo",
	"Acc. de transito",
	"Jubilaciones",
	"Sucesiones",
	"Daños y materiales",
	"Despidos",
	"Civil",
	"Ejecutivos",
	"Accidente in Itinere",
	"Enfermedad Profesional",
] as const;
/** Servicios que van por la ART (id 1, 9, 10). */
export const SERVICIOS_ART = [1, 9, 10];

export const SUBETAPAS: Record<number, { campo: string; opciones: string[] }> = {
	1: { campo: "Documentación", opciones: ["Pendiente", "Completada"] },
	2: { campo: "Administrativo", opciones: ["1. Iniciado", "2. Estudios médicos", "3. Rechazo", "4. Pronto despacho", "5. Recibos de sueldos"] },
	5: { campo: "Cierre", opciones: ["En cierre", "Convenio"] },
};

export const TIPOS_PROCESO = [
	{ id: 1, label: "Administrativo SRT - Pendiente Documentación", admin: true },
	{ id: 2, label: "Administrativo SRT - Determinacion Incapacidad", admin: true },
	{ id: 3, label: "Administrativo SRT - Rechazo", admin: true },
	{ id: 4, label: "Administrativo SRT - Divergencia Alta", admin: true },
	{ id: 5, label: "Administrativo SRT - Valoracion Daño", admin: true },
	{ id: 6, label: "Accidente de Trabajo - Sumarísimo", admin: false },
	{ id: 7, label: "Accidente de Trabajo - Ordinario", admin: false },
	{ id: 8, label: "Administrativo - AGEM", admin: true },
	{ id: 9, label: "Administrativo - Reclamo Extrajudicial", admin: true },
	{ id: 10, label: "Medidas Aseguramiento Pruebas", admin: false },
	{ id: 11, label: "Medidas Cautelar Bienes", admin: false },
	{ id: 12, label: "Daños y Perjuicios", admin: false },
	{ id: 13, label: "Ejecutivos", admin: false },
	{ id: 14, label: "Declaratoria de Herederos", admin: false },
];
export const JURISDICCIONES = ["Rafaela (5ª Circunscripción)", "Santa Fe (1ª Circunscripción)", "Rosario (2ª Circunscripción)", "Comisión Médica N.º 21"];
export const JUZGADOS = [
	"CCC 2 - Juzgado Civil y Comercial N.º 2",
	"CCC 1 - Juzgado Civil y Comercial N.º 1",
	"L 1 - Juzgado Laboral N.º 1",
	"L 2 - Juzgado Laboral N.º 2",
];
export const TIPOS_PARTE = ["Actor", "Demandado", "Tercero citado en garantía", "Testigo", "Perito"] as const;
export const CATEGORIAS_GASTO = ["Cédula", "Tasa de justicia", "Honorarios", "Peritos", "Notificaciones", "Copias certificadas", "Bonos", "Traslados", "Otros"];
export const TIPOS_EVENTO = {
	Audiencia: ["Conciliación", "Preliminar", "Testimonial", "Vista de causa"],
	Pericia: ["Médica", "Psicológica", "Mecánica", "Contable"],
	Reunión: ["Con el cliente", "Con la contraria"],
} as const;
export type TipoEvento = keyof typeof TIPOS_EVENTO;
export const EQUIPO_INTERNO = ["Lucía Méndez", "Tomás Ibarra", "Carolina Vega"];

/** Mensaje de WhatsApp por etapa (stageDefaultMessages, resumido). */
export const MENSAJE_ETAPA: Record<number, string> = {
	1: "Hola {{nombre}} 👋\n\nYa comenzamos a trabajar en tu caso (Expediente Nº {{numero}}). Estamos juntando la documentación necesaria. Si nos falta algo, te lo pedimos por acá.\n\nEquipo Legalistas",
	2: "Hola {{nombre}} 👋\n\nTu caso (Expediente Nº {{numero}}) está en la etapa administrativa. Iniciamos el trámite y te avisamos cada novedad.\n\nEquipo Legalistas",
	3: "Hola {{nombre}} 👋\n\nTu caso (Expediente Nº {{numero}}) ya está en la Justicia. Los tiempos dependen del juzgado, pero lo seguimos día a día.\n\nEquipo Legalistas",
	4: "Hola {{nombre}} 👋\n\nEstamos en la etapa de determinación de incapacidad de tu caso (Nº {{numero}}). Pronto te contamos el resultado de la pericia.\n\nEquipo Legalistas",
	5: "Hola {{nombre}} 👋\n\n¡Buenas noticias! Tu caso (Nº {{numero}}) está en etapa de cierre. Te vamos a contactar para coordinar el cobro.\n\nEquipo Legalistas",
	6: "Hola {{nombre}} 👋\n\nTu caso (Nº {{numero}}) terminó. ¡Gracias por confiar en nosotros! Si nos dejás una reseña en Google nos ayudás muchísimo.\n\nEquipo Legalistas",
	7: "Hola {{nombre}} 👋\n\nArchivamos tu caso (Nº {{numero}}). Cualquier cosa que necesites, escribinos.\n\nEquipo Legalistas",
};

// ── Tipos ──────────────────────────────────────────────────────────

export interface Expediente { id: number; titulo: string; cuij: string | null; tipo: "Administrativo" | "Judicial"; proceso: string; jurisdiccion: string; juzgado: string | null; lesion: string }
export interface Nota { id: number; autor: string; fecha: string; texto: string; crm?: boolean; menciones?: string[] }
export interface Cedula { id: number; expedienteId: number; destinatario: string; tipo: "Carta certificada al demandado" | "Común a cualquiera"; estado: "Generada" | "Diligenciada" | "Pendiente" | "Devuelta"; fecha: string; juez: string; secretaria: string }
export interface Escrito { id: number; expedienteId: number; titulo: string; fecha: string; plantilla: string | null; pdf: string | null }
export interface Evento { id: number; expedienteId: number; tipo: TipoEvento; subtipo: string; fecha: string; hora: string; lugar: string; responsable: string; estado: "pendiente" | "reprogramado" | "completado"; asistencia: "Confirmada" | "Sin confirmar"; observaciones: string; agendado: boolean }
export interface Archivo { nombre: string; peso: string; fecha: string }
export interface Carpeta { nombre: string; archivos: Archivo[]; sub?: Carpeta[] }
export interface Parte { id: number; tipo: (typeof TIPOS_PARTE)[number]; nombre: string; documento: string; provincia: string; ciudad: string; cp: string; direccion: string; telefono: string; expedienteId: number | null; catalogo: boolean }
export interface Hito { id: number; tipo: "caso" | "nota" | "plazo" | "evento" | "informe" | "escrito" | "cedula" | "documento" | "expediente" | "email" | "whatsapp" | "crm"; titulo: string; detalle: string; fecha: string; autor: string }
export interface Plazo { id: number; expedienteId: number; titulo: string; tipoPlazo: string; notificacion: string; dias: number; tipoDias: "Días hábiles" | "Días corridos"; vence: string; estado: "pendiente" | "cumplido" | "vencido"; aviso: number; excluidos: string[]; prorroga: boolean; ajuste?: string }
export interface Gasto { id: number; descripcion: string; categoria: string; monto: number; fechaPago: string; pagaQuien: "Estudio" | "Abogado externo"; estado: "pendiente" | "pagado" | "reintegro"; caja?: string }
export interface Mensaje { id: number; de: "cliente" | "estudio"; texto: string; fecha: string; archivo?: string }
export interface Consulta { id: number; asunto: string; estado: "Pendiente" | "Abierta" | "Cerrada"; mensajes: Mensaje[] }
export interface InformeEnviado { id: number; fecha: string; enviado: boolean; canal: string }
export interface NovedadPJ { id: number; fecha: string; novedad: string; tipo: "notificacion" | "resolucion" | "cargo" | "otro"; reciente: boolean }
export interface Analisis { id: number; archivo: string; fecha: string; estado: "DONE" | "RUNNING" | "FAILED"; probabilidad?: number; estadoProcesal?: string; pruebas?: string[]; proximoEscrito?: string; riesgos?: string[] }

export interface Detalle {
	numero: number;
	stageId: number;
	servicioId: number;
	subetapa: string;
	interno: string;
	mailsEtapa: boolean;
	resenaGoogle: boolean;
	creado: string;
	actualizado: string;
	estado: "Nuevo" | "Ganado" | "Perdido";
	lesion: string;
	incapacidad: string;
	lugar: string;
	ingreso: string;
	categoria: string;
	alta: string;
	relato: string;
	expedientes: Expediente[];
	notas: Nota[];
	cedulas: Cedula[];
	escritos: Escrito[];
	eventos: Evento[];
	liquidaciones: Archivo[];
	partes: Parte[];
	asistencias: { tipo: string; fecha: string; confirmacion: string; realizada: boolean; abogado: string; agendo: string; nota: string }[];
	hitos: Hito[];
	documentos: Carpeta[];
	formulariosSrt: { nombre: string; fecha: string; autor: string }[];
	plazos: Plazo[];
	gastos: Gasto[];
	consultas: Consulta[];
	informes: InformeEnviado[];
	estadoActual: string;
	pj: Record<number, { organismo: string; sincronizado: string; novedades: NovedadPJ[] }>;
	analisis: Analisis[];
}

// ── Generador ──────────────────────────────────────────────────────

/** Fecha ISO a n días de hoy (negativo = pasado). */
export function dia(n: number, h = 10, m = 0) {
	const d = new Date();
	d.setDate(d.getDate() + n);
	d.setHours(h, m, 0, 0);
	return d.toISOString();
}

const ETAPA_A_STAGE: Record<Etapa, number> = { "Comisión médica": 2, Demanda: 3, Prueba: 3, Negociación: 4, Sentencia: 5 };
const TIPO_A_SERVICIO: Record<Tipo, number> = { LRT: 1, "Acc. de tránsito": 2, Despido: 6, Daños: 5 };

export function detalleDe(caso: Caso): Detalle {
	const stageId = caso.cerradoEsteMes ? 6 : ETAPA_A_STAGE[caso.etapa];
	const servicioId = TIPO_A_SERVICIO[caso.tipo];
	const resp = caso.responsable ?? "Dra. Ríos";
	const demandado = caso.caratula.split(" c/ ")[1] ?? "Demandada";
	const admin = caso.tipo === "LRT";
	const lesion = caso.tipo === "Despido" ? "—" : caso.tipo === "LRT" ? "Lumbalgia postraumática" : "Fractura de muñeca derecha";

	const expedientes: Expediente[] = [
		admin
			? { id: 1, titulo: `${caso.cliente} S/ Administrativo SRT - Determinacion Incapacidad`, cuij: null, tipo: "Administrativo", proceso: TIPOS_PROCESO[1].label, jurisdiccion: JURISDICCIONES[3], juzgado: null, lesion }
			: { id: 1, titulo: `${caso.caratula} S/ Daños y Perjuicios`, cuij: "21-02345678-9", tipo: "Judicial", proceso: caso.tipo === "Despido" ? "Accidente de Trabajo - Ordinario" : "Daños y Perjuicios", jurisdiccion: JURISDICCIONES[0], juzgado: JUZGADOS[0], lesion },
		{ id: 2, titulo: `${caso.cliente} S/ Medidas Aseguramiento Pruebas`, cuij: admin ? null : "21-02349911-4", tipo: "Judicial", proceso: "Medidas Aseguramiento Pruebas", jurisdiccion: JURISDICCIONES[0], juzgado: admin ? null : JUZGADOS[1], lesion: admin ? "Hernia de disco L4-L5" : lesion },
	];
	const judicial = expedientes.filter((e) => e.tipo === "Judicial");
	const ej = judicial[0]?.id ?? 2;

	return {
		numero: 1000 + caso.id * 3,
		stageId,
		servicioId,
		subetapa: stageId === 2 ? "2. Estudios médicos" : stageId === 5 ? "En cierre" : "Pendiente",
		interno: EQUIPO_INTERNO[caso.id % EQUIPO_INTERNO.length],
		mailsEtapa: true,
		resenaGoogle: false,
		creado: dia(-210),
		actualizado: dia(0, new Date().getHours() - 3),
		estado: caso.cerradoEsteMes ? "Ganado" : "Nuevo",
		lesion,
		incapacidad: caso.tipo === "Despido" ? "" : "18,5",
		lugar: "Bv. Santa Fe y Lavalle, Rafaela",
		ingreso: "2019-03-01",
		categoria: "Operario calificado",
		alta: "2025-06-20",
		relato: "Circulaba en moto por Bv. Santa Fe cuando un auto que no respetó la prioridad de paso lo embistió de costado. Intervino la policía y fue atendido en la guardia del hospital el mismo día.",
		expedientes,
		notas: [
			{ id: 3, autor: resp, fecha: dia(-1, 17, 20), texto: "El cliente pidió que lo contactemos solo por WhatsApp, después de las 18 h.", menciones: ["Lucía Méndez"] },
			{ id: 2, autor: "Candela Ruiz", fecha: dia(-30, 11), texto: "Lead convertido desde el CRM: vino por recomendación de un ex cliente. Trae denuncia policial y fotos.", crm: true },
			{ id: 1, autor: "Dr. Paz", fecha: dia(-45, 9, 40), texto: "Revisar si conviene pedir medida cautelar sobre la póliza antes de la audiencia." },
		],
		cedulas: [
			{ id: 1, expedienteId: ej, destinatario: demandado, tipo: "Carta certificada al demandado", estado: "Diligenciada", fecha: dia(-60), juez: "Dr. Martín Sosa", secretaria: "Secretaría N.º 1" },
			{ id: 2, expedienteId: ej, destinatario: "Seguros del Litoral S.A.", tipo: "Carta certificada al demandado", estado: "Pendiente", fecha: dia(-5), juez: "Dr. Martín Sosa", secretaria: "Secretaría N.º 1" },
			{ id: 3, expedienteId: ej, destinatario: "Ramiro Ledesma (testigo)", tipo: "Común a cualquiera", estado: "Devuelta", fecha: dia(-18), juez: "Dr. Martín Sosa", secretaria: "Secretaría N.º 1" },
		],
		escritos: [
			{ id: 1, expedienteId: 1, titulo: "Demanda", fecha: dia(-180, 12), plantilla: "Demanda · Daños por tránsito", pdf: dia(-180, 13) },
			{ id: 2, expedienteId: 1, titulo: "Ofrece prueba", fecha: dia(-40, 10), plantilla: "Prueba · Ofrecimiento", pdf: dia(-40, 11) },
			{ id: 3, expedienteId: 1, titulo: "Solicita pronto despacho", fecha: dia(-3, 9), plantilla: null, pdf: null },
			{ id: 4, expedienteId: 2, titulo: "Solicita medida de aseguramiento de prueba", fecha: dia(-200, 15), plantilla: "Medidas · Aseguramiento", pdf: dia(-200, 16) },
		],
		eventos: [
			{ id: 1, expedienteId: ej, tipo: "Audiencia", subtipo: "Testimonial", fecha: dia(9).slice(0, 10), hora: "09:30", lugar: "Tribunales Rafaela, Alvear 214", responsable: resp, estado: "pendiente", asistencia: "Confirmada", observaciones: "Llevar a los dos testigos.", agendado: true },
			{ id: 2, expedienteId: ej, tipo: "Pericia", subtipo: "Médica", fecha: dia(16).slice(0, 10), hora: "11:00", lugar: "Consultorio Dr. Ferrari, San Martín 455", responsable: resp, estado: "reprogramado", asistencia: "Sin confirmar", observaciones: "Llevar estudios por imágenes.", agendado: true },
			{ id: 3, expedienteId: ej, tipo: "Audiencia", subtipo: "Conciliación", fecha: dia(-35).slice(0, 10), hora: "10:00", lugar: "Tribunales Rafaela", responsable: resp, estado: "completado", asistencia: "Confirmada", observaciones: "Sin acuerdo.", agendado: true },
			{ id: 4, expedienteId: 1, tipo: "Reunión", subtipo: "Con el cliente", fecha: dia(2).slice(0, 10), hora: "18:30", lugar: "Videollamada", responsable: resp, estado: "pendiente", asistencia: "Sin confirmar", observaciones: "", agendado: false },
		],
		liquidaciones: [
			{ nombre: "Liquidacion_v2.pdf", peso: "184 KB", fecha: dia(-12, 16, 5) },
			{ nombre: "Liquidacion_v1.pdf", peso: "176 KB", fecha: dia(-70, 10, 42) },
		],
		partes: [
			{ id: 1, tipo: "Actor", nombre: caso.cliente, documento: "28.456.123", provincia: "Santa Fe", ciudad: "Rafaela", cp: "2300", direccion: "Mitre 1234", telefono: caso.telefono, expedienteId: null, catalogo: true },
			{ id: 2, tipo: "Demandado", nombre: demandado, documento: "30-71234567-8", provincia: "Santa Fe", ciudad: "Santa Fe", cp: "3000", direccion: "Bv. Gálvez 1500", telefono: "+54 342 455-1000", expedienteId: ej, catalogo: true },
			{ id: 3, tipo: "Tercero citado en garantía", nombre: "Seguros del Litoral S.A.", documento: "30-50001234-5", provincia: "Santa Fe", ciudad: "Rosario", cp: "2000", direccion: "Córdoba 1100, piso 4", telefono: "+54 341 420-2200", expedienteId: ej, catalogo: true },
			{ id: 4, tipo: "Testigo", nombre: "Ramiro Ledesma", documento: "31.987.654", provincia: "Santa Fe", ciudad: "Rafaela", cp: "2300", direccion: "Lavalle 560", telefono: "+54 9 3492 66-1020", expedienteId: ej, catalogo: false },
			{ id: 5, tipo: "Perito", nombre: "Dr. Gustavo Ferrari", documento: "20.111.222", provincia: "Santa Fe", ciudad: "Rafaela", cp: "2300", direccion: "San Martín 455", telefono: "+54 3492 42-3344", expedienteId: ej, catalogo: true },
		],
		asistencias: [
			{ tipo: "Reunión presencial", fecha: dia(-212, 17), confirmacion: "Confirmó por WhatsApp", realizada: true, abogado: resp, agendo: "Candela Ruiz", nota: "Trajo DNI, denuncia y fotos." },
		],
		hitos: [
			{ id: 1, tipo: "nota", titulo: "Nota agregada", detalle: "Contactar solo por WhatsApp después de las 18 h.", fecha: dia(-1, 17, 20), autor: resp },
			{ id: 2, tipo: "escrito", titulo: "Escrito creado: Solicita pronto despacho", detalle: "Sin PDF guardado", fecha: dia(-3, 9), autor: resp },
			{ id: 3, tipo: "cedula", titulo: "Cédula generada", detalle: "A Seguros del Litoral S.A.", fecha: dia(-5, 12), autor: "Lucía Méndez" },
			{ id: 4, tipo: "whatsapp", titulo: "WhatsApp al cliente", detalle: "Mensaje de estado del caso", fecha: dia(-8, 18, 40), autor: resp },
			{ id: 5, tipo: "plazo", titulo: "Plazo cumplido", detalle: "Contestar traslado de pericia", fecha: dia(-14, 11), autor: resp },
			{ id: 6, tipo: "evento", titulo: "Audiencia de conciliación", detalle: "Sin acuerdo. Se fija calendario de prueba.", fecha: dia(-35, 10), autor: resp },
			{ id: 7, tipo: "informe", titulo: "Informe trimestral enviado", detalle: "Por email y WhatsApp", fecha: dia(-40, 9), autor: "Lucía Méndez" },
			{ id: 8, tipo: "email", titulo: "Mail de cambio de etapa", detalle: "Etapa: Judicial", fecha: dia(-150, 9), autor: "Sistema" },
			{ id: 9, tipo: "expediente", titulo: "Expediente creado", detalle: expedientes[0].titulo, fecha: dia(-185, 10), autor: resp },
			{ id: 10, tipo: "documento", titulo: "Documento subido", detalle: "Denuncia policial.pdf", fecha: dia(-205, 16), autor: "Candela Ruiz" },
			{ id: 11, tipo: "crm", titulo: "Lead convertido en caso", detalle: "Desde el embudo de Ventas", fecha: dia(-210, 12), autor: "Candela Ruiz" },
			{ id: 12, tipo: "caso", titulo: "Caso creado", detalle: `#${1000 + caso.id * 3}`, fecha: dia(-210, 12, 5), autor: "Candela Ruiz" },
		],
		documentos: [
			{
				nombre: "Documentos del caso",
				archivos: [
					{ nombre: "DNI frente y dorso.jpg", peso: "1,1 MB", fecha: dia(-209) },
					{ nombre: "Denuncia policial.pdf", peso: "640 KB", fecha: dia(-205) },
					{ nombre: "Historia clínica.pdf", peso: "2,4 MB", fecha: dia(-120) },
					{ nombre: "Fotos del vehículo.jpg", peso: "3,8 MB", fecha: dia(-8) },
				],
			},
			...expedientes.map((e, i) => ({
				nombre: `${e.tipo === "Administrativo" ? "1_ADMINISTRATIVO" : `${i + 2}_JUDICIAL`} · ${e.titulo}`,
				archivos: [],
				sub: [
					{ nombre: "Inicio", archivos: [{ nombre: "Poder general.pdf", peso: "320 KB", fecha: dia(-190) }] },
					{ nombre: "Cédulas", archivos: i === 0 ? [{ nombre: "Cedula_demandado.pdf", peso: "96 KB", fecha: dia(-60) }] : [] },
					{ nombre: "Escritos", archivos: i === 0 ? [{ nombre: "Demanda.pdf", peso: "1,2 MB", fecha: dia(-180) }, { nombre: "Ofrece prueba.pdf", peso: "410 KB", fecha: dia(-40) }] : [] },
				],
			})),
		],
		formulariosSrt: admin
			? [
					{ nombre: "Formulario de inicio de trámite.pdf", fecha: dia(-100, 11), autor: resp },
					{ nombre: "Constitución de domicilio.pdf", fecha: dia(-100, 11, 10), autor: resp },
				]
			: [],
		plazos: [
			{ id: 1, expedienteId: ej, titulo: caso.venceQue, tipoPlazo: "Ofrecimiento de prueba (10 días)", notificacion: dia(caso.vence - 14).slice(0, 10), dias: 10, tipoDias: "Días hábiles", vence: dia(caso.vence).slice(0, 10), estado: caso.vence < 0 ? "vencido" : "pendiente", aviso: 2, excluidos: ["Sábados y domingos", "08/12 — Inmaculada Concepción"], prorroga: false },
			{ id: 2, expedienteId: ej, titulo: "Impugnar pericia médica", tipoPlazo: "Traslado de pericia (5 días)", notificacion: dia(6).slice(0, 10), dias: 5, tipoDias: "Días hábiles", vence: dia(13).slice(0, 10), estado: "pendiente", aviso: 1, excluidos: ["Sábados y domingos"], prorroga: true },
			{ id: 3, expedienteId: ej, titulo: "Contestar traslado de pericia", tipoPlazo: "Traslado (5 días)", notificacion: dia(-22).slice(0, 10), dias: 5, tipoDias: "Días hábiles", vence: dia(-14).slice(0, 10), estado: "cumplido", aviso: 1, excluidos: ["Sábados y domingos"], prorroga: false },
		],
		gastos: [
			{ id: 1, descripcion: "Tasa de justicia", categoria: "Tasa de justicia", monto: 185_000, fechaPago: dia(-178).slice(0, 10), pagaQuien: "Estudio", estado: "pagado", caja: "Caja Banco" },
			{ id: 2, descripcion: "Cédula a la aseguradora", categoria: "Cédula", monto: 12_500, fechaPago: dia(-5).slice(0, 10), pagaQuien: "Estudio", estado: "pendiente" },
			{ id: 3, descripcion: "Anticipo perito médico", categoria: "Peritos", monto: 90_000, fechaPago: dia(-20).slice(0, 10), pagaQuien: "Abogado externo", estado: "reintegro" },
			{ id: 4, descripcion: "Copias certificadas de historia clínica", categoria: "Copias certificadas", monto: 24_800, fechaPago: dia(-118).slice(0, 10), pagaQuien: "Estudio", estado: "pagado", caja: "Caja Efectivo" },
		],
		consultas: [
			{
				id: 1,
				asunto: "¿Cuándo es la pericia?",
				estado: "Abierta",
				mensajes: [
					{ id: 1, de: "cliente", texto: "Hola, ¿ya hay fecha para la pericia médica?", fecha: dia(-2, 10, 12) },
					{ id: 2, de: "estudio", texto: `Hola ${caso.cliente.split(" ")[0]}, sí: está fijada para dentro de dos semanas. Te mandamos los detalles en Eventos.`, fecha: dia(-2, 11, 3) },
					{ id: 3, de: "cliente", texto: "Perfecto, ¿tengo que llevar algo?", fecha: dia(-1, 9, 40) },
				],
			},
			{
				id: 2,
				asunto: "Envío de recibos de sueldo",
				estado: "Cerrada",
				mensajes: [
					{ id: 1, de: "cliente", texto: "Les adjunto los últimos recibos.", fecha: dia(-60, 15), archivo: "recibos_2025.pdf" },
					{ id: 2, de: "estudio", texto: "¡Recibidos, gracias!", fecha: dia(-60, 16) },
				],
			},
			{ id: 3, asunto: "Consulta por el cobro", estado: "Pendiente", mensajes: [{ id: 1, de: "cliente", texto: "¿Cuánto falta aproximadamente para cobrar?", fecha: dia(0, 8, 15) }] },
		],
		informes: [
			{ id: 2, fecha: dia(-40, 9), enviado: true, canal: "Email · WhatsApp" },
			{ id: 1, fecha: dia(-130, 9), enviado: true, canal: "Email" },
		],
		estadoActual:
			"Se realizó la audiencia de conciliación sin acuerdo y el juzgado abrió la causa a prueba. Ofrecimos testigos y pericia médica. Próximo paso: la pericia médica, ya fijada. Te avisamos apenas tengamos el dictamen.",
		pj: Object.fromEntries(
			judicial
				.filter((e) => e.cuij)
				.map((e, i) => [
					e.id,
					{
						organismo: e.juzgado ?? "Juzgado",
						sincronizado: dia(0, 7, 30),
						novedades:
							i === 0
								? [
										{ id: 1, fecha: dia(-1), novedad: "Se notifica providencia: ábrase la causa a prueba por el término de ley.", tipo: "notificacion" as const, reciente: true },
										{ id: 2, fecha: dia(-6), novedad: "Agréguese. Téngase presente el ofrecimiento de prueba.", tipo: "resolucion" as const, reciente: false },
										{ id: 3, fecha: dia(-6), novedad: "Cargo: escrito presentado — Ofrece prueba.", tipo: "cargo" as const, reciente: false },
										{ id: 4, fecha: dia(-27), novedad: "Desígnase perito médico sorteado. Hágase saber.", tipo: "resolucion" as const, reciente: false },
										{ id: 5, fecha: dia(-41), novedad: "Pase a despacho.", tipo: "otro" as const, reciente: false },
									]
								: [],
					},
				]),
		),
		analisis: [
			{
				id: 2,
				archivo: "Expediente_completo_nov.pdf",
				fecha: dia(-4, 15, 20),
				estado: "DONE",
				probabilidad: 72,
				estadoProcesal: "Causa abierta a prueba. Prueba testimonial y pericial médica ofrecidas y proveídas; pericia fijada. No hay rebeldías ni incidentes pendientes.",
				pruebas: ["Testimonial: 2 testigos presenciales ofrecidos", "Pericial médica: perito designado", "Documental: denuncia policial e historia clínica", "Informativa: a la aseguradora (pendiente de respuesta)"],
				proximoEscrito: "Solicitar se libre oficio reiteratorio a la aseguradora por la informativa pendiente.",
				riesgos: ["La contraria cuestiona la mecánica del accidente", "Falta la respuesta de la informativa"],
			},
			{ id: 1, archivo: "Expediente_agosto.pdf", fecha: dia(-110, 10), estado: "FAILED" },
		],
	};
}
