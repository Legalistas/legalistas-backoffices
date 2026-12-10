// Datos de ejemplo de Finanzas → Aportes (demo sin backend).

export type Destino = "FORENSE" | "ABOGADOS";
export type EstadoAporte = "PAGADO" | "PENDIENTE" | "ASEGURADORA";

export interface TarjetaAporte {
	id: string;
	etiqueta: string;
	destino: Destino;
	monto: number;
	estado: EstadoAporte;
}

export interface CasoAporte {
	id: string;
	/** Cierre de origen, o null si se cargó a mano. */
	cierreId: number | null;
	manual: boolean;
	fecha: string;
	causa: string;
	responsable: string | null;
	tipo: string;
	capital: number | null;
	tarjetas: TarjetaAporte[];
}

export interface Titular {
	id: number;
	nombre: string;
	casos: CasoAporte[];
}

export const CAJA: Record<Destino, string> = { FORENSE: "Caja Forense", ABOGADOS: "Caja de Abogados" };

const caso = (
	id: string,
	fecha: string,
	causa: string,
	tipo: string,
	capital: number | null,
	tarjetas: [string, Destino, number, EstadoAporte][],
	extra: Partial<CasoAporte> = {},
): CasoAporte => ({
	id,
	cierreId: extra.manual ? null : 4000 + Number(id.replace(/\D/g, "")),
	manual: false,
	fecha,
	causa,
	responsable: null,
	tipo,
	capital,
	tarjetas: tarjetas.map(([etiqueta, destino, monto, estado], i) => ({ id: `${id}-${i}`, etiqueta, destino, monto, estado })),
	...extra,
});

export const TITULARES: Titular[] = [
	{
		id: 1,
		nombre: "Agustín Andereggen",
		casos: [
			caso("a1", "2026-01-14", "Gómez, Lucía c/ La Segunda ART", "Judicial", 18_400_000, [["13 % capital", "FORENSE", 2_392_000, "PAGADO"], ["7 % Caja", "ABOGADOS", 1_288_000, "PAGADO"]]),
			caso("a2", "2026-02-03", "Pereyra, Martín c/ Sancor Seguros", "Extrajudicial", 9_800_000, [["13 % capital", "FORENSE", 1_274_000, "ASEGURADORA"], ["7 % Caja", "ABOGADOS", 686_000, "PAGADO"]]),
			caso("a3", "2026-03-21", "Rossi, Carla c/ Provincia ART", "SRT", 6_250_000, [["7 % Caja", "ABOGADOS", 437_500, "PAGADO"]]),
			caso("a4", "2026-05-09", "Bianchi, Hugo c/ Federación Patronal", "Judicial", 22_100_000, [["13 % capital", "FORENSE", 2_873_000, "PAGADO"], ["7 % Caja", "ABOGADOS", 1_547_000, "PENDIENTE"]]),
			caso("a5", "2026-06-30", "Aporte anual matrícula", "Carga manual", null, [["Aporte", "ABOGADOS", 380_000, "PAGADO"]], { manual: true }),
			caso("a6", "2026-08-12", "Fernández, Ana c/ Experta ART", "SRT", 7_900_000, [["7 % Caja", "ABOGADOS", 553_000, "PENDIENTE"]]),
			caso("a7", "2026-10-02", "Luna, Diego c/ Mapfre", "Extrajudicial", 12_300_000, [["13 % capital", "FORENSE", 1_599_000, "PENDIENTE"], ["7 % Caja", "ABOGADOS", 861_000, "PENDIENTE"]]),
			caso("a8", "2026-11-18", "Sosa, Mariela c/ Galeno ART", "Judicial", 15_600_000, [["13 % capital", "FORENSE", 2_028_000, "PAGADO"], ["7 % Caja", "ABOGADOS", 1_092_000, "PAGADO"]]),
		],
	},
	{
		id: 2,
		nombre: "Julieta Bustos",
		casos: [
			caso("j1", "2026-02-19", "Molina, Ricardo c/ Prevención ART", "SRT", 5_400_000, [["7 % Caja", "ABOGADOS", 378_000, "PAGADO"]], { responsable: "Dr. Pablo Ferreyra" }),
			caso("j2", "2026-04-07", "Acosta, Brenda c/ La Caja", "Extrajudicial", 8_750_000, [["13 % capital", "FORENSE", 1_137_500, "PAGADO"], ["7 % Caja", "ABOGADOS", 612_500, "PAGADO"]], { responsable: "Dra. Sofía Ledesma" }),
			caso("j3", "2026-07-15", "Herrera, Tomás c/ Swiss Medical ART", "Judicial", 11_200_000, [["13 % capital", "FORENSE", 1_456_000, "ASEGURADORA"], ["7 % Caja", "ABOGADOS", 784_000, "PENDIENTE"]], { responsable: "Dr. Pablo Ferreyra" }),
			caso("j4", "2026-09-01", "Aporte Caja Forense (bono)", "Carga manual", null, [["Bono ley 6767", "FORENSE", 145_000, "PENDIENTE"]], { manual: true }),
			caso("j5", "2026-11-26", "Castro, Nadia c/ Omint ART", "SRT", 4_900_000, [["7 % Caja", "ABOGADOS", 343_000, "PENDIENTE"]], { responsable: "Dra. Sofía Ledesma" }),
		],
	},
];

export const PERSONAS = TITULARES.map((t) => ({ id: t.id, nombre: t.nombre }));

export interface Totales {
	casos: number;
	forense: number;
	abogados: number;
	total: number;
	pendiente: number;
}

export function totalesDe(casos: CasoAporte[]): Totales {
	const t: Totales = { casos: casos.length, forense: 0, abogados: 0, total: 0, pendiente: 0 };
	for (const c of casos)
		for (const k of c.tarjetas) {
			if (k.destino === "FORENSE") t.forense += k.monto;
			else t.abogados += k.monto;
			t.total += k.monto;
			if (k.estado === "PENDIENTE") t.pendiente += k.monto;
		}
	return t;
}

export const plata = (n: number) => n.toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
export const plataCorta = (n: number) =>
	n >= 1_000_000 ? `$ ${(n / 1_000_000).toLocaleString("es-AR", { maximumFractionDigits: 1 })} M` : plata(n);
export const fechaAR = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("es-AR");
