// Datos de ejemplo para /diseno/equipo: personas inventadas, solo para ver el diseño.

export type Area = "Legales" | "Ventas" | "Marketing" | "Contable" | "Sistemas";

export interface Persona {
	id: number;
	nombre: string;
	rol: string;
	area: Area;
	online: boolean;
	aCargo: number; // casos o leads
	carga: number; // % de carga de trabajo
	cierresMes?: number; // solo representantes
	email: string;
	interno: string;
	ingreso: string; // yyyy-mm-dd
	cumple: string; // mm-dd
	kpis: { label: string; valor: string }[];
	ausencias: { motivo: string; desde: string; hasta: string }[];
}

const hoy = new Date();
const mes = String(hoy.getMonth() + 1).padStart(2, "0");
const enDias = (n: number) => {
	const d = new Date(hoy);
	d.setDate(d.getDate() + n);
	return d.toISOString().slice(0, 10);
};
const anioIngreso = (y: number, m = mes, d = "15") => `${hoy.getFullYear() - y}-${m}-${d}`;

const kLegal = (casos: number, aud: number, sent: number) => [
	{ label: "Casos activos", valor: String(casos) },
	{ label: "Audiencias del mes", valor: String(aud) },
	{ label: "Sentencias favorables", valor: `${sent}%` },
];
const kVentas = (leads: number, cierres: number, conv: number) => [
	{ label: "Leads asignados", valor: String(leads) },
	{ label: "Cierres del mes", valor: String(cierres) },
	{ label: "Conversión", valor: `${conv}%` },
];

export const EQUIPO: Persona[] = [
	{ id: 1, nombre: "Dra. Laura Ríos", rol: "Abogada socia", area: "Legales", online: true, aCargo: 38, carga: 88, email: "lrios@estudio.com", interno: "101", ingreso: anioIngreso(9, "03"), cumple: `${mes}-18`, kpis: kLegal(38, 14, 82), ausencias: [{ motivo: "Vacaciones", desde: enDias(22), hasta: enDias(36) }] },
	{ id: 2, nombre: "Dr. Tomás Paz", rol: "Abogado laboralista", area: "Legales", online: true, aCargo: 31, carga: 72, email: "tpaz@estudio.com", interno: "102", ingreso: anioIngreso(6, "05"), cumple: "04-02", kpis: kLegal(31, 11, 77), ausencias: [] },
	{ id: 3, nombre: "Dra. Julieta Benítez", rol: "Abogada de daños", area: "Legales", online: false, aCargo: 27, carga: 64, email: "jbenitez@estudio.com", interno: "103", ingreso: anioIngreso(4), cumple: "08-21", kpis: kLegal(27, 9, 79), ausencias: [{ motivo: "Curso de posgrado", desde: enDias(3), hasta: enDias(4) }] },
	{ id: 4, nombre: "Dr. Matías Acosta", rol: "Abogado procurador", area: "Legales", online: true, aCargo: 42, carga: 95, email: "macosta@estudio.com", interno: "104", ingreso: anioIngreso(3, "11"), cumple: "01-30", kpis: kLegal(42, 17, 74), ausencias: [] },
	{ id: 5, nombre: "Lucía Herrera", rol: "Paralegal", area: "Legales", online: true, aCargo: 55, carga: 58, email: "lherrera@estudio.com", interno: "105", ingreso: anioIngreso(2, "02"), cumple: "06-10", kpis: kLegal(55, 0, 0).slice(0, 1).concat([{ label: "Escritos del mes", valor: "64" }]), ausencias: [] },
	{ id: 6, nombre: "Candela Ruiz", rol: "Líder de ventas", area: "Ventas", online: true, aCargo: 46, carga: 81, cierresMes: 19, email: "cruiz@estudio.com", interno: "201", ingreso: anioIngreso(5, "07"), cumple: "09-14", kpis: kVentas(46, 19, 41), ausencias: [] },
	{ id: 7, nombre: "Micaela Torres", rol: "Representante", area: "Ventas", online: true, aCargo: 39, carga: 70, cierresMes: 16, email: "mtorres@estudio.com", interno: "202", ingreso: anioIngreso(1), cumple: `${mes}-27`, kpis: kVentas(39, 16, 38), ausencias: [{ motivo: "Trámite personal", desde: enDias(1), hasta: enDias(1) }] },
	{ id: 8, nombre: "Agustina Leiva", rol: "Representante", area: "Ventas", online: false, aCargo: 33, carga: 52, cierresMes: 12, email: "aleiva@estudio.com", interno: "203", ingreso: anioIngreso(2, "10"), cumple: "03-08", kpis: kVentas(33, 12, 36), ausencias: [] },
	{ id: 9, nombre: "Franco Sosa", rol: "Representante", area: "Ventas", online: true, aCargo: 28, carga: 47, cierresMes: 10, email: "fsosa@estudio.com", interno: "204", ingreso: anioIngreso(1, "06"), cumple: "12-02", kpis: kVentas(28, 10, 33), ausencias: [] },
	{ id: 10, nombre: "Belén Castro", rol: "Representante", area: "Ventas", online: false, aCargo: 24, carga: 38, cierresMes: 7, email: "bcastro@estudio.com", interno: "205", ingreso: anioIngreso(0, "04"), cumple: "07-19", kpis: kVentas(24, 7, 29), ausencias: [{ motivo: "Vacaciones", desde: enDias(10), hasta: enDias(17) }] },
	{ id: 11, nombre: "Milagros Duarte", rol: "Coordinadora de marketing", area: "Marketing", online: true, aCargo: 12, carga: 76, email: "mduarte@estudio.com", interno: "301", ingreso: anioIngreso(3, "08"), cumple: "05-25", kpis: [{ label: "Campañas activas", valor: "6" }, { label: "Leads generados", valor: "412" }, { label: "Costo por lead", valor: "$1.850" }], ausencias: [] },
	{ id: 12, nombre: "Brenda Ojeda", rol: "Diseñadora", area: "Marketing", online: true, aCargo: 9, carga: 61, email: "bojeda@estudio.com", interno: "302", ingreso: anioIngreso(1), cumple: "11-11", kpis: [{ label: "Piezas del mes", valor: "48" }, { label: "Reels publicados", valor: "14" }], ausencias: [] },
	{ id: 13, nombre: "Santiago Vera", rol: "Contador", area: "Contable", online: false, aCargo: 7, carga: 69, email: "svera@estudio.com", interno: "401", ingreso: anioIngreso(4, "01"), cumple: `${mes}-05`, kpis: [{ label: "Liquidaciones", valor: "23" }, { label: "Facturas emitidas", valor: "118" }], ausencias: [{ motivo: "Licencia", desde: enDias(5), hasta: enDias(7) }] },
	{ id: 14, nombre: "Noelia Godoy", rol: "Administrativa", area: "Contable", online: true, aCargo: 11, carga: 44, email: "ngodoy@estudio.com", interno: "402", ingreso: anioIngreso(2, "09"), cumple: "02-14", kpis: [{ label: "Cobranzas gestionadas", valor: "57" }, { label: "Pagos registrados", valor: "92" }], ausencias: [] },
	{ id: 15, nombre: "Jonatan Vidal", rol: "Desarrollador", area: "Sistemas", online: true, aCargo: 14, carga: 91, email: "jvidal@estudio.com", interno: "501", ingreso: anioIngreso(2, "06"), cumple: "10-03", kpis: [{ label: "Tareas cerradas", valor: "37" }, { label: "Despliegues", valor: "12" }], ausencias: [] },
	{ id: 16, nombre: "Ezequiel Rossi", rol: "Soporte técnico", area: "Sistemas", online: false, aCargo: 6, carga: 33, email: "erossi@estudio.com", interno: "502", ingreso: anioIngreso(0, "03"), cumple: "06-30", kpis: [{ label: "Tickets resueltos", valor: "64" }, { label: "Tiempo de respuesta", valor: "18 min" }], ausencias: [] },
];
