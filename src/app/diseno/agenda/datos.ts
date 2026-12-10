import type { Tone } from "@/components/nuevo/ui";

export type TipoEvento = "audiencia" | "comision" | "video" | "reunion" | "vencimiento";

export const TIPOS: Record<TipoEvento, { label: string; tone: Tone; pill: string; block: string }> = {
	audiencia: {
		label: "Audiencias",
		tone: "teal",
		pill: "bg-[#E6F5F7] text-[#065F69] hover:bg-[#D3EEF1]",
		block: "border-l-[#09A4B5] bg-[#E6F5F7] text-[#065F69]",
	},
	comision: {
		label: "Comisiones médicas",
		tone: "amber",
		pill: "bg-amber-100 text-amber-900 hover:bg-amber-200",
		block: "border-l-amber-500 bg-amber-50 text-amber-900",
	},
	video: {
		label: "Videollamadas",
		tone: "violet",
		pill: "bg-violet-100 text-violet-800 hover:bg-violet-200",
		block: "border-l-violet-500 bg-violet-50 text-violet-800",
	},
	reunion: {
		label: "Reuniones internas",
		tone: "blue",
		pill: "bg-blue-100 text-blue-800 hover:bg-blue-200",
		block: "border-l-blue-500 bg-blue-50 text-blue-800",
	},
	vencimiento: {
		label: "Vencimientos",
		tone: "rose",
		pill: "bg-rose-100 text-rose-800 hover:bg-rose-200",
		block: "border-l-rose-500 bg-rose-50 text-rose-800",
	},
};

export interface Evento {
	id: number;
	titulo: string;
	tipo: TipoEvento;
	inicio: Date;
	/** Duración en minutos. */
	duracion: number;
	caso?: { id: number; titulo: string };
	lugar: string;
	participantes: string[];
	nota?: string;
}

const CASOS = {
	101: { id: 101, titulo: "Gómez c/ Aseguradora" },
	102: { id: 102, titulo: "Suárez c/ ART" },
	103: { id: 103, titulo: "Molina c/ Empleador" },
	104: { id: 104, titulo: "Ferreyra c/ Aseguradora" },
} as const;

type Fila = [
	dia: number | { rel: number },
	hora: number,
	min: number,
	dur: number,
	tipo: TipoEvento,
	titulo: string,
	caso: keyof typeof CASOS | null,
	lugar: string,
	participantes: string[],
	nota?: string,
];

// Algunos eventos van relativos a hoy (así "Próximos" siempre tiene algo) y otros a un día fijo del mes.
const FILAS: Fila[] = [
	[{ rel: 0 }, 9, 30, 60, "audiencia", "Audiencia de conciliación", 101, "Tribunales Rafaela · Sala 3", ["Dra. Valeria Ríos", "Mariela Gómez"], "Llevar poder y documental original."],
	[{ rel: 0 }, 11, 0, 45, "video", "Videollamada con cliente nuevo", null, "Google Meet", ["Jonatan Vilella", "Camila Ortiz"]],
	[{ rel: 0 }, 14, 30, 60, "comision", "Comisión médica — examen", 102, "CM 21 · Santa Fe", ["Dr. Martín Paz", "Diego Suárez"]],
	[{ rel: 0 }, 17, 0, 60, "reunion", "Reunión de equipo Legales", null, "Sala de reuniones", ["Dra. Valeria Ríos", "Dr. Martín Paz", "Lucía Benítez", "Jonatan Vilella"]],
	[{ rel: 0 }, 18, 0, 30, "vencimiento", "Vence ofrecimiento de prueba", 101, "Mesa de entradas virtual", ["Dra. Valeria Ríos"]],
	[{ rel: 1 }, 10, 0, 30, "vencimiento", "Vence contestar traslado", 103, "Mesa de entradas virtual", ["Dra. Valeria Ríos"]],
	[{ rel: 1 }, 12, 0, 60, "video", "Videollamada con perito médico", 102, "Zoom", ["Dr. Martín Paz", "Dr. Hernán Quiroga"]],
	[{ rel: 2 }, 9, 0, 90, "audiencia", "Audiencia testimonial", 104, "Tribunales Rafaela · Sala 1", ["Dra. Valeria Ríos", "Luis Ferreyra"]],
	[{ rel: 2 }, 15, 30, 60, "reunion", "Revisión de cartera mensual", null, "Oficina central", ["Lucía Benítez", "Jonatan Vilella"]],
	[{ rel: 3 }, 8, 30, 30, "vencimiento", "Vence alegato", 104, "Mesa de entradas virtual", ["Dra. Valeria Ríos"]],
	[{ rel: 3 }, 11, 30, 60, "comision", "Comisión médica — homologación", 102, "CM 21 · Santa Fe", ["Dr. Martín Paz", "Diego Suárez"]],
	[{ rel: 4 }, 16, 0, 45, "video", "Seguimiento con Ana Molina", 103, "Google Meet", ["Lucía Benítez", "Ana Molina"]],
	[{ rel: 5 }, 10, 0, 120, "audiencia", "Audiencia preliminar", 103, "Juzgado Laboral N° 2", ["Dra. Valeria Ríos", "Ana Molina"]],
	[{ rel: 6 }, 9, 0, 30, "vencimiento", "Vence presentar pericia", 102, "Mesa de entradas virtual", ["Dr. Martín Paz"]],
	[{ rel: 7 }, 12, 30, 60, "reunion", "Almuerzo de equipo", null, "Bar de la esquina", ["Dra. Valeria Ríos", "Dr. Martín Paz", "Lucía Benítez", "Camila Ortiz", "Jonatan Vilella"]],
	[{ rel: -1 }, 10, 0, 60, "audiencia", "Audiencia de vista de causa", 104, "Tribunales Rafaela · Sala 2", ["Dra. Valeria Ríos"]],
	[{ rel: -2 }, 15, 0, 45, "video", "Videollamada con aseguradora", 101, "Microsoft Teams", ["Dra. Valeria Ríos", "Camila Ortiz"]],
	[{ rel: -3 }, 9, 30, 60, "comision", "Comisión médica — divergencia", 102, "CM 21 · Santa Fe", ["Dr. Martín Paz"]],
	[3, 11, 0, 60, "reunion", "Capacitación SISFE", null, "Sala de reuniones", ["Lucía Benítez", "Camila Ortiz", "Jonatan Vilella"]],
	[5, 17, 0, 30, "vencimiento", "Vence pago de tasa de justicia", 103, "Banco · online", ["Camila Ortiz"]],
	[8, 10, 30, 60, "video", "Entrevista con testigo", 104, "Google Meet", ["Dra. Valeria Ríos", "Luis Ferreyra"]],
	[12, 9, 0, 90, "audiencia", "Audiencia confesional", 101, "Tribunales Rafaela · Sala 3", ["Dra. Valeria Ríos", "Mariela Gómez"]],
	[16, 14, 0, 60, "comision", "Comisión médica — recalificación", 102, "CM 21 · Santa Fe", ["Dr. Martín Paz", "Diego Suárez"]],
	[20, 16, 30, 60, "reunion", "Planificación del mes que viene", null, "Oficina central", ["Lucía Benítez", "Jonatan Vilella", "Dra. Valeria Ríos"]],
	[24, 11, 0, 45, "video", "Cierre de acuerdo con empleador", 103, "Zoom", ["Lucía Benítez", "Ana Molina"]],
	[27, 13, 0, 30, "vencimiento", "Vence plazo para apelar", 104, "Mesa de entradas virtual", ["Dra. Valeria Ríos"]],
];

export function eventosDemo(): Evento[] {
	const hoy = new Date();
	return FILAS.map(([dia, h, m, dur, tipo, titulo, caso, lugar, participantes, nota], i) => {
		const d = typeof dia === "number" ? new Date(hoy.getFullYear(), hoy.getMonth(), dia) : new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + dia.rel);
		d.setHours(h, m, 0, 0);
		return { id: i + 1, titulo, tipo, inicio: d, duracion: dur, caso: caso ? CASOS[caso] : undefined, lugar, participantes, nota };
	}).sort((a, b) => a.inicio.getTime() - b.inicio.getTime());
}
