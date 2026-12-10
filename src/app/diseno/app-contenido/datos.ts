/** Datos de ejemplo de "Contenido de la app" (copia de la config de EditorContenido, sin backend). */

export type ClaveContenido = "app_recursos" | "app_urgencias" | "app_faq";
export type Item = Record<string, unknown>;

export interface Campo {
	nombre: string;
	etiqueta: string;
	tipo: "texto" | "parrafo" | "lineas" | "opciones" | "pdf";
	opciones?: { valor: string; texto: string }[];
	ayuda?: string;
}

const id = (prefijo: string) => `${prefijo}-${Date.now().toString(36)}`;

const SECCION_RECURSO = [
	{ valor: "transito", texto: "Tránsito" },
	{ valor: "art", texto: "ART (Trabajo)" },
	{ valor: "legal", texto: "Área legal" },
];

export const SECCIONES: Record<
	ClaveContenido,
	{ label: string; singular: string; campos: Campo[]; nuevo: () => Item; titulo: (i: Item) => string; vacio: string }
> = {
	app_recursos: {
		label: "Recursos",
		singular: "recurso",
		vacio: "Guías, modelos y folletos que el cliente puede descargar desde la app.",
		nuevo: () => ({ id: id("recurso"), seccion: "art", tipo: "guia", titulo: "", descripcion: "" }),
		titulo: (i) => String(i.titulo || "Recurso sin título"),
		campos: [
			{ nombre: "titulo", etiqueta: "Título", tipo: "texto" },
			{ nombre: "descripcion", etiqueta: "Descripción", tipo: "parrafo" },
			{ nombre: "seccion", etiqueta: "Sección", tipo: "opciones", opciones: SECCION_RECURSO },
			{
				nombre: "tipo",
				etiqueta: "Tipo",
				tipo: "opciones",
				opciones: [
					{ valor: "guia", texto: "Guía" },
					{ valor: "modelo", texto: "Modelo" },
					{ valor: "folleto", texto: "Folleto" },
				],
			},
			{ nombre: "archivo", etiqueta: "PDF", tipo: "pdf" },
		],
	},
	app_urgencias: {
		label: "Urgencias",
		singular: "guía",
		vacio: "Qué hacer paso a paso apenas pasa un accidente.",
		nuevo: () => ({ seccion: "transito", titulo: "", pasos: [] }),
		titulo: (i) => String(i.titulo || "Guía sin título"),
		campos: [
			{
				nombre: "seccion",
				etiqueta: "Tipo de accidente",
				tipo: "opciones",
				opciones: [
					{ valor: "transito", texto: "Tránsito" },
					{ valor: "trabajo", texto: "Trabajo" },
				],
			},
			{ nombre: "titulo", etiqueta: "Título", tipo: "texto" },
			{ nombre: "pasos", etiqueta: "Pasos", tipo: "lineas", ayuda: "Un paso por renglón. La app los numera." },
			{ nombre: "archivo", etiqueta: "Guía de una página (PDF)", tipo: "pdf" },
		],
	},
	app_faq: {
		label: "Preguntas frecuentes",
		singular: "pregunta",
		vacio: "Las dudas de siempre, respondidas antes de que escriban.",
		nuevo: () => ({ id: id("pregunta"), seccion: "art", pregunta: "", respuesta: "" }),
		titulo: (i) => String(i.pregunta || "Pregunta sin texto"),
		campos: [
			{
				nombre: "seccion",
				etiqueta: "Sección",
				tipo: "opciones",
				opciones: [
					{ valor: "transito", texto: "Tránsito" },
					{ valor: "art", texto: "ART (Trabajo)" },
				],
			},
			{ nombre: "pregunta", etiqueta: "Pregunta", tipo: "texto" },
			{
				nombre: "respuesta",
				etiqueta: "Respuesta",
				tipo: "parrafo",
				ayuda: 'Separá los párrafos con un renglón vacío. Para una lista, empezá cada renglón con "- ".',
			},
			{
				nombre: "accion",
				etiqueta: "Botón al final (opcional)",
				tipo: "opciones",
				opciones: [
					{ valor: "ninguna", texto: "Sin botón" },
					{ valor: "nuevo_accidente", texto: "Nuevo accidente (cargar la consulta)" },
					{ valor: "calculadora", texto: "Calcular la indemnización" },
					{ valor: "urgencias", texto: "Urgencias" },
					{ valor: "whatsapp", texto: "Escribir por WhatsApp" },
				],
			},
		],
	},
};

export const TEXTO_OPCION = (campo: Campo | undefined, valor: unknown) => campo?.opciones?.find((o) => o.valor === valor)?.texto ?? String(valor ?? "");

export const INICIAL: Record<ClaveContenido, { items: Item[]; actualizado: string | null }> = {
	app_recursos: {
		actualizado: "2026-12-04T17:42",
		items: [
			{ id: "recurso-1", seccion: "art", tipo: "guia", titulo: "Qué cubre la ART", descripcion: "Prestaciones médicas, salarios caídos e indemnización: todo lo que te corresponde si te accidentaste trabajando.", archivo: "https://legalistas.ar/recursos/que-cubre-la-art.pdf" },
			{ id: "recurso-2", seccion: "transito", tipo: "modelo", titulo: "Modelo de denuncia al seguro", descripcion: "Completalo con los datos del choque y mandalo a tu aseguradora dentro de los 3 días.", archivo: "https://legalistas.ar/recursos/denuncia-seguro.pdf" },
			{ id: "recurso-3", seccion: "transito", tipo: "folleto", titulo: "Choqué: primeros pasos", descripcion: "Un resumen en una hoja para tener en la guantera." },
			{ id: "recurso-4", seccion: "legal", tipo: "guia", titulo: "Cómo sigue tu caso", descripcion: "Las etapas de un juicio de daños explicadas sin vueltas: mediación, demanda, pericias y sentencia.", archivo: "https://legalistas.ar/recursos/etapas-del-caso.pdf" },
		],
	},
	app_urgencias: {
		actualizado: "2026-11-28T10:15",
		items: [
			{
				seccion: "transito",
				titulo: "Tuve un choque",
				pasos: ["Si hay heridos, llamá al 107 (SAME) o al 911.", "No muevas los vehículos hasta sacar fotos de todo.", "Pedile al otro conductor nombre, DNI, patente y seguro.", "Buscá testigos y anotá sus teléfonos.", "Hacé la denuncia al seguro dentro de las 72 horas.", "Escribinos: te decimos cómo seguir sin costo."],
				archivo: "https://legalistas.ar/urgencias/choque.pdf",
			},
			{
				seccion: "trabajo",
				titulo: "Me accidenté trabajando",
				pasos: ["Avisale a tu empleador en el momento.", "Pedí que hagan la denuncia a la ART.", "Atendete solo en prestadores de la ART y guardá todos los papeles.", "Si te dan el alta y seguís con dolor, no firmes nada y consultanos."],
			},
		],
	},
	app_faq: {
		actualizado: "2026-12-07T09:03",
		items: [
			{ id: "pregunta-1", seccion: "art", pregunta: "¿Cuánto cuesta la consulta?", respuesta: "Nada. La primera consulta es sin cargo y solo cobramos si ganamos el caso.", accion: "whatsapp" },
			{ id: "pregunta-2", seccion: "art", pregunta: "¿Cuánto puedo cobrar por un accidente de trabajo?", respuesta: "Depende de tu salario, tu edad y el porcentaje de incapacidad.\n\nCon la calculadora te damos un número aproximado en un minuto.", accion: "calculadora" },
			{ id: "pregunta-3", seccion: "transito", pregunta: "Choqué y no tengo seguro, ¿puedo reclamar?", respuesta: "Sí. Si el otro tuvo la culpa, reclamás a su seguro. Lo que necesitamos:\n- Fotos del choque\n- Datos del otro conductor\n- Certificados médicos", accion: "nuevo_accidente" },
			{ id: "pregunta-4", seccion: "transito", pregunta: "¿Cuánto tarda un juicio?", respuesta: "Entre 2 y 4 años en promedio. Muchos casos se cierran antes con un acuerdo." },
			{ id: "pregunta-5", seccion: "art", pregunta: "Me dieron el alta pero me sigue doliendo", respuesta: "No firmes la conformidad. Podés pedir una comisión médica y te acompañamos.", accion: "urgencias" },
		],
	},
};
