// Estado y lógica de filtros de la lista (mismos filtros que el gestor real).
import { type CasoLista, CONTRAPARTES, ETAPA_ARCHIVADO, etapaDe, type Resultado, resultadoDe, servicioDe } from "./datos-lista";

export type Pestana = "activos" | "archivados";

export interface Filtros {
	q: string;
	responsables: string[]; // "__sin__" = sin asignar
	internos: string[];
	servicio: number | null;
	etapas: number[];
	/** 0 todos, 1 administrativo, 2 judicial. */
	tipoExpediente: 0 | 1 | 2;
	desde: string;
	hasta: string;
	sinEventos: boolean;
	demandado: string;
	contraparte: string | null;
	resultados: Resultado[];
}

export const SIN_ASIGNAR = "__sin__";

export const FILTROS_VACIOS: Filtros = {
	q: "",
	responsables: [],
	internos: [],
	servicio: null,
	etapas: [],
	tipoExpediente: 0,
	desde: "",
	hasta: "",
	sinEventos: false,
	demandado: "",
	contraparte: null,
	resultados: [],
};

export const norm = (s: string) =>
	s
		.toLowerCase()
		.normalize("NFD")
		.replace(/[̀-ͯ]/g, "");

export function aplicarFiltros(casos: CasoLista[], f: Filtros, pestana: Pestana) {
	const t = norm(f.q.trim());
	const dem = norm(f.demandado.trim());
	return casos.filter((c) => {
		if (pestana === "archivados" ? c.etapa !== ETAPA_ARCHIVADO : c.etapa === ETAPA_ARCHIVADO) return false;
		if (t && !norm(`${c.numero} ${c.clienteId} ${c.cliente} ${c.titulo} ${c.expedientes.map((e) => e.cuij).join(" ")} ${c.email} ${c.telefono}`).includes(t)) return false;
		if (f.responsables.length && !f.responsables.includes(c.responsable ?? SIN_ASIGNAR)) return false;
		if (f.internos.length && !f.internos.includes(c.interno ?? SIN_ASIGNAR)) return false;
		if (f.servicio !== null && c.servicio !== f.servicio) return false;
		// Como el original: en Archivados no se filtra por etapa.
		if (pestana === "activos" && f.etapas.length && !f.etapas.includes(c.etapa)) return false;
		if (f.tipoExpediente && !c.expedientes.some((e) => e.tipo === f.tipoExpediente)) return false;
		if (f.desde && c.creado < f.desde) return false;
		if (f.hasta && c.creado > f.hasta) return false;
		if (f.sinEventos && c.eventos > 0) return false;
		if (dem && !norm(c.demandado).includes(dem)) return false;
		if (f.contraparte && c.contraparte !== f.contraparte) return false;
		if (f.resultados.length && !f.resultados.includes(c.resultado)) return false;
		return true;
	});
}

export interface ChipFiltro {
	key: string;
	label: string;
	quitar: (f: Filtros) => Filtros;
}

const nombreAbog = (n: string) => (n === SIN_ASIGNAR ? "Sin asignar" : n);

/** Un chip por cada valor activo, cada uno se puede quitar solo. */
export function chipsActivos(f: Filtros): ChipFiltro[] {
	const out: ChipFiltro[] = [];
	if (f.q.trim()) out.push({ key: "q", label: `Búsqueda: “${f.q.trim()}”`, quitar: (x) => ({ ...x, q: "" }) });
	for (const r of f.responsables)
		out.push({ key: `r-${r}`, label: `Responsable: ${nombreAbog(r)}`, quitar: (x) => ({ ...x, responsables: x.responsables.filter((y) => y !== r) }) });
	for (const r of f.internos)
		out.push({ key: `i-${r}`, label: `Interno: ${nombreAbog(r)}`, quitar: (x) => ({ ...x, internos: x.internos.filter((y) => y !== r) }) });
	if (f.servicio !== null) out.push({ key: "s", label: `Servicio: ${servicioDe(f.servicio).label}`, quitar: (x) => ({ ...x, servicio: null }) });
	for (const e of f.etapas) out.push({ key: `e-${e}`, label: `Etapa: ${etapaDe(e).label}`, quitar: (x) => ({ ...x, etapas: x.etapas.filter((y) => y !== e) }) });
	if (f.tipoExpediente)
		out.push({ key: "t", label: `Expediente: ${f.tipoExpediente === 1 ? "Administrativo" : "Judicial"}`, quitar: (x) => ({ ...x, tipoExpediente: 0 }) });
	if (f.desde || f.hasta) {
		const fmt = (s: string) => s.split("-").reverse().join("/");
		const txt = f.desde && f.hasta ? `${fmt(f.desde)} – ${fmt(f.hasta)}` : f.desde ? `desde ${fmt(f.desde)}` : `hasta ${fmt(f.hasta)}`;
		out.push({ key: "f", label: `Creado: ${txt}`, quitar: (x) => ({ ...x, desde: "", hasta: "" }) });
	}
	if (f.sinEventos) out.push({ key: "ev", label: "Sin eventos cargados", quitar: (x) => ({ ...x, sinEventos: false }) });
	if (f.demandado.trim()) out.push({ key: "d", label: `Demandado: ${f.demandado.trim()}`, quitar: (x) => ({ ...x, demandado: "" }) });
	if (f.contraparte) out.push({ key: "c", label: `Contraparte: ${f.contraparte}`, quitar: (x) => ({ ...x, contraparte: null }) });
	for (const r of f.resultados) out.push({ key: `res-${r}`, label: `Resultado: ${resultadoDe(r).label}`, quitar: (x) => ({ ...x, resultados: x.resultados.filter((y) => y !== r) }) });
	return out;
}

export const CONTRAPARTES_OPC = CONTRAPARTES;
