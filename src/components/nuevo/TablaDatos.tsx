"use client";

/**
 * Tabla compartida del rediseño. Toda tabla nueva usa esto para tener lo mismo:
 * mostrar/ocultar columnas (se guarda por tabla en este navegador), ordenar por
 * encabezado, filas compactas, scroll lateral con sombra, paginación y vacío.
 * Los filtros van en `herramientas` (FiltroOpciones, FiltrosActivos, SearchInput).
 */
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, ChevronLeft, ChevronRight, Columns3, RotateCcw, SearchX, SlidersHorizontal, X } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Casilla, ListaOpciones, Popover, Switch } from "./controles";
import { EmptyState } from "./ui";

export interface ColumnaTabla<T> {
	id: string;
	label: string;
	render: (fila: T) => React.ReactNode;
	/** Valor para ordenar; sin esto la columna no se ordena. */
	orden?: (fila: T) => string | number | null | undefined;
	/** No se puede ocultar. */
	fija?: boolean;
	/** Arranca oculta (se puede activar en "Columnas"). */
	oculta?: boolean;
	align?: "left" | "center" | "right";
	/** Clases del th/td, p. ej. "min-w-[200px]" o "w-[1%] whitespace-nowrap". */
	className?: string;
}

type Orden = { id: string; dir: "asc" | "desc" } | null;

function useColumnasGuardadas(clave: string, columnas: { id: string; oculta?: boolean; fija?: boolean }[]) {
	// Las columnas pueden recrearse en cada render: dependemos de sus ids, no de la referencia.
	const firma = columnas.map((c) => `${c.id}${c.oculta ? "-" : ""}`).join(",");
	// biome-ignore lint/correctness/useExhaustiveDependencies: la firma resume las columnas
	const defecto = useMemo(() => columnas.filter((c) => !c.oculta).map((c) => c.id), [firma]);
	const [visibles, setVisibles] = useState<string[]>(defecto);
	const [compacta, setCompacta] = useState(false);
	const k = `diseno-tabla-${clave}`;
	useEffect(() => {
		try {
			const g = JSON.parse(localStorage.getItem(k) ?? "null") as { visibles?: string[]; compacta?: boolean } | null;
			const ids = firma.split(",").map((x) => x.replace(/-$/, ""));
			if (g?.visibles) setVisibles(g.visibles.filter((id) => ids.includes(id)));
			if (typeof g?.compacta === "boolean") setCompacta(g.compacta);
		} catch {
			/* sin preferencias */
		}
	}, [k, firma]);
	const guardar = useCallback(
		(v: string[], c: boolean) => {
			try {
				localStorage.setItem(k, JSON.stringify({ visibles: v, compacta: c }));
			} catch {
				/* modo privado */
			}
		},
		[k],
	);
	return {
		visibles,
		compacta,
		toggle: (id: string) => {
			const next = visibles.includes(id) ? visibles.filter((x) => x !== id) : [...visibles, id];
			setVisibles(next);
			guardar(next, compacta);
		},
		mostrarTodas: () => {
			const all = columnas.map((c) => c.id);
			setVisibles(all);
			guardar(all, compacta);
		},
		restablecer: () => {
			setVisibles(defecto);
			setCompacta(false);
			guardar(defecto, false);
		},
		setCompacta: (c: boolean) => {
			setCompacta(c);
			guardar(visibles, c);
		},
	};
}

/** Popover "Columnas": interruptor por columna + filas compactas + restablecer. */
function SelectorColumnas<T>({ columnas, estado }: { columnas: ColumnaTabla<T>[]; estado: ReturnType<typeof useColumnasGuardadas> }) {
	const ocultables = columnas.filter((c) => !c.fija);
	const ocultas = ocultables.filter((c) => !estado.visibles.includes(c.id)).length;
	if (ocultables.length === 0) return null;
	return (
		<Popover label={<span className="hidden sm:inline">Columnas</span>} ariaLabel="Mostrar u ocultar columnas" icon={Columns3} count={ocultas || undefined} align="right" panelClassName="w-80">
			<div className="flex items-center justify-between gap-2 px-3 pb-1 pt-1.5">
				<p className="text-sm font-bold text-slate-900">Columnas visibles</p>
				<div className="flex gap-1">
					{ocultas > 0 && (
						<button type="button" onClick={estado.mostrarTodas} className="h-9 rounded-xl px-2 text-xs font-semibold text-[#07707C] hover:bg-[#F0FAFB]">
							Ver todas
						</button>
					)}
					<button type="button" onClick={estado.restablecer} className="inline-flex h-9 items-center gap-1.5 rounded-xl px-2 text-xs font-semibold text-slate-600 hover:bg-slate-100">
						<RotateCcw className="size-3.5" />
						Restablecer
					</button>
				</div>
			</div>
			<div className="max-h-[50vh] overflow-y-auto">
				{ocultables.map((c) => (
					<Switch key={c.id} checked={estado.visibles.includes(c.id)} onChange={() => estado.toggle(c.id)} label={c.label} />
				))}
			</div>
			<div className="mt-1 border-t border-slate-100 pt-1">
				<Switch checked={estado.compacta} onChange={estado.setCompacta} label="Filas compactas" description="Más filas en pantalla" />
			</div>
			<p className="px-3 pb-1 pt-2 text-xs text-slate-500">Se guarda en este navegador.</p>
		</Popover>
	);
}

/** Contenedor con scroll lateral que muestra sombras cuando hay más tabla a los costados. */
function ScrollLateral({ children }: { children: React.ReactNode }) {
	const ref = useRef<HTMLDivElement>(null);
	const [sombra, setSombra] = useState({ izq: false, der: false });
	const medir = useCallback(() => {
		const el = ref.current;
		if (!el) return;
		setSombra({ izq: el.scrollLeft > 2, der: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 });
	}, []);
	useEffect(() => {
		medir();
		const el = ref.current;
		if (!el) return;
		const ro = new ResizeObserver(medir);
		ro.observe(el);
		if (el.firstElementChild) ro.observe(el.firstElementChild);
		return () => ro.disconnect();
	}, [medir]);
	return (
		<div className="relative">
			<div ref={ref} onScroll={medir} className="overflow-x-auto">
				{children}
			</div>
			<div className={cn("pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-slate-900/[0.07] to-transparent transition-opacity", sombra.izq ? "opacity-100" : "opacity-0")} />
			<div className={cn("pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-slate-900/[0.07] to-transparent transition-opacity", sombra.der ? "opacity-100" : "opacity-0")} />
		</div>
	);
}

export function TablaDatos<T>({
	id,
	columnas,
	filas,
	clave,
	onFila,
	herramientas,
	vacio = "No hay resultados con estos filtros.",
	porPagina: porPaginaInicial = 10,
	paginar = true,
	seleccion,
	accionesSeleccion,
	className,
	titulo,
	activos,
}: {
	/** Identifica la tabla para guardar sus columnas. */
	id: string;
	columnas: ColumnaTabla<T>[];
	filas: T[];
	clave: (fila: T) => string | number;
	onFila?: (fila: T) => void;
	/** Búsqueda y filtros, a la izquierda del botón Columnas. */
	herramientas?: React.ReactNode;
	vacio?: string;
	porPagina?: number;
	paginar?: boolean;
	/** Activa casillas de selección. */
	seleccion?: { valor: (string | number)[]; onChange: (v: (string | number)[]) => void };
	/** Barra que aparece con filas seleccionadas. */
	accionesSeleccion?: React.ReactNode;
	className?: string;
	titulo?: React.ReactNode;
	/** Debajo de la barra: p. ej. <FiltrosActivos/>. */
	activos?: React.ReactNode;
}) {
	const estado = useColumnasGuardadas(id, columnas);
	const cols = columnas.filter((c) => c.fija || estado.visibles.includes(c.id));
	const [orden, setOrden] = useState<Orden>(null);
	const [pag, setPag] = useState(1);
	const [porPagina, setPorPagina] = useState(porPaginaInicial);

	const ordenadas = useMemo(() => {
		if (!orden) return filas;
		const col = columnas.find((c) => c.id === orden.id);
		if (!col?.orden) return filas;
		const f = col.orden;
		return [...filas].sort((a, b) => {
			const va = f(a);
			const vb = f(b);
			if (va == null) return 1;
			if (vb == null) return -1;
			const r = typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb), "es", { numeric: true });
			return orden.dir === "asc" ? r : -r;
		});
	}, [filas, orden, columnas]);

	const paginas = paginar ? Math.max(1, Math.ceil(ordenadas.length / porPagina)) : 1;
	const actual = Math.min(pag, paginas);
	const visibles = paginar ? ordenadas.slice((actual - 1) * porPagina, actual * porPagina) : ordenadas;
	useEffect(() => setPag(1), [filas.length]);

	const ciclar = (cid: string) =>
		setOrden((o) => (o?.id !== cid ? { id: cid, dir: "asc" } : o.dir === "asc" ? { id: cid, dir: "desc" } : null));

	const py = estado.compacta ? "py-1.5" : "py-3";
	const idsPagina = visibles.map(clave);
	const selPag = seleccion ? idsPagina.filter((i) => seleccion.valor.includes(i)).length : 0;

	return (
		<div className={cn("flex flex-col gap-3", className)}>
			<div className="flex flex-wrap items-center gap-2">
				{titulo && <div className="mr-auto">{titulo}</div>}
				<div className={cn("flex min-w-0 flex-1 flex-wrap items-center gap-2", titulo && "flex-none")}>{herramientas}</div>
				<SelectorColumnas columnas={columnas} estado={estado} />
			</div>
			{activos}

			<AnimatePresence>
				{seleccion && seleccion.valor.length > 0 && (
					<motion.div
						initial={{ opacity: 0, y: -6, height: 0 }}
						animate={{ opacity: 1, y: 0, height: "auto" }}
						exit={{ opacity: 0, y: -6, height: 0 }}
						className="flex flex-wrap items-center gap-2 overflow-hidden rounded-2xl bg-[#0E2733] px-4 py-2 text-sm text-white"
					>
						<span className="font-semibold">{seleccion.valor.length} seleccionadas</span>
						<div className="flex flex-wrap gap-2">{accionesSeleccion}</div>
						<button type="button" onClick={() => seleccion.onChange([])} className="ml-auto flex size-9 items-center justify-center rounded-lg hover:bg-white/10" aria-label="Quitar selección">
							<X className="size-4" />
						</button>
					</motion.div>
				)}
			</AnimatePresence>

			<div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(16,41,58,0.04),0_8px_24px_-12px_rgba(16,41,58,0.12)]">
				<ScrollLateral>
					<table className="w-full border-separate border-spacing-0 text-left text-sm">
						<thead>
							<tr>
								{seleccion && (
									<th scope="col" className="w-12 border-b border-slate-200 bg-slate-50 pl-2">
										<Casilla
											checked={idsPagina.length > 0 && selPag === idsPagina.length}
											mixed={selPag > 0 && selPag < idsPagina.length}
											onChange={() =>
												seleccion.onChange(
													selPag === idsPagina.length ? seleccion.valor.filter((v) => !idsPagina.includes(v)) : [...new Set([...seleccion.valor, ...idsPagina])],
												)
											}
											label="Seleccionar todas las filas de esta página"
										/>
									</th>
								)}
								{cols.map((c) => {
									const activa = orden?.id === c.id;
									return (
										<th
											key={c.id}
											scope="col"
											aria-sort={activa ? (orden.dir === "asc" ? "ascending" : "descending") : undefined}
											className={cn(
												"whitespace-nowrap border-b border-slate-200 bg-slate-50 px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-500",
												c.align === "right" && "text-right",
												c.align === "center" && "text-center",
												c.className,
											)}
										>
											{c.orden ? (
												<button type="button" onClick={() => ciclar(c.id)} className={cn("group inline-flex items-center gap-1 rounded-md uppercase hover:text-slate-900", activa && "text-[#07707C]")}>
													{c.label}
													<motion.span animate={{ rotate: activa && orden.dir === "desc" ? 180 : 0, opacity: activa ? 1 : 0.25 }} className="group-hover:opacity-70">
														<ArrowUp className="size-3.5" />
													</motion.span>
												</button>
											) : (
												c.label
											)}
										</th>
									);
								})}
							</tr>
						</thead>
						<tbody>
							{visibles.length === 0 ? (
								<tr>
									<td colSpan={cols.length + (seleccion ? 1 : 0)} className="p-6">
										<EmptyState icon={SearchX} text={vacio} />
									</td>
								</tr>
							) : (
								visibles.map((f, i) => {
									const k = clave(f);
									const sel = seleccion?.valor.includes(k);
									return (
										<motion.tr
											key={k}
											initial={{ opacity: 0, x: -8 }}
											animate={{ opacity: 1, x: 0, transition: { delay: Math.min(i, 10) * 0.02 } }}
											onClick={
												onFila
													? (e) => {
															if ((e.target as HTMLElement).closest("a,button,input,select,textarea,[role=checkbox]")) return;
															onFila(f);
														}
													: undefined
											}
											className={cn("transition-colors", onFila && "cursor-pointer", sel ? "bg-[#F0FAFB]" : "hover:bg-slate-50")}
										>
											{seleccion && (
												<td className={cn("border-t border-slate-100 pl-2", py)}>
													<Casilla checked={!!sel} onChange={() => seleccion.onChange(sel ? seleccion.valor.filter((v) => v !== k) : [...seleccion.valor, k])} label="Seleccionar fila" />
												</td>
											)}
											{cols.map((c) => (
												<td
													key={c.id}
													className={cn("border-t border-slate-100 px-3 align-middle text-slate-700", py, c.align === "right" && "text-right", c.align === "center" && "text-center", c.className)}
												>
													{c.render(f)}
												</td>
											))}
										</motion.tr>
									);
								})
							)}
						</tbody>
					</table>
				</ScrollLateral>
				{paginar && ordenadas.length > 0 && (
					<div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-2.5 text-sm text-slate-600">
						<span>
							Mostrando {(actual - 1) * porPagina + 1} a {Math.min(actual * porPagina, ordenadas.length)} de {ordenadas.length}
						</span>
						<div className="flex items-center gap-2">
							<label className="flex items-center gap-2">
								<span className="hidden sm:inline">Filas</span>
								<select
									value={porPagina}
									onChange={(e) => {
										setPorPagina(Number(e.target.value));
										setPag(1);
									}}
									className="h-9 rounded-lg border border-slate-200 bg-white px-2 font-semibold text-slate-800"
								>
									{[10, 25, 50, 100].map((n) => (
										<option key={n} value={n}>
											{n}
										</option>
									))}
								</select>
							</label>
							<button type="button" disabled={actual <= 1} onClick={() => setPag(actual - 1)} aria-label="Página anterior" className="flex size-9 items-center justify-center rounded-lg border border-slate-200 disabled:opacity-40">
								<ChevronLeft className="size-4" />
							</button>
							<span className="tabular-nums">
								{actual} / {paginas}
							</span>
							<button type="button" disabled={actual >= paginas} onClick={() => setPag(actual + 1)} aria-label="Página siguiente" className="flex size-9 items-center justify-center rounded-lg border border-slate-200 disabled:opacity-40">
								<ChevronRight className="size-4" />
							</button>
						</div>
					</div>
				)}
			</div>
		</div>
	);
}

/** Filtro desplegable (uno o varios valores) con contador de seleccionados. */
export function FiltroOpciones<V extends string | number>({
	label,
	icon,
	opciones,
	valor,
	onChange,
	multiple = true,
	todos,
}: {
	label: string;
	icon?: React.ComponentType<{ className?: string }>;
	opciones: { value: V; label: string; hint?: React.ReactNode; dot?: string }[];
	valor: V[];
	onChange: (v: V[]) => void;
	multiple?: boolean;
	todos?: string;
}) {
	const elegido = !multiple && valor.length === 1 ? opciones.find((o) => o.value === valor[0])?.label : undefined;
	return (
		<Popover label={elegido ?? label} icon={icon} active={valor.length > 0} count={multiple && valor.length ? valor.length : undefined} panelClassName="w-72 max-h-[60vh] overflow-y-auto">
			<ListaOpciones label={label} options={opciones} value={valor} onChange={onChange} multiple={multiple} todos={multiple ? undefined : (todos ?? "Todos")} />
		</Popover>
	);
}

/** Fila de chips de filtros activos, cada uno con su cruz, y "Limpiar filtros". */
export function FiltrosActivos({ chips, onLimpiar }: { chips: { id: string; label: React.ReactNode; quitar: () => void }[]; onLimpiar: () => void }) {
	if (chips.length === 0) return null;
	return (
		<motion.div layout className="flex flex-wrap items-center gap-2">
			<span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Filtros activos</span>
			<AnimatePresence initial={false}>
				{chips.map((c) => (
					<motion.span
						key={c.id}
						layout
						initial={{ opacity: 0, scale: 0.8 }}
						animate={{ opacity: 1, scale: 1 }}
						exit={{ opacity: 0, scale: 0.8 }}
						className="inline-flex h-8 items-center gap-1 rounded-full bg-[#E6F5F7] pl-3 pr-1 text-xs font-semibold text-[#065F69]"
					>
						{c.label}
						<button type="button" onClick={c.quitar} aria-label="Quitar filtro" className="flex size-6 items-center justify-center rounded-full hover:bg-[#065F69]/10">
							<X className="size-3.5" />
						</button>
					</motion.span>
				))}
			</AnimatePresence>
			<button type="button" onClick={onLimpiar} className="h-8 rounded-full px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50">
				Limpiar filtros ({chips.length})
			</button>
		</motion.div>
	);
}

export interface GrupoFiltro {
	id: string;
	label: string;
	opciones: { value: string; label: string; hint?: React.ReactNode; dot?: string; icon?: React.ComponentType<{ className?: string }> }[];
	valor: string[];
	onChange: (v: string[]) => void;
	multiple?: boolean;
	todos?: string;
}

/**
 * Un solo botón "Filtros" (va del lado derecho del encabezado de la sección)
 * que agrupa todos los filtros en un panel por secciones. Las listas largas
 * traen buscador. `extra` permite sumar controles propios (fechas, switches).
 */
export function BotonFiltros({ grupos, extra, extraActivos = 0, onLimpiar, align = "right" }: { grupos: GrupoFiltro[]; extra?: React.ReactNode; extraActivos?: number; onLimpiar: () => void; align?: "left" | "right" }) {
	const activos = grupos.reduce((n, g) => n + g.valor.length, 0) + extraActivos;
	return (
		<Popover label="Filtros" icon={SlidersHorizontal} count={activos || undefined} active={activos > 0} align={align} panelClassName="w-[22rem] max-w-[calc(100vw-2rem)] p-0">
			<div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
				<p className="text-sm font-bold text-slate-900">Filtros</p>
				{activos > 0 && (
					<button type="button" onClick={onLimpiar} className="h-8 rounded-lg px-2 text-xs font-semibold text-rose-700 hover:bg-rose-50">
						Limpiar ({activos})
					</button>
				)}
			</div>
			<div className="flex max-h-[65vh] flex-col gap-1 overflow-y-auto p-1.5">
				{grupos.map((g) => (
					<SeccionFiltro key={g.id} g={g} />
				))}
				{extra && <div className="border-t border-slate-100 px-1.5 pt-2">{extra}</div>}
			</div>
		</Popover>
	);
}

function SeccionFiltro({ g }: { g: GrupoFiltro }) {
	const [abierta, setAbierta] = useState(g.valor.length > 0 || g.opciones.length <= 6);
	const [q, setQ] = useState("");
	const ops = q ? g.opciones.filter((o) => o.label.toLowerCase().includes(q.toLowerCase())) : g.opciones;
	return (
		<div className="rounded-xl">
			<button type="button" aria-expanded={abierta} onClick={() => setAbierta((a) => !a)} className="flex h-10 w-full items-center justify-between rounded-xl px-2.5 text-left hover:bg-slate-50">
				<span className="text-xs font-bold uppercase tracking-wider text-slate-500">{g.label}</span>
				<span className="flex items-center gap-2">
					{g.valor.length > 0 && <span className="rounded-full bg-[#07808E] px-1.5 text-xs font-semibold text-white">{g.valor.length}</span>}
					<ChevronRight className={cn("size-4 text-slate-400 transition-transform", abierta && "rotate-90")} />
				</span>
			</button>
			<AnimatePresence initial={false}>
				{abierta && (
					<motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
						{g.opciones.length > 8 && (
							<div className="px-1 pb-1">
								<input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Buscar en ${g.label.toLowerCase()}…`} aria-label={`Buscar en ${g.label}`} className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-[#09A4B5] focus:bg-white" />
							</div>
						)}
						<ListaOpciones label={g.label} options={ops} value={g.valor} onChange={g.onChange} multiple={g.multiple ?? true} todos={g.multiple === false ? (g.todos ?? "Todos") : undefined} />
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}
