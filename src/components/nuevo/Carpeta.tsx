"use client";

/**
 * Carpeta: pestañas con forma de separadores de carpeta (como un fichero).
 * - Cada solapa tiene el color de su familia (grupo).
 * - Si no entran en una fila, se reparten en varias filas de separadores;
 *   la fila de la solapa activa pasa adelante, pegada a la hoja (como al
 *   sacar un separador del fichero).
 * - En pantallas chicas queda una sola fila con scroll horizontal.
 * - El contenido entra deslizándose hacia el lado de la solapa elegida.
 */
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import type React from "react";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { type Tone, TONES } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";

export type CarpetaItem<K extends string> = {
	key: K;
	label: string;
	icon?: React.ComponentType<{ className?: string }>;
	count?: number;
	/** Familia de color (clave de `grupos`). */
	grupo: string;
};

export type CarpetaGrupo = { label: string; tone: Tone };

/** Colores de cada familia (clases completas para que Tailwind las vea). */
const COLOR: Record<Tone, { tab: string; strip: string; badge: string; badgeOn: string; dot: string }> = {
	teal: { tab: "bg-[#D5EEF1] text-[#064E57] hover:bg-[#C6E8EC]", strip: "bg-[#09A4B5]", badge: "bg-white/70 text-[#065F69]", badgeOn: "bg-[#E6F5F7] text-[#065F69]", dot: "bg-[#09A4B5]" },
	amber: { tab: "bg-amber-100 text-amber-900 hover:bg-amber-200/70", strip: "bg-amber-500", badge: "bg-white/70 text-amber-900", badgeOn: "bg-amber-50 text-amber-900", dot: "bg-amber-500" },
	blue: { tab: "bg-blue-100 text-blue-900 hover:bg-blue-200/70", strip: "bg-blue-500", badge: "bg-white/70 text-blue-900", badgeOn: "bg-blue-50 text-blue-800", dot: "bg-blue-500" },
	violet: { tab: "bg-violet-100 text-violet-900 hover:bg-violet-200/70", strip: "bg-violet-500", badge: "bg-white/70 text-violet-900", badgeOn: "bg-violet-50 text-violet-800", dot: "bg-violet-500" },
	emerald: { tab: "bg-emerald-100 text-emerald-900 hover:bg-emerald-200/70", strip: "bg-emerald-500", badge: "bg-white/70 text-emerald-900", badgeOn: "bg-emerald-50 text-emerald-800", dot: "bg-emerald-500" },
	rose: { tab: "bg-rose-100 text-rose-900 hover:bg-rose-200/70", strip: "bg-rose-500", badge: "bg-white/70 text-rose-900", badgeOn: "bg-rose-50 text-rose-800", dot: "bg-rose-500" },
	slate: { tab: "bg-slate-200 text-slate-800 hover:bg-slate-300/70", strip: "bg-slate-500", badge: "bg-white/70 text-slate-700", badgeOn: "bg-slate-100 text-slate-700", dot: "bg-slate-400" },
};

const resorte = { type: "spring", stiffness: 500, damping: 38 } as const;

/** Ancho aproximado de una solapa (para decidir cuántas filas hacen falta). */
function anchoEstimado(it: { label: string; icon?: unknown; count?: number }, conIconos = true) {
	return 26 + it.label.length * 7.3 + (it.icon && conIconos ? 22 : 0) + (it.count ? 16 + String(it.count).length * 6.5 : 0);
}

/** Reparte los ítems (en orden) en la menor cantidad de filas que entren en `ancho`. */
function repartir<T extends { label: string; icon?: unknown; count?: number }>(items: T[], ancho: number, maxFilas: number, conIconos: boolean): { filas: T[][]; entra: boolean } {
	const w = items.map((it) => anchoEstimado(it, conIconos));
	const total = w.reduce((a, b) => a + b, 0);
	for (let n = 1; n <= maxFilas; n++) {
		const objetivo = total / n;
		const filas: T[][] = [];
		let fila: T[] = [];
		let suma = 0;
		items.forEach((it, i) => {
			const restantes = items.length - i;
			const filasQueFaltan = n - filas.length - 1;
			if (fila.length && (suma + w[i] / 2 > objetivo || restantes <= filasQueFaltan) && filas.length < n - 1) {
				filas.push(fila);
				fila = [];
				suma = 0;
			}
			fila.push(it);
			suma += w[i];
		});
		if (fila.length) filas.push(fila);
		const entra = filas.every((f) => f.reduce((s, it) => s + anchoEstimado(it, conIconos), 0) + (f.length - 1) * 4 <= ancho);
		if (entra || n === maxFilas) return { filas, entra };
	}
	return { filas: [items], entra: false };
}

/** Primero prueba con íconos; si no entra en `maxFilas` filas, los saca. */
function distribuir<T extends { label: string; icon?: unknown; count?: number }>(items: T[], ancho: number, maxFilas: number) {
	const con = repartir(items, ancho, maxFilas, true);
	if (con.entra) return { filas: con.filas, iconos: true, ajustado: false };
	const sin = repartir(items, ancho, maxFilas, false);
	return { filas: sin.filas, iconos: false, ajustado: !sin.entra };
}

export function Carpeta<K extends string>({
	items,
	grupos,
	value,
	onChange,
	children,
	ariaLabel = "Secciones",
	maxFilas = 3,
	leyenda = true,
	className,
}: {
	items: CarpetaItem<K>[];
	grupos: Record<string, CarpetaGrupo>;
	value: K;
	onChange: (k: K) => void;
	/** Contenido de la solapa activa. */
	children: React.ReactNode;
	ariaLabel?: string;
	maxFilas?: number;
	/** Muestra la referencia de familias de color arriba de las solapas. */
	leyenda?: boolean;
	className?: string;
}) {
	const id = useId();
	const ref = useRef<HTMLDivElement>(null);
	const [ancho, setAncho] = useState(0);
	const idx = items.findIndex((i) => i.key === value);
	const prev = useRef(idx);
	const dir = idx >= prev.current ? 1 : -1;
	useEffect(() => {
		prev.current = idx;
	}, [idx]);

	useLayoutEffect(() => {
		const el = ref.current;
		if (!el) return;
		const ro = new ResizeObserver(([e]) => setAncho(Math.round(e.contentRect.width)));
		ro.observe(el);
		return () => ro.disconnect();
	}, []);

	// Chico (o sin medir todavía en el servidor): una fila con scroll.
	const compacto = ancho > 0 && ancho < 560;
	const { filas, iconos, ajustado } = useMemo(
		() => (ancho === 0 || compacto ? { filas: [items], iconos: true, ajustado: false } : distribuir(items, ancho - (maxFilas > 1 ? 48 : 16), maxFilas)),
		[items, ancho, compacto, maxFilas],
	);
	const filaActiva = Math.max(
		0,
		filas.findIndex((f) => f.some((i) => i.key === value)),
	);
	// La fila activa va adelante (abajo, pegada a la hoja); las demás quedan atrás en su orden.
	const orden = [...filas.map((_, i) => i).filter((i) => i !== filaActiva), filaActiva];
	const activa = items[idx] ?? items[0];
	const tonoActivo = grupos[activa.grupo]?.tone ?? "teal";
	const scrollRef = useRef<HTMLDivElement>(null);

	// En modo una fila, que la solapa activa quede a la vista.
	useEffect(() => {
		if (filas.length !== 1) return;
		const b = scrollRef.current?.querySelector<HTMLElement>(`[data-k="${value}"]`);
		b?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
	}, [value, filas.length]);

	const teclado = (e: React.KeyboardEvent) => {
		if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "Home" && e.key !== "End") return;
		e.preventDefault();
		const n = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : (idx + (e.key === "ArrowRight" ? 1 : -1) + items.length) % items.length;
		onChange(items[n].key);
		requestAnimationFrame(() => ref.current?.querySelector<HTMLElement>(`[data-k="${items[n].key}"]`)?.focus());
	};

	const solapa = (it: CarpetaItem<K>, atras: boolean, unaFila: boolean) => {
		const on = it.key === value;
		const c = COLOR[grupos[it.grupo]?.tone ?? "slate"];
		const Icon = it.icon;
		return (
			<motion.button
				key={it.key}
				layout
				layoutId={`${id}-${it.key}`}
				data-k={it.key}
				type="button"
				role="tab"
				id={`${id}-tab-${it.key}`}
				aria-selected={on}
				aria-controls={`${id}-panel`}
				tabIndex={on ? 0 : -1}
				title={`${it.label} · ${grupos[it.grupo]?.label ?? ""}`}
				onClick={() => onChange(it.key)}
				onKeyDown={teclado}
				initial={false}
				animate={{ y: on ? 0 : atras ? 0 : 5 }}
				whileHover={on ? undefined : { y: atras ? -2 : 1 }}
				transition={resorte}
				className={cn(
					"relative flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-t-2xl px-3 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-[#09A4B5] focus-visible:ring-offset-1",
					unaFila && (compacto || ancho === 0) ? "shrink-0 px-4" : "flex-auto",
					ajustado && "px-2 text-[13px]",
					on ? "z-10 bg-white text-slate-900 shadow-[0_-6px_14px_-8px_rgba(16,41,58,0.25)]" : cn(c.tab, atras && "h-10 opacity-80 saturate-[0.85] hover:opacity-100"),
				)}
			>
				{on && <motion.span layoutId={`${id}-carpeta-tira`} className={cn("absolute inset-x-3 top-0 h-1 rounded-b-full", c.strip)} transition={resorte} />}
				<motion.span layout="position" className="flex min-w-0 items-center gap-1.5">
					{Icon && iconos && <Icon className="size-4 shrink-0" />}
					<span className="truncate">{it.label}</span>
					{!!it.count && <span className={cn("shrink-0 rounded-full px-1.5 text-xs tabular-nums", on ? c.badgeOn : c.badge)}>{it.count}</span>}
				</motion.span>
			</motion.button>
		);
	};

	const unaFila = filas.length === 1;

	return (
		<div className={cn("flex min-w-0 flex-col", className)}>
			{/* Familias de color */}
			{leyenda && (
			<div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 px-2 text-xs font-medium text-slate-500" aria-hidden="true">
				{Object.entries(grupos).map(([k, g]) => (
					<span key={k} className={cn("inline-flex items-center gap-1.5 transition-colors", activa.grupo === k && "font-semibold text-slate-800")}>
						<span className={cn("size-2 rounded-full", COLOR[g.tone].dot)} />
						{g.label}
					</span>
				))}
			</div>
			)}

			<div className="relative">
				<div ref={ref} role="tablist" aria-label={ariaLabel} className="relative">
					<LayoutGroup id={id}>
						{unaFila ? (
							<div ref={scrollRef} className="flex items-end gap-1 overflow-x-auto px-2 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
								{items.map((it) => solapa(it, false, true))}
							</div>
						) : (
							orden.map((f, pos) => {
								const atras = pos < orden.length - 1;
								const profundidad = orden.length - 1 - pos; // 0 = adelante
								return (
									<motion.div key={`fila-${filas[f][0].key}`} layout transition={resorte} className="relative" style={{ zIndex: pos }}>
										<div className="relative z-10 flex items-end gap-1" style={{ paddingLeft: 8 + profundidad * 10, paddingRight: 8 + profundidad * 10 }}>
											{filas[f].map((it) => solapa(it, atras, false))}
										</div>
										{/* Borde de la hoja de este separador */}
										{atras && <div aria-hidden="true" className={cn("relative -mt-px h-2.5 rounded-t-lg border-x border-t", profundidad > 1 ? "border-slate-300/70 bg-slate-200" : "border-slate-200 bg-slate-100")} style={{ marginLeft: profundidad * 10, marginRight: profundidad * 10 }} />}
									</motion.div>
								);
							})
						)}
					</LayoutGroup>
				</div>

				{/* Hojas de atrás: papeles asomando detrás de la hoja activa */}
				<div aria-hidden="true" className="pointer-events-none absolute inset-x-5 bottom-3 h-10 -rotate-[0.6deg] rounded-3xl bg-slate-200/80" />

				{/* Hoja de la carpeta */}
				<div
					role="tabpanel"
					id={`${id}-panel`}
					aria-labelledby={`${id}-tab-${activa.key}`}
					className={cn(
						"relative -mt-px rounded-3xl bg-white p-4 shadow-[0_1px_2px_rgba(16,41,58,0.05),0_24px_48px_-24px_rgba(16,41,58,0.25)] sm:p-5",
						filas.length === 1 ? "rounded-tl-xl" : "rounded-t-xl",
					)}
				>
					{/* Tinte de la familia (recortado aparte: la hoja no recorta, así los menús desplegables no se cortan) */}
					<div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
						<motion.div aria-hidden="true" key={`tinte-${activa.grupo}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className={cn("pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b to-transparent", TONES[tonoActivo].card.replace("to-white", ""))} />
					</div>
					<AnimatePresence mode="wait" custom={dir} initial={false}>
						<motion.div
							key={value}
							custom={dir}
							variants={{
								enter: (d: number) => ({ opacity: 0, x: d * 40, rotate: d * 0.3 }),
								center: { opacity: 1, x: 0, rotate: 0, transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] } },
								exit: (d: number) => ({ opacity: 0, x: d * -30, transition: { duration: 0.16 } }),
							}}
							initial="enter"
							animate="center"
							exit="exit"
							className="relative"
						>
							{children}
						</motion.div>
					</AnimatePresence>
				</div>
			</div>
		</div>
	);
}
