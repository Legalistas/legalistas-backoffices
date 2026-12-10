"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowUp, CalendarCheck, ChevronLeft, ChevronRight, Mail, Pencil, SearchX, Trash2, UserX } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Avatar, btn, Chip, EmptyState, Progress, TONES, WhatsAppIcon } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { urgencia } from "../datos";
import { COLUMNAS, type ColId, type Columna } from "./columnas";
import { Casilla } from "./controles";
import {
	type CasoLista,
	ETAPA_ARCHIVADO,
	ETAPAS_LISTA,
	etapaDe,
	fecha,
	fechaHora,
	resultadoDe,
	resumenExpedientes,
	servicioDe,
	subetapasDe,
} from "./datos-lista";

export type Orden = { col: ColId; dir: "asc" | "desc" } | null;

const VALOR: Partial<Record<ColId, (c: CasoLista) => string | number>> = {
	numero: (c) => c.numero,
	titulo: (c) => c.cliente,
	servicio: (c) => servicioDe(c.servicio).label,
	etapa: (c) => c.etapa,
	nota: (c) => c.nota?.fecha ?? "",
	responsable: (c) => c.responsable ?? "~",
	interno: (c) => c.interno ?? "~",
	eventos: (c) => c.eventos,
	resena: (c) => (c.resenaGoogle ? 1 : 0),
	vence: (c) => c.vence,
	avance: (c) => etapaDe(c.etapa).avance,
	resultado: (c) => resultadoDe(c.resultado).label,
	demandado: (c) => c.demandado,
	creado: (c) => c.creado,
	email: (c) => c.email,
};

export function ordenar(casos: CasoLista[], orden: Orden) {
	if (!orden) return casos;
	const get = VALOR[orden.col];
	if (!get) return casos;
	const m = orden.dir === "asc" ? 1 : -1;
	return [...casos].sort((a, b) => {
		const x = get(a);
		const y = get(b);
		return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "es")) * m;
	});
}

function Abogado({ nombre }: { nombre: string | null }) {
	if (!nombre)
		return (
			<span className="inline-flex items-center gap-2 whitespace-nowrap text-sm text-slate-500">
				<span className="flex size-7 items-center justify-center rounded-2xl border border-dashed border-slate-300">
					<UserX className="size-3.5" />
				</span>
				Sin asignar
			</span>
		);
	return (
		<span className="inline-flex max-w-[112px] items-center gap-1.5 whitespace-nowrap text-sm font-medium text-slate-700" title={nombre}>
			<Avatar name={nombre} size="sm" />
			<span className="truncate">{nombre}</span>
		</span>
	);
}

function Vence({ caso }: { caso: CasoLista }) {
	if (caso.etapa === ETAPA_ARCHIVADO) return <span className="text-sm text-slate-500">—</span>;
	const u = urgencia(caso.vence);
	return (
		<span className="flex flex-col">
			<span className="max-w-[120px] truncate text-xs text-slate-600">{caso.venceQue}</span>
			<span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold", TONES[u.tone].text)}>
				<span className="relative flex size-2">
					{caso.vence <= 0 && <span className={cn("absolute inline-flex size-full animate-ping rounded-full opacity-60", TONES[u.tone].dot)} />}
					<span className={cn("relative inline-flex size-2 rounded-full", TONES[u.tone].dot)} />
				</span>
				{u.texto}
			</span>
		</span>
	);
}

const selectChip =
	"h-10 cursor-pointer rounded-full border-0 py-0 pl-3 pr-2 text-xs font-semibold ring-1 ring-inset outline-none transition focus-visible:ring-4 focus-visible:ring-[#09A4B5]/30";

function Etapa({ caso, onUpdate }: { caso: CasoLista; onUpdate: (patch: Partial<CasoLista>) => void }) {
	const e = etapaDe(caso.etapa);
	const subs = subetapasDe(caso.etapa, caso.servicio);
	return (
		<div className="flex flex-col items-start gap-1">
			<label className="sr-only" htmlFor={`etapa-${caso.id}`}>
				Etapa del caso {caso.numero}
			</label>
			<select
				id={`etapa-${caso.id}`}
				value={caso.etapa}
				onChange={(ev) => {
					const etapa = Number(ev.target.value);
					onUpdate({ etapa, subetapa: subetapasDe(etapa, caso.servicio)?.[0]?.value });
				}}
				className={cn(selectChip, "max-w-[136px] truncate", TONES[e.tone].chip)}
			>
				{ETAPAS_LISTA.map((x) => (
					<option key={x.id} value={x.id}>
						{x.label}
					</option>
				))}
			</select>
			{subs && (
				<>
					<label className="sr-only" htmlFor={`sub-${caso.id}`}>
						Subetapa del caso {caso.numero}
					</label>
					<select
						id={`sub-${caso.id}`}
						value={caso.subetapa ?? subs[0].value}
						onChange={(ev) => onUpdate({ subetapa: ev.target.value })}
						className={cn(selectChip, "h-8 max-w-[136px] truncate bg-white text-slate-700 ring-slate-200")}
							>
						{subs.map((s) => (
							<option key={s.value} value={s.value}>
								{s.label}
							</option>
						))}
					</select>
				</>
			)}
		</div>
	);
}

function Nota({ caso, onUpdate }: { caso: CasoLista; onUpdate: (patch: Partial<CasoLista>) => void }) {
	const [txt, setTxt] = useState<string | null>(null);
	const [guardado, setGuardado] = useState(false);
	const guardar = () => {
		if (txt === null) return;
		if (txt.trim() && txt !== (caso.nota?.texto ?? "")) {
			onUpdate({ nota: { texto: txt.trim(), fecha: new Date().toISOString() } });
			setGuardado(true);
			setTimeout(() => setGuardado(false), 1600);
		}
		setTxt(null);
	};
	return (
		<div className="flex flex-col gap-0.5">
			<input
				aria-label={`Nota del caso ${caso.numero}`}
				value={txt ?? caso.nota?.texto ?? ""}
				onChange={(e) => setTxt(e.target.value)}
				onBlur={guardar}
				onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
				placeholder="Nota…"
				className="h-10 w-full min-w-[100px] rounded-xl border border-transparent bg-slate-50 px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-500 hover:border-slate-200 focus:border-[#09A4B5] focus:bg-white focus:ring-4 focus:ring-[#09A4B5]/15"
			/>
			<span className="flex h-4 items-center whitespace-nowrap px-3 text-[11px] text-slate-500">
				<AnimatePresence mode="wait" initial={false}>
					{guardado ? (
						<motion.span key="ok" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="font-semibold text-emerald-700">
							Nota guardada
						</motion.span>
					) : caso.nota ? (
						<motion.span key="f" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
							{fechaHora(caso.nota.fecha)}
						</motion.span>
					) : null}
				</AnimatePresence>
			</span>
		</div>
	);
}

function Celda({ col, caso, onUpdate, onEliminar }: { col: ColId; caso: CasoLista; onUpdate: (p: Partial<CasoLista>) => void; onEliminar: () => void }) {
	switch (col) {
		case "numero":
			return (
				<Link href={`/diseno/casos/${caso.id}`} className="inline-flex h-10 items-center rounded-lg px-1 font-semibold tabular-nums text-[#07707C] hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#09A4B5]/30">
					{caso.numero}
				</Link>
			);
		case "titulo":
			return (
				<div className="flex items-start gap-2.5">
					<Avatar name={caso.cliente} size="sm" />
					<div className="min-w-0">
						<Link href={`/diseno/casos/${caso.id}`} className="block max-w-[144px] truncate rounded font-semibold text-slate-900 hover:text-[#07707C] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#09A4B5]/30">
							<span className="font-medium text-slate-500">#{caso.clienteId}</span>
							<span className="mx-1 text-slate-300">|</span>
							{caso.cliente.toUpperCase()}
						</Link>
						<p className="max-w-[144px] truncate text-[11px] uppercase text-slate-600">{caso.titulo}</p>
						<p className="max-w-[144px] truncate text-[11px] tabular-nums text-slate-500" title={resumenExpedientes(caso.expedientes)}>
							{resumenExpedientes(caso.expedientes)}
						</p>
					</div>
				</div>
			);
		case "servicio": {
			const s = servicioDe(caso.servicio);
			return (
				<span title={s.label}>
					<Chip tone={s.tone} className="max-w-[108px]">
						<span className="truncate">{s.label}</span>
					</Chip>
				</span>
			);
		}
		case "etapa":
			return <Etapa caso={caso} onUpdate={onUpdate} />;
		case "nota":
			return <Nota caso={caso} onUpdate={onUpdate} />;
		case "responsable":
			return <Abogado nombre={caso.responsable} />;
		case "interno":
			return <Abogado nombre={caso.interno} />;
		case "eventos":
			return caso.eventos === 0 ? (
				<span title="Sin audiencias, pericias ni reuniones cargadas">
					<Chip tone="amber" className="whitespace-nowrap">
						<AlertCircle className="size-3.5" />
						0
					</Chip>
				</span>
			) : (
				<span title="Audiencias, pericias y reuniones cargadas">
					<Chip tone="emerald" className="whitespace-nowrap">
						<CalendarCheck className="size-3.5" />
						{caso.eventos}
					</Chip>
				</span>
			);
		case "resena":
			return (
				<div className="flex justify-center" title={caso.resenaGoogle ? "Reseña dejada" : "Marcar cuando el cliente deje la reseña"}>
					<Casilla checked={caso.resenaGoogle} onChange={() => onUpdate({ resenaGoogle: !caso.resenaGoogle })} label={`Reseña de Google del caso ${caso.numero}`} />
				</div>
			);
		case "vence":
			return <Vence caso={caso} />;
		case "avance": {
			const a = etapaDe(caso.etapa).avance;
			return (
				<div className="flex w-28 items-center gap-2">
					<Progress value={a} className="flex-1" />
					<span className="w-8 text-xs font-semibold tabular-nums text-slate-600">{a}%</span>
				</div>
			);
		}
		case "resultado": {
			const r = resultadoDe(caso.resultado);
			return <Chip tone={r.tone}>{r.label}</Chip>;
		}
		case "demandado":
			return <span className="whitespace-nowrap text-sm text-slate-700">{caso.demandado}</span>;
		case "creado":
			return <span className="whitespace-nowrap text-sm tabular-nums text-slate-700">{fecha(caso.creado)}</span>;
		case "telefono":
			return (
				<a
					href={`https://wa.me/${caso.telefono.replace(/\D/g, "")}`}
					target="_blank"
					rel="noreferrer"
					className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg text-sm tabular-nums text-slate-700 hover:text-[#128C7E]"
					aria-label={`Escribir por WhatsApp a ${caso.cliente} (${caso.telefono})`}
				>
					<WhatsAppIcon className="size-4 text-[#128C7E]" />
					{caso.telefono}
				</a>
			);
		case "email":
			return (
				<a href={`mailto:${caso.email}`} className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap text-sm text-slate-700 hover:text-[#07707C]">
					<Mail className="size-4 text-slate-500" />
					{caso.email}
				</a>
			);
		case "accion":
			return (
				<div className="flex items-center justify-end gap-0.5">
					<Link href={`/diseno/casos/${caso.id}?edit=true`} aria-label={`Editar caso ${caso.numero}`} className={cn(btn.icon, "size-9 hover:text-[#07707C]")}>
						<Pencil className="size-4" />
					</Link>
					<button type="button" aria-label={`Eliminar caso ${caso.numero}`} onClick={onEliminar} className={cn(btn.icon, "size-9 hover:bg-rose-50 hover:text-rose-700")}>
						<Trash2 className="size-4" />
					</button>
				</div>
			);
		default:
			return null;
	}
}

/** Casilla, Caso # y Título quedan fijos a la izquierda al desplazar la tabla de costado. */
const FIJA_IZQ: Partial<Record<ColId | "check", string>> = {
	check: "sticky left-0 w-[48px] min-w-[48px]",
	numero: "sticky left-[48px] w-[64px] min-w-[64px]",
	titulo: "sticky left-[112px]",
};
const SOMBRA_FIJA = "shadow-[8px_0_10px_-8px_rgba(15,23,42,0.22)]";

function Cabecera({ c, orden, onOrden, className }: { c: Columna; orden: Orden; onOrden: (id: ColId) => void; className?: string }) {
	const activa = orden?.col === c.id;
	const contenido = (
		<>
			{c.corto ?? c.label}
			{c.ordenable && (
				<motion.span animate={{ rotate: activa && orden?.dir === "desc" ? 180 : 0, opacity: activa ? 1 : 0 }} transition={{ type: "spring", stiffness: 400, damping: 22 }} className={cn("inline-flex", !activa && "group-hover:opacity-60!")}>
					<ArrowUp className="size-3.5" />
				</motion.span>
			)}
		</>
	);
	return (
		<motion.th
			layout
			initial={{ opacity: 0, y: -8 }}
			animate={{ opacity: 1, y: 0 }}
			exit={{ opacity: 0, y: -8 }}
			transition={{ type: "spring", stiffness: 380, damping: 32 }}
			scope="col"
			title={c.corto ? c.label : undefined}
			aria-sort={activa ? (orden?.dir === "asc" ? "ascending" : "descending") : undefined}
			className={cn("whitespace-nowrap bg-slate-50 px-1.5 py-2 text-xs font-semibold uppercase tracking-wide text-slate-600", c.align === "right" && "text-right", c.align === "center" && "text-center", c.ancho, className)}
		>
			{c.ordenable ? (
				<button type="button" onClick={() => onOrden(c.id)} className={cn("group inline-flex h-10 items-center gap-1 rounded-lg uppercase transition hover:text-slate-900", activa && "text-[#065F69]")}>
					{contenido}
				</button>
			) : (
				<span className="inline-flex h-10 items-center">{c.corto ?? c.label}</span>
			)}
		</motion.th>
	);
}

export function TablaCasos({
	casos,
	visibles,
	compacta,
	archivados,
	seleccion,
	setSeleccion,
	orden,
	setOrden,
	onUpdate,
	onEliminar,
	onLimpiar,
	hayFiltros,
	resetKey,
}: {
	casos: CasoLista[];
	visibles: ColId[];
	compacta: boolean;
	archivados: boolean;
	seleccion: number[];
	setSeleccion: (s: number[]) => void;
	orden: Orden;
	setOrden: (o: Orden) => void;
	onUpdate: (id: number, patch: Partial<CasoLista>) => void;
	onEliminar: (caso: CasoLista) => void;
	onLimpiar: () => void;
	hayFiltros: boolean;
	resetKey: string;
}) {
	const router = useRouter();
	const [pagina, setPagina] = useState(1);
	const [porPagina, setPorPagina] = useState(10);
	// biome-ignore lint/correctness/useExhaustiveDependencies: volver a la página 1 cuando cambian filtros u orden
	useEffect(() => setPagina(1), [resetKey]);

	const cols = useMemo(() => COLUMNAS.filter((c) => (c.fija || visibles.includes(c.id)) && (!c.soloArchivados || archivados)), [visibles, archivados]);
	const total = casos.length;
	const paginas = Math.max(1, Math.ceil(total / porPagina));
	const pag = Math.min(pagina, paginas);
	const filas = casos.slice((pag - 1) * porPagina, pag * porPagina);
	const idsPagina = filas.map((c) => c.id);
	const selPagina = idsPagina.filter((id) => seleccion.includes(id)).length;

	const onOrden = (id: ColId) => {
		if (orden?.col !== id) setOrden({ col: id, dir: "asc" });
		else if (orden.dir === "asc") setOrden({ col: id, dir: "desc" });
		else setOrden(null);
	};
	const togglePagina = () => {
		if (selPagina === idsPagina.length) setSeleccion(seleccion.filter((id) => !idsPagina.includes(id)));
		else setSeleccion([...new Set([...seleccion, ...idsPagina])]);
	};
	const toggleFila = (id: number) => setSeleccion(seleccion.includes(id) ? seleccion.filter((x) => x !== id) : [...seleccion, id]);
	const abrir = (e: React.MouseEvent, id: number) => {
		if ((e.target as HTMLElement).closest("a,button,input,select,textarea,label")) return;
		router.push(`/diseno/casos/${id}`);
	};
	const py = compacta ? "py-1" : "py-2.5";

	// Sombras laterales: avisan que hay más tabla a los costados.
	const scrollRef = useRef<HTMLDivElement>(null);
	const [sombra, setSombra] = useState({ izq: false, der: false });
	const medir = useCallback(() => {
		const el = scrollRef.current;
		if (!el) return;
		setSombra({ izq: el.scrollLeft > 2, der: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 });
	}, []);
	useEffect(() => {
		medir();
		const el = scrollRef.current;
		if (!el) return;
		const ro = new ResizeObserver(medir);
		ro.observe(el);
		if (el.firstElementChild) ro.observe(el.firstElementChild);
		return () => ro.disconnect();
	}, [medir]);
	const fondoFila = (sel: boolean) => (sel ? "bg-[#F0FAFB]" : "bg-white group-hover/fila:bg-slate-50");

	const numeros = useMemo(() => {
		const out: (number | "…")[] = [];
		for (let i = 1; i <= paginas; i++) {
			if (i === 1 || i === paginas || Math.abs(i - pag) <= 1) out.push(i);
			else if (out[out.length - 1] !== "…") out.push("…");
		}
		return out;
	}, [paginas, pag]);

	return (
		<div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(16,41,58,0.04),0_8px_24px_-12px_rgba(16,41,58,0.12)]">
			<div className="relative">
			<div ref={scrollRef} onScroll={medir} className="max-h-[70vh] overflow-auto">
				<table className="w-full border-separate border-spacing-0 text-left text-sm">
					<thead className="sticky top-0 z-10 shadow-[inset_0_-1px_0_rgb(226,232,240)]">
						<tr>
							<th scope="col" className={cn("z-[1] bg-slate-50 py-2 pl-2", FIJA_IZQ.check)}>
								<Casilla checked={idsPagina.length > 0 && selPagina === idsPagina.length} mixed={selPagina > 0 && selPagina < idsPagina.length} onChange={togglePagina} label="Seleccionar todos los casos de esta página" />
							</th>
							<AnimatePresence initial={false} mode="popLayout">
								{cols.map((c) => (
									<Cabecera key={c.id} c={c} orden={orden} onOrden={onOrden} className={FIJA_IZQ[c.id] && cn("z-[1]", FIJA_IZQ[c.id], c.id === "titulo" && sombra.izq && SOMBRA_FIJA)} />
								))}
							</AnimatePresence>
						</tr>
					</thead>
					<tbody>
						{filas.length === 0 ? (
							<tr>
								<td colSpan={cols.length + 1} className="p-6">
									<EmptyState icon={SearchX} text={hayFiltros ? "No se encontraron casos que coincidan con los filtros seleccionados." : archivados ? "No hay casos archivados." : "No hay casos disponibles."} />
									{hayFiltros && (
										<div className="mt-3 flex justify-center">
											<button type="button" onClick={onLimpiar} className={btn.secondary}>
												Limpiar filtros
											</button>
										</div>
									)}
								</td>
							</tr>
						) : (
							<AnimatePresence initial={false} mode="popLayout">
								{filas.map((c, i) => {
									const sel = seleccion.includes(c.id);
									return (
										<motion.tr
											key={c.id}
											layout="position"
											initial={{ opacity: 0, x: -10 }}
											animate={{ opacity: 1, x: 0, transition: { delay: Math.min(i, 10) * 0.025 } }}
											exit={{ opacity: 0, x: 10, transition: { duration: 0.15 } }}
											onClick={(e) => abrir(e, c.id)}
											className={cn("group/fila cursor-pointer transition-colors", sel ? "bg-[#F0FAFB]" : "hover:bg-slate-50")}
										>
											<td className={cn("z-[1] border-t border-slate-100 pl-2 transition-colors", py, FIJA_IZQ.check, fondoFila(sel), sel && "shadow-[inset_3px_0_0_#09A4B5]")}>
												<Casilla checked={sel} onChange={() => toggleFila(c.id)} label={`Seleccionar caso ${c.numero}`} />
											</td>
											{cols.map((col) => (
												<motion.td
													key={col.id}
													initial={{ opacity: 0 }}
													animate={{ opacity: 1 }}
													className={cn(
														"border-t border-slate-100 px-1.5 align-middle",
														py,
														col.align === "right" && "text-right",
														col.align === "center" && "text-center",
														FIJA_IZQ[col.id] && cn("z-[1] transition-colors", FIJA_IZQ[col.id], fondoFila(sel)),
														col.id === "titulo" && sombra.izq && SOMBRA_FIJA,
													)}
												>
													<Celda col={col.id} caso={c} onUpdate={(p) => onUpdate(c.id, p)} onEliminar={() => onEliminar(c)} />
												</motion.td>
											))}
										</motion.tr>
									);
								})}
							</AnimatePresence>
						)}
					</tbody>
				</table>
			</div>
			<div aria-hidden className={cn("pointer-events-none absolute inset-y-0 right-0 z-20 w-10 bg-gradient-to-l from-slate-900/[0.12] to-transparent transition-opacity", sombra.der ? "opacity-100" : "opacity-0")} />
			</div>

			{/* Paginación */}
			<div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3">
				<p className="text-sm text-slate-600" aria-live="polite">
					Mostrando <span className="font-semibold text-slate-900">{total === 0 ? 0 : (pag - 1) * porPagina + 1}</span> a{" "}
					<span className="font-semibold text-slate-900">{Math.min(pag * porPagina, total)}</span> de <span className="font-semibold text-slate-900">{total}</span> casos
				</p>
				<div className="flex flex-wrap items-center gap-3">
					<label className="flex items-center gap-2 text-sm text-slate-600">
						Filas por página
						<select
							value={porPagina}
							onChange={(e) => {
								setPorPagina(Number(e.target.value));
								setPagina(1);
							}}
							className="h-10 rounded-xl border border-slate-200 bg-white px-2 text-sm font-semibold text-slate-800 outline-none focus:border-[#09A4B5] focus:ring-4 focus:ring-[#09A4B5]/15"
						>
							{[10, 25, 50].map((n) => (
								<option key={n} value={n}>
									{n}
								</option>
							))}
						</select>
					</label>
					<nav aria-label="Paginación" className="flex items-center gap-1">
						<button type="button" aria-label="Página anterior" disabled={pag === 1} onClick={() => setPagina(pag - 1)} className={cn(btn.icon, "disabled:pointer-events-none disabled:opacity-40")}>
							<ChevronLeft className="size-5" />
						</button>
						{numeros.map((n, i) =>
							n === "…" ? (
								<span key={`e${i}`} className="px-1 text-slate-500">
									…
								</span>
							) : (
								<button
									key={n}
									type="button"
									aria-label={`Página ${n}`}
									aria-current={n === pag ? "page" : undefined}
									onClick={() => setPagina(n)}
									className={cn("relative size-10 rounded-xl text-sm font-semibold tabular-nums transition", n === pag ? "text-white" : "text-slate-700 hover:bg-slate-100")}
								>
									{n === pag && <motion.span layoutId="pagina-activa" className="absolute inset-0 rounded-xl bg-[#07808E]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
									<span className="relative">{n}</span>
								</button>
							),
						)}
						<button type="button" aria-label="Página siguiente" disabled={pag === paginas} onClick={() => setPagina(pag + 1)} className={cn(btn.icon, "disabled:pointer-events-none disabled:opacity-40")}>
							<ChevronRight className="size-5" />
						</button>
					</nav>
				</div>
			</div>
		</div>
	);
}
