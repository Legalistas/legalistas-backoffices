// Presupuestos del Gestor de Gastos e Ingresos (backend: modules/presupuestos).

export interface CategoriaPresupuesto {
	id: number;
	nombre: string;
}

export interface ItemPresupuesto {
	id: number;
	categoriaId: number;
	descripcion: string;
	monto: number;
	orden: number;
	categoria: CategoriaPresupuesto;
}

export interface Presupuesto {
	id: number;
	titulo: string;
	/** "2026-12" o null */
	periodo: string | null;
	moneda: "ARS" | "USD";
	notas: string | null;
	createdAt: string;
	updatedAt: string;
	items: ItemPresupuesto[];
	total: number;
}

export const dinero = (n: number, moneda: string = "ARS") =>
	new Intl.NumberFormat("es-AR", { style: "currency", currency: moneda, minimumFractionDigits: 2 }).format(n);

/** "1.500.000,50" o "1500000.5" → 1500000.5 (NaN si no es un número). */
export const parsearMonto = (texto: string) => {
	const limpio = texto.replace(/[^\d.,-]/g, "");
	if (!limpio) return Number.NaN;
	// Con coma, la coma es el decimal y los puntos son miles; sin coma,
	// "1.500.000" son miles y "1500.5" lleva decimales.
	const normal = limpio.includes(",")
		? limpio.replace(/\./g, "").replace(",", ".")
		: /^-?\d{1,3}(\.\d{3})+$/.test(limpio)
			? limpio.replace(/\./g, "")
			: limpio;
	return Number(normal);
};

/** "2026-12" → "Diciembre de 2026" */
export const periodoEnLetras = (periodo: string | null) => {
	if (!periodo) return "";
	const [anio, mes] = periodo.split("-").map(Number);
	if (!anio || !mes) return periodo;
	const t = new Date(anio, mes - 1, 1).toLocaleDateString("es-AR", { month: "long", year: "numeric" });
	return t.charAt(0).toUpperCase() + t.slice(1);
};
