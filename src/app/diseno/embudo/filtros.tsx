"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpDown, CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { BotonFiltros, FiltrosActivos, type GrupoFiltro } from "@/components/nuevo/TablaDatos";
import { btn, SearchInput } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { Campo, Switch, selectCls, useAfuera } from "./comun";
import { ABOGADOS_INTERNOS, ABOGADOS_RESPONSABLES, CANALES, canal, COLUMNAS, type Lead, parse, persona, PROVINCIAS, servicio, SERVICIOS, tituloColumna, VENDEDORAS } from "./datos";

export type Orden = "recent" | "oldest" | "name_asc" | "name_desc";
export const ORDENES: { value: Orden; label: string }[] = [
	{ value: "recent", label: "Más reciente" },
	{ value: "oldest", label: "Más antigua" },
	{ value: "name_asc", label: "Nombre A-Z" },
	{ value: "name_desc", label: "Nombre Z-A" },
];

export interface Filtros {
	q: string;
	servicio: number | null;
	etapa: number | null;
	abogResp: number[];
	abogInt: number[];
	canal: number | null;
	provincia: string | null;
	vendedora: number | null;
	modoFecha: "mes" | "rango";
	mes: number | null;
	anio: number;
	desde: string;
	hasta: string;
}

export const FILTROS_INICIALES: Filtros = {
	q: "",
	servicio: null,
	etapa: null,
	abogResp: [],
	abogInt: [],
	canal: null,
	provincia: null,
	vendedora: null,
	modoFecha: "mes",
	mes: 11,
	anio: 2026,
	desde: "",
	hasta: "",
};

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MESES_LARGO = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

/** Filtro por período (mes o rango), aparte para que Estadísticas lo comparta. */
export function enPeriodo(l: Lead, f: Filtros) {
	const d = parse(l.creado);
	if (f.modoFecha === "rango") {
		if (f.desde && d < parse(f.desde)) return false;
		if (f.hasta && d > parse(`${f.hasta}T23:59`)) return false;
		return true;
	}
	if (f.mes === null) return true;
	return d.getMonth() === f.mes && d.getFullYear() === f.anio;
}

export function aplicar(leads: Lead[], f: Filtros) {
	const t = f.q.trim().toLowerCase();
	return leads.filter(
		(l) =>
			enPeriodo(l, f) &&
			(!t || `${l.nombre} ${l.email}`.toLowerCase().includes(t)) &&
			(f.servicio === null || l.servicioId === f.servicio) &&
			(f.etapa === null || l.columnId === f.etapa) &&
			(f.abogResp.length === 0 || (l.abogRespId !== undefined && f.abogResp.includes(l.abogRespId))) &&
			(f.abogInt.length === 0 || (l.abogInternoId !== undefined && f.abogInt.includes(l.abogInternoId))) &&
			(f.canal === null || l.canalId === f.canal) &&
			(f.provincia === null || l.provincia === f.provincia) &&
			(f.vendedora === null || l.vendedorId === f.vendedora),
	);
}

export function ordenar(leads: Lead[], o: Orden) {
	const s = [...leads];
	const t = (l: Lead) => parse(l.creado).getTime();
	if (o === "oldest") return s.sort((a, b) => t(a) - t(b));
	if (o === "name_asc") return s.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
	if (o === "name_desc") return s.sort((a, b) => b.nombre.localeCompare(a.nombre, "es"));
	return s.sort((a, b) => t(b) - t(a));
}

/** Chips de filtros activos (la fecha no cuenta: siempre hay un período). */
function activos(f: Filtros, set: (p: Partial<Filtros>) => void) {
	const a: { key: string; label: string; quitar: () => void }[] = [];
	if (f.q) a.push({ key: "q", label: `“${f.q}”`, quitar: () => set({ q: "" }) });
	if (f.servicio !== null) a.push({ key: "s", label: servicio(f.servicio), quitar: () => set({ servicio: null }) });
	if (f.etapa !== null) a.push({ key: "e", label: tituloColumna(f.etapa), quitar: () => set({ etapa: null }) });
	for (const id of f.abogResp) a.push({ key: `r${id}`, label: `Resp.: ${persona(id)}`, quitar: () => set({ abogResp: f.abogResp.filter((x) => x !== id) }) });
	for (const id of f.abogInt) a.push({ key: `i${id}`, label: `Int.: ${persona(id)}`, quitar: () => set({ abogInt: f.abogInt.filter((x) => x !== id) }) });
	if (f.canal !== null) a.push({ key: "c", label: canal(f.canal), quitar: () => set({ canal: null }) });
	if (f.provincia) a.push({ key: "p", label: f.provincia, quitar: () => set({ provincia: null }) });
	if (f.vendedora !== null) a.push({ key: "v", label: persona(f.vendedora), quitar: () => set({ vendedora: null }) });
	return a;
}

export function etiquetaPeriodo(f: Filtros) {
	if (f.modoFecha === "mes") return f.mes === null ? "Todo el período" : `${MESES_LARGO[f.mes]} ${f.anio}`;
	if (f.desde && f.hasta) return `${f.desde.split("-").reverse().join("/")} – ${f.hasta.split("-").reverse().join("/")}`;
	if (f.desde) return `Desde ${f.desde.split("-").reverse().join("/")}`;
	if (f.hasta) return `Hasta ${f.hasta.split("-").reverse().join("/")}`;
	return "Rango de fechas";
}

// ── Selector de fecha (Por mes / Rango de fechas) ─────────────────

export function SelectorFecha({ f, set, align = "left" }: { f: Filtros; set: (p: Partial<Filtros>) => void; align?: "left" | "right" }) {
	const [abierto, setAbierto] = useState(false);
	const [anio, setAnio] = useState(f.anio);
	const ref = useAfuera<HTMLDivElement>(abierto, () => setAbierto(false));
	return (
		<div ref={ref} className="relative">
			<button type="button" aria-expanded={abierto} onClick={() => setAbierto((a) => !a)} className={cn(btn.secondary, "w-full justify-between sm:w-auto")}>
				<CalendarDays className="size-4 text-[#07808E]" />
				{etiquetaPeriodo(f)}
				<ChevronDown className={cn("size-4 text-slate-500 transition", abierto && "rotate-180")} />
			</button>
			<AnimatePresence>
				{abierto && (
					<>
						<motion.div
							initial={{ opacity: 0, y: -8, scale: 0.97 }}
							animate={{ opacity: 1, y: 0, scale: 1 }}
							exit={{ opacity: 0, y: -8, scale: 0.97 }}
							className={cn("absolute top-full z-40 mt-2 w-[min(20rem,calc(100vw-3rem))] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl", align === "right" ? "right-0" : "left-0")}
						>
							<div className="mb-3 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
								{(["mes", "rango"] as const).map((m) => (
									<button
										key={m}
										type="button"
										onClick={() => set(m === "mes" ? { modoFecha: "mes", desde: "", hasta: "", mes: f.mes ?? 11 } : { modoFecha: "rango", mes: null })}
										className={cn("relative h-9 rounded-lg text-sm font-semibold", f.modoFecha === m ? "text-[#065F69]" : "text-slate-600")}
									>
										{f.modoFecha === m && <motion.span layoutId="modo-fecha" className="absolute inset-0 rounded-lg bg-white shadow-sm" />}
										<span className="relative">{m === "mes" ? "Por mes" : "Rango de fechas"}</span>
									</button>
								))}
							</div>
							{f.modoFecha === "mes" ? (
								<>
									<div className="mb-2 flex items-center justify-between">
										<button type="button" aria-label="Año anterior" className={btn.icon} onClick={() => setAnio((y) => y - 1)}>
											<ChevronLeft className="size-4" />
										</button>
										<span className="text-sm font-bold">{anio}</span>
										<button type="button" aria-label="Año siguiente" className={btn.icon} onClick={() => setAnio((y) => y + 1)}>
											<ChevronRight className="size-4" />
										</button>
									</div>
									<div className="grid grid-cols-4 gap-1.5">
										{MESES.map((m, i) => {
											const on = f.mes === i && f.anio === anio;
											return (
												<motion.button
													key={m}
													type="button"
													whileTap={{ scale: 0.92 }}
													onClick={() => {
														set({ mes: i, anio });
														setAbierto(false);
													}}
													className={cn("h-10 rounded-lg text-sm font-semibold capitalize transition", on ? "bg-[#07808E] text-white" : "text-slate-700 hover:bg-slate-100")}
												>
													{m}
												</motion.button>
											);
										})}
									</div>
									<button type="button" className="mt-2 h-10 w-full rounded-lg text-sm font-semibold text-[#07707C] hover:bg-slate-50" onClick={() => set({ mes: 11, anio: 2026 })}>
										Volver al mes actual
									</button>
								</>
							) : (
								<div className="grid gap-3">
									<Campo label="Desde">
										<input type="date" value={f.desde} onChange={(e) => set({ desde: e.target.value })} className={selectCls} />
									</Campo>
									<Campo label="Hasta">
										<input type="date" value={f.hasta} onChange={(e) => set({ hasta: e.target.value })} className={selectCls} />
									</Campo>
								</div>
							)}
						</motion.div>
					</>
				)}
			</AnimatePresence>
		</div>
	);
}

// ── Barra de herramientas ─────────────────────────────────────────

/** Todos los filtros sueltos agrupados en un solo botón "Filtros". */
function gruposFiltros(f: Filtros, set: (p: Partial<Filtros>) => void): GrupoFiltro[] {
	const uno = (v: string[]) => (v.length ? Number(v[v.length - 1]) : null);
	return [
		{ id: "servicio", label: "Tipo de servicio", multiple: false, todos: "Todos", opciones: SERVICIOS.map((s) => ({ value: String(s.id), label: s.label })), valor: f.servicio === null ? [] : [String(f.servicio)], onChange: (v) => set({ servicio: uno(v) }) },
		{ id: "etapa", label: "Estado / Etapa", multiple: false, todos: "Todas", opciones: COLUMNAS.map((c) => ({ value: String(c.id), label: c.titulo })), valor: f.etapa === null ? [] : [String(f.etapa)], onChange: (v) => set({ etapa: uno(v) }) },
		{ id: "resp", label: "Abogado responsable", opciones: ABOGADOS_RESPONSABLES.map((p) => ({ value: String(p.id), label: p.nombre })), valor: f.abogResp.map(String), onChange: (v) => set({ abogResp: v.map(Number) }) },
		{ id: "int", label: "Abogado interno", opciones: ABOGADOS_INTERNOS.map((p) => ({ value: String(p.id), label: p.nombre })), valor: f.abogInt.map(String), onChange: (v) => set({ abogInt: v.map(Number) }) },
		{ id: "canal", label: "Canal de ingreso", multiple: false, todos: "Todos", opciones: CANALES.map((c) => ({ value: String(c.id), label: c.nombre })), valor: f.canal === null ? [] : [String(f.canal)], onChange: (v) => set({ canal: uno(v) }) },
		{ id: "provincia", label: "Provincia", multiple: false, todos: "Todas", opciones: PROVINCIAS.map((p) => ({ value: p, label: p })), valor: f.provincia ? [f.provincia] : [], onChange: (v) => set({ provincia: v[v.length - 1] ?? null }) },
		{ id: "vendedora", label: "Vendedora", multiple: false, todos: "Todas", opciones: VENDEDORAS.map((p) => ({ value: String(p.id), label: p.nombre })), valor: f.vendedora === null ? [] : [String(f.vendedora)], onChange: (v) => set({ vendedora: uno(v) }) },
	];
}

export function BarraFiltros({
	f,
	set,
	limpiar,
	orden,
	setOrden,
	verTodas,
	setVerTodas,
	ocultarFinales,
	setOcultarFinales,
}: {
	f: Filtros;
	set: (p: Partial<Filtros>) => void;
	limpiar: () => void;
	orden: Orden;
	setOrden: (o: Orden) => void;
	verTodas: boolean;
	setVerTodas: (v: boolean) => void;
	ocultarFinales: boolean;
	setOcultarFinales: (v: boolean) => void;
}) {
	const chips = activos(f, set);
	const limpiarGrupos = () => set({ servicio: null, etapa: null, abogResp: [], abogInt: [], canal: null, provincia: null, vendedora: null });

	return (
		<div className="flex flex-col gap-3">
			<div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
				<SearchInput value={f.q} onChange={(q) => set({ q })} placeholder="Buscá por nombre o email" className="sm:min-w-64 sm:flex-1 lg:max-w-md" />
				<div className="flex flex-wrap items-center gap-2 sm:ml-auto">
					<label className="relative">
						<span className="sr-only">Ordenar</span>
						<ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
						<select value={orden} onChange={(e) => setOrden(e.target.value as Orden)} className={cn(selectCls, "pl-9 sm:w-44")}>
							{ORDENES.map((o) => (
								<option key={o.value} value={o.value}>
									{o.label}
								</option>
							))}
						</select>
					</label>
					<SelectorFecha f={f} set={set} align="right" />
					<BotonFiltros grupos={gruposFiltros(f, set)} onLimpiar={limpiarGrupos} />
				</div>
			</div>

			<div className="flex flex-wrap items-center gap-x-4 gap-y-1">
				<Switch checked={verTodas} onChange={setVerTodas} label="Ver todas las oportunidades" />
				<Switch checked={ocultarFinales} onChange={setOcultarFinales} label="Ocultar ganadas, perdidas y archivadas" />
			</div>

			<FiltrosActivos chips={chips.map((c) => ({ id: c.key, label: c.label, quitar: c.quitar }))} onLimpiar={limpiar} />
		</div>
	);
}
