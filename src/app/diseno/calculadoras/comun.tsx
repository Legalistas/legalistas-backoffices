"use client";

/** Piezas compartidas por las cuatro calculadoras de la demo. */
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Cake, Calendar, ChevronLeft, ChevronRight, FileText, FolderOpen, Link2, PercentCircle, Search, User, X } from "lucide-react";
import Link from "next/link";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { inputCls } from "@/components/nuevo/controles";
import { btn, Chip, HeroDecor, type Tone, TONES } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { formatFecha } from "@/lib/lrt/calculo";
import { CASOS_CON_FICHA, type CausaDemo, type ExpedienteDemo, pesos } from "./datos";
import type { InteresFila as InteresFilaLike } from "./formulas";

export { inputCls };

export function VolverCalculadoras() {
	return (
		<Link href="/diseno/calculadoras" className={cn(btn.ghost, "-ml-3 w-fit")}>
			<ArrowLeft className="size-4" /> Calculadoras
		</Link>
	);
}

/** Encabezado de cada calculadora: banda de color con volver, título y "Limpiar". */
export function CabeceraCalc({
	icon: Icon,
	titulo,
	expediente,
	descripcion,
	onLimpiar,
	clase = "from-[#0B6E7A] to-[#07505A]",
}: {
	icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
	titulo: string;
	expediente?: string | null;
	descripcion: string;
	onLimpiar?: () => void;
	clase?: string;
}) {
	return (
		<motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} className={cn("relative overflow-hidden rounded-3xl bg-gradient-to-br p-6 text-white shadow-lg shadow-[#07808E]/20 md:p-7", clase)}>
			<HeroDecor icon={Icon} />
			<div className="relative flex flex-col gap-4">
				<Link href="/diseno/calculadoras" className="inline-flex h-10 w-fit items-center gap-2 rounded-xl bg-white/15 px-3 text-sm font-semibold transition hover:bg-white/25">
					<ArrowLeft className="size-4" /> Calculadoras
				</Link>
				<div className="flex flex-wrap items-end justify-between gap-4">
					<div className="flex items-center gap-4">
						<span className="hidden size-14 items-center justify-center rounded-2xl bg-white/15 backdrop-blur sm:flex">
							<Icon className="size-7" strokeWidth={1.8} />
						</span>
						<div>
							<h1 className="text-2xl font-bold tracking-tight md:text-3xl">{titulo}</h1>
							<p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-white/80">
								{descripcion}
								<AnimatePresence>
									{expediente && (
										<motion.span initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="rounded-lg bg-white/15 px-2 py-0.5 font-mono text-xs font-semibold text-white">
											{expediente}
										</motion.span>
									)}
								</AnimatePresence>
							</p>
						</div>
					</div>
					{onLimpiar && (
						<button type="button" onClick={onLimpiar} className="inline-flex h-11 items-center gap-2 rounded-xl bg-white/15 px-4 text-sm font-semibold backdrop-blur transition hover:-translate-y-0.5 hover:bg-rose-500/80">
							<X className="size-4" /> Limpiar
						</button>
					)}
				</div>
			</div>
		</motion.section>
	);
}

/** Interés simple (filas por año) + edad a hoy: ayudas comunes a tránsito y despidos. */
export function edadHoy(nacimiento: string | null) {
	if (!nacimiento) return null;
	const today = new Date();
	const birth = new Date(nacimiento);
	let age = today.getFullYear() - birth.getFullYear();
	const m = today.getMonth() - birth.getMonth();
	if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
	return age;
}

/** Pestaña inicial desde ?paso= (sirve para compartir un link directo al resultado). */
export function usePasoInicial<T extends string>(set: (t: T) => void, validos: readonly T[]) {
	useEffect(() => {
		const p = new URLSearchParams(window.location.search).get("paso") as T | null;
		if (p && validos.includes(p)) set(p);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);
}

/** Fecha para mostrar (literal, sin el corrimiento de zona horaria de `new Date`). */
export const fechaAR = (iso: string) => formatFecha(iso);

export function Campo({ label, icon: Icon, hint, children, className }: { label: string; icon?: React.ComponentType<{ className?: string }>; hint?: React.ReactNode; children: React.ReactNode; className?: string }) {
	return (
		<label className={cn("flex flex-col gap-1.5", className)}>
			<span className="flex items-center gap-1.5 text-sm font-semibold text-slate-700">
				{Icon && <Icon className="size-3.5 text-slate-400" />}
				{label}
			</span>
			{children}
			{hint && <span className="text-xs text-slate-500">{hint}</span>}
		</label>
	);
}

/** Input numérico que guarda null cuando queda vacío. */
export function Numero({ value, onChange, placeholder, step = "0.01", disabled, className, entero }: { value: number | null; onChange: (v: number | null) => void; placeholder?: string; step?: string; disabled?: boolean; className?: string; entero?: boolean }) {
	return (
		<input
			type="number"
			inputMode="decimal"
			step={step}
			value={value ?? ""}
			disabled={disabled}
			placeholder={placeholder}
			onChange={(e) => onChange(e.target.value ? (entero ? Number.parseInt(e.target.value) : Number.parseFloat(e.target.value)) : null)}
			className={cn(inputCls, "tabular-nums disabled:bg-slate-50 disabled:text-slate-500", className)}
		/>
	);
}

/** Fila etiqueta → monto del desglose. */
export function Fila({ label, value, sub, fuerte, hint }: { label: React.ReactNode; value: React.ReactNode; sub?: boolean; fuerte?: boolean; hint?: React.ReactNode }) {
	return (
		<div className={cn("flex items-baseline justify-between gap-3 border-b border-dashed border-slate-200 py-2 text-sm last:border-0", sub && "pl-4 text-[13px]", fuerte && "font-semibold text-slate-900")}>
			<span className={cn(sub ? "text-slate-500" : "text-slate-600", fuerte && "text-slate-900")}>
				{label}
				{hint && <span className="mt-0.5 block text-xs font-normal text-slate-500">{hint}</span>}
			</span>
			<span className="whitespace-nowrap font-semibold tabular-nums text-slate-900">{value}</span>
		</div>
	);
}

/** Barra de total destacada. */
export function Total({ label, value, tone = "teal", grande }: { label: React.ReactNode; value: number; tone?: Tone; grande?: boolean }) {
	return (
		<motion.div layout className={cn("mt-2 flex items-center justify-between gap-3 rounded-2xl px-4 font-bold ring-1 ring-inset", TONES[tone].chip, grande ? "py-3.5 text-base" : "py-2.5 text-sm")}>
			<span>{label}</span>
			<motion.span key={Math.round(value)} initial={{ opacity: 0.4, y: -4 }} animate={{ opacity: 1, y: 0 }} className="tabular-nums">
				{pesos(value)}
			</motion.span>
		</motion.div>
	);
}

/** Interruptor con texto, para "Activar 20%", multas, SAC. */
export function Interruptor({ checked, onChange, label, descripcion, extra }: { checked: boolean; onChange: (v: boolean) => void; label: React.ReactNode; descripcion?: React.ReactNode; extra?: React.ReactNode }) {
	return (
		<button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={cn("flex w-full items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition", checked ? "border-[#09A4B5]/40 bg-[#F0FAFB]" : "border-slate-200 bg-white hover:bg-slate-50")}>
			<span className="min-w-0 flex-1">
				<span className="block text-sm font-semibold text-slate-800">{label}</span>
				{descripcion && <span className="block text-xs text-slate-500">{descripcion}</span>}
			</span>
			{extra && <span className="text-sm font-semibold tabular-nums text-slate-900">{extra}</span>}
			<span className={cn("relative flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors", checked ? "bg-[#07808E]" : "bg-slate-300")}>
				<motion.span layout transition={{ type: "spring", stiffness: 600, damping: 34 }} className={cn("size-5 rounded-full bg-white shadow", checked && "ml-auto")} />
			</span>
		</button>
	);
}

export function Pasos({ atras, adelante }: { atras?: { label: string; onClick: () => void }; adelante?: { label: string; onClick: () => void } }) {
	return (
		<div className="flex items-center justify-between gap-3">
			{atras ? (
				<button type="button" onClick={atras.onClick} className={btn.secondary}>
					<ChevronLeft className="size-4" /> {atras.label}
				</button>
			) : (
				<span />
			)}
			{adelante && (
				<button type="button" onClick={adelante.onClick} className={btn.primary}>
					{adelante.label} <ChevronRight className="size-4" />
				</button>
			)}
		</div>
	);
}

/** Bloque ámbar de intereses a tasa anual (desglose por año). */
export function BloqueIntereses({ hasta, tasa, onTasa, filas, total, totalCon }: { hasta?: string; tasa: number; onTasa: (n: number) => void; filas: InteresFilaLike[]; total: number; totalCon: number }) {
	return (
		<motion.div initial={{ y: 8 }} animate={{ y: 0 }} className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
			<div className="mb-2 flex flex-wrap items-center justify-between gap-2">
				<h4 className="text-sm font-bold text-amber-900">
					Interés tasa anual {hasta && <span className="font-normal">{hasta === "hoy" ? "hasta hoy" : `hasta el ${hasta}`}</span>}
				</h4>
				<label className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
					<span className="sr-only">Tasa anual</span>
					<input type="number" step="0.1" min="0" value={tasa} onChange={(e) => onTasa(e.target.value ? Number.parseFloat(e.target.value) : 0)} className="h-9 w-20 rounded-lg border border-amber-200 bg-white px-2 text-right text-sm tabular-nums outline-none focus:ring-4 focus:ring-amber-200" />%
				</label>
			</div>
			{filas.map((f) => (
				<div key={f.año} className="flex justify-between border-b border-amber-200/70 py-1.5 text-xs">
					<span className="text-amber-800">
						{f.año} — {f.dias} días
					</span>
					<span className="font-semibold tabular-nums text-amber-900">{pesos(f.interesDelAño)}</span>
				</div>
			))}
			<div className="mt-2 flex justify-between rounded-xl bg-amber-100 px-3 py-2 text-sm font-bold text-amber-900">
				<span>Total intereses</span>
				<span className="tabular-nums">{pesos(total)}</span>
			</div>
			<div className="mt-1.5 flex justify-between rounded-xl bg-orange-100 px-3 py-2 text-sm font-bold text-orange-900">
				<span>Total con intereses</span>
				<span className="tabular-nums">{pesos(totalCon)}</span>
			</div>
		</motion.div>
	);
}

/** Buscador "Vincular causa" (opcional), con los datos del expediente elegido. */
export function VincularCausa({
	causas,
	causa,
	expediente,
	edad,
	incapacidad,
	onElegir,
	onQuitar,
}: {
	causas: CausaDemo[];
	causa: CausaDemo | null;
	expediente: ExpedienteDemo | null;
	edad?: number | null;
	incapacidad?: number | null;
	onElegir: (c: CausaDemo, f: ExpedienteDemo) => void;
	onQuitar: () => void;
}) {
	const [q, setQ] = useState("");
	const [abierto, setAbierto] = useState(false);
	const ref = useRef<HTMLDivElement>(null);
	useEffect(() => {
		const fuera = (e: MouseEvent) => {
			if (ref.current && !ref.current.contains(e.target as Node)) setAbierto(false);
		};
		document.addEventListener("mousedown", fuera);
		return () => document.removeEventListener("mousedown", fuera);
	}, []);
	const t = q.toLowerCase();
	const resultados = causas.filter((c) => c.customer.name.toLowerCase().includes(t) || c.files.some((f) => f.cuij.toLowerCase().includes(t)));

	return (
		<div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(16,41,58,0.04)]">
			<div className="mb-2.5 flex items-center gap-2">
				<Link2 className="size-4 text-[#07808E]" />
				<span className="text-sm font-semibold text-slate-800">Vincular causa</span>
				<Chip tone="slate" className="py-0.5 text-[10px]">opcional</Chip>
			</div>
			{causa && expediente ? (
				<motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-wrap items-center gap-2">
					<Chip tone="teal"><User className="size-3.5" />{causa.customer.name}</Chip>
					<Chip tone="slate"><FileText className="size-3.5" />{expediente.cuij || "Sin CUIJ"}</Chip>
					{expediente.accidentDate && <Chip tone="slate"><Calendar className="size-3.5" />{formatFecha(expediente.accidentDate)}</Chip>}
					{edad !== undefined && <Chip tone="slate"><Cake className="size-3.5" />{edad !== null ? `${edad} años` : "Sin edad"}</Chip>}
					{incapacidad !== undefined && <Chip tone="slate"><PercentCircle className="size-3.5" />{incapacidad !== null ? `${incapacidad}%` : "Sin %"}</Chip>}
					{CASOS_CON_FICHA.has(causa.id) && (
						<Link href={`/diseno/casos/${causa.id}`} className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-[#07707C] hover:bg-[#F0FAFB]">
							<FolderOpen className="size-3.5" /> Ver caso #{causa.id}
						</Link>
					)}
					<button type="button" onClick={onQuitar} aria-label="Desvincular causa" className={cn(btn.icon, "ml-auto size-9")}>
						<X className="size-4" />
					</button>
				</motion.div>
			) : (
				<div ref={ref} className="relative">
					<Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
					<input
						value={q}
						onChange={(e) => {
							setQ(e.target.value);
							setAbierto(true);
						}}
						onFocus={() => setAbierto(true)}
						placeholder="Buscar causa por nombre o CUIJ..."
						className={cn(inputCls, "h-11 pl-9")}
					/>
					<AnimatePresence>
						{abierto && q && (
							<motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="absolute top-full z-30 mt-2 max-h-72 w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
								{resultados.length === 0 ? (
									<p className="p-3 text-sm text-slate-500">Sin resultados</p>
								) : (
									resultados.map((c) => (
										<div key={c.id} className="rounded-xl p-1">
											<p className="px-2 pb-1 pt-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
												#{c.id} · {c.customer.name} <span className="font-medium normal-case">· {c.tipo}</span>
											</p>
											{c.files.map((f) => (
												<button key={f.id} type="button" onClick={() => { onElegir(c, f); setQ(""); setAbierto(false); }} className="flex w-full items-center justify-between gap-2 rounded-xl px-2 py-2 text-left text-sm hover:bg-[#F0FAFB]">
													<span className="font-mono text-xs text-slate-800">{f.cuij}</span>
													<span className="truncate text-xs text-slate-500">{f.juzgado}</span>
												</button>
											))}
										</div>
									))
								)}
							</motion.div>
						)}
					</AnimatePresence>
				</div>
			)}
		</div>
	);
}

/** Ventana modal centrada (portal a body). */
export function Modal({ open, onClose, title, description, children, ancho = "max-w-md" }: { open: boolean; onClose: () => void; title: string; description?: string; children: React.ReactNode; ancho?: string }) {
	const [montado, setMontado] = useState(false);
	useEffect(() => setMontado(true), []);
	useEffect(() => {
		if (!open) return;
		const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
		document.addEventListener("keydown", esc);
		return () => document.removeEventListener("keydown", esc);
	}, [open, onClose]);
	if (!montado) return null;
	return createPortal(
		<AnimatePresence>
			{open && (
				<div className="fixed inset-0 z-50 flex items-center justify-center p-4">
					<motion.button type="button" aria-label="Cerrar" onClick={onClose} className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
					<motion.div role="dialog" aria-label={title} initial={{ opacity: 0, scale: 0.95, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 12 }} transition={{ type: "spring", stiffness: 380, damping: 30 }} className={cn("relative max-h-[90vh] w-full overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl", ancho)}>
						<div className="mb-4 flex items-start justify-between gap-3">
							<div>
								<h2 className="text-lg font-bold text-slate-900">{title}</h2>
								{description && <p className="text-sm text-slate-500">{description}</p>}
							</div>
							<button type="button" onClick={onClose} aria-label="Cerrar" className={btn.icon}>
								<X className="size-5" />
							</button>
						</div>
						{children}
					</motion.div>
				</div>
			)}
		</AnimatePresence>,
		document.body,
	);
}
