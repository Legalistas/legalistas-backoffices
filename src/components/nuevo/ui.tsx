"use client";

/**
 * Kit visual del rediseño (/nuevo y /diseno). Todo lo que comparten las
 * pantallas nuevas vive acá: colores, tarjetas, chips, avatares, tabs
 * animados, encabezados y animaciones. No lo usa el backoffice actual.
 */
import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import { ArrowUpRight, CheckCircle2, Search } from "lucide-react";
import Link from "next/link";
import type React from "react";
import { createContext, useContext, useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

// ── Navegación: en modo demo los links de /admin van a /diseno ─────

const DEMO_RUTAS: Record<string, string> = {
	"/admin/dashboard": "/diseno",
	"/admin/calendar": "/diseno/agenda",
	"/admin/legal-cases": "/diseno/casos",
	"/admin/customers": "/diseno/clientes",
	"/admin/crm": "/diseno/embudo",
	"/admin/whatsapp": "/diseno/mensajes",
	"/admin/workspace": "/diseno/tareas",
	"/admin/workspace/teams": "/diseno/tareas/equipos",
	"/admin/tasks": "/diseno/tareas",
	"/admin/accounting": "/diseno/finanzas",
	"/admin/caja": "/diseno/finanzas",
	"/admin/teams": "/diseno/equipo",
	"/admin/representantes": "/diseno/equipo",
	"/admin/perfil": "/diseno/perfil",
	"/admin/profile": "/diseno/perfil",
};

const DemoContext = createContext(false);
export const DemoProvider = DemoContext.Provider;
export const useDemo = () => useContext(DemoContext);

/** Convierte una ruta de /admin en la equivalente del rediseño cuando estamos en demo. */
export function useTo() {
	const demo = useDemo();
	return (path: string) => toDemo(path, demo);
}

export function toDemo(path: string, demo: boolean) {
	{
		if (!demo || !path.startsWith("/admin")) return path;
		if (DEMO_RUTAS[path]) return DEMO_RUTAS[path];
		const caso = path.match(/^\/admin\/legal-cases\/(\d+)/);
		if (caso) return `/diseno/casos/${caso[1]}`;
		const proyecto = path.match(/^\/admin\/workspace\/projects\/(\d+)/);
		if (proyecto) return `/diseno/tareas/${proyecto[1]}`;
		if (path.startsWith("/admin/workspace")) return "/diseno/tareas";
		return `/diseno/pronto${path.replace(/^\/admin/, "")}`;
	}
}

// ── Animaciones ────────────────────────────────────────────────────

export const aparecer: Variants = {
	hidden: { opacity: 0, y: 16, scale: 0.98 },
	show: (i = 0) => ({
		opacity: 1,
		y: 0,
		scale: 1,
		transition: { delay: i * 0.05, duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
	}),
};

/** Contenedor que anima a sus hijos <Item> en cascada. */
export function Stagger({ children, className, as = "div" }: { children: React.ReactNode; className?: string; as?: "div" | "ul" | "ol" }) {
	const M = as === "ul" ? motion.ul : as === "ol" ? motion.ol : motion.div;
	return (
		<M
			className={className}
			initial="hidden"
			animate="show"
			variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05 } } }}
		>
			{children}
		</M>
	);
}

export function Item({ children, className, as = "div", ...rest }: { children: React.ReactNode; className?: string; as?: "div" | "li" } & Record<string, unknown>) {
	const M = as === "li" ? motion.li : motion.div;
	return (
		<M
			className={className}
			variants={{
				hidden: { opacity: 0, y: 12 },
				show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] as const } },
			}}
			{...rest}
		>
			{children}
		</M>
	);
}

/** Número que sube desde 0 al aparecer. */
export function CountUp({ value, format }: { value: number; format?: (n: number) => string }) {
	const reduce = useReducedMotion();
	const [n, setN] = useState(reduce ? value : 0);
	useEffect(() => {
		if (reduce) {
			setN(value);
			return;
		}
		let raf = 0;
		const t0 = performance.now();
		const tick = (t: number) => {
			const p = Math.min(1, (t - t0) / 900);
			setN(Math.round(value * (1 - (1 - p) ** 3)));
			if (p < 1) raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	}, [value, reduce]);
	return <>{format ? format(n) : n}</>;
}

// ── Colores ────────────────────────────────────────────────────────

export type Tone = "teal" | "rose" | "amber" | "violet" | "blue" | "emerald" | "slate";

export const TONES: Record<Tone, { chip: string; tile: string; soft: string; dot: string; card: string; text: string }> = {
	teal: { chip: "bg-[#E6F5F7] text-[#065F69] ring-[#BFE4E9]", tile: "bg-[#07808E] text-white", soft: "bg-[#E6F5F7] text-[#07808E]", dot: "bg-[#09A4B5]", card: "from-[#E6F5F7] to-white", text: "text-[#07707C]" },
	rose: { chip: "bg-rose-50 text-rose-800 ring-rose-200", tile: "bg-rose-600 text-white", soft: "bg-rose-100 text-rose-700", dot: "bg-rose-500", card: "from-rose-50 to-white", text: "text-rose-700" },
	amber: { chip: "bg-amber-50 text-amber-900 ring-amber-200", tile: "bg-amber-500 text-white", soft: "bg-amber-100 text-amber-700", dot: "bg-amber-500", card: "from-amber-50 to-white", text: "text-amber-800" },
	violet: { chip: "bg-violet-50 text-violet-800 ring-violet-200", tile: "bg-violet-600 text-white", soft: "bg-violet-100 text-violet-700", dot: "bg-violet-500", card: "from-violet-50 to-white", text: "text-violet-700" },
	blue: { chip: "bg-blue-50 text-blue-800 ring-blue-200", tile: "bg-blue-600 text-white", soft: "bg-blue-100 text-blue-700", dot: "bg-blue-500", card: "from-blue-50 to-white", text: "text-blue-700" },
	emerald: { chip: "bg-emerald-50 text-emerald-800 ring-emerald-200", tile: "bg-emerald-600 text-white", soft: "bg-emerald-100 text-emerald-700", dot: "bg-emerald-500", card: "from-emerald-50 to-white", text: "text-emerald-700" },
	slate: { chip: "bg-slate-100 text-slate-700 ring-slate-200", tile: "bg-slate-700 text-white", soft: "bg-slate-100 text-slate-600", dot: "bg-slate-400", card: "from-slate-50 to-white", text: "text-slate-600" },
};

const TONOS_AUTO: Tone[] = ["teal", "violet", "amber", "rose", "blue", "emerald"];
/** Color estable a partir de un texto (mismo texto → mismo color). */
export function toneFor(texto: string): Tone {
	let h = 0;
	for (const ch of texto) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
	return TONOS_AUTO[h % TONOS_AUTO.length];
}

// ── Botones (clases) ───────────────────────────────────────────────

export const btn = {
	primary:
		"inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-[#09A4B5] to-[#07707C] px-4 text-sm font-semibold text-white shadow-lg shadow-[#09A4B5]/25 transition hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0",
	secondary:
		"inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md active:translate-y-0",
	ghost: "inline-flex h-10 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900",
	icon: "inline-flex size-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900",
};

// ── Piezas ─────────────────────────────────────────────────────────

export function Card({
	children,
	className,
	index = 0,
	hover = false,
}: {
	children: React.ReactNode;
	className?: string;
	index?: number;
	hover?: boolean;
}) {
	return (
		<motion.section
			variants={aparecer}
			initial="hidden"
			animate="show"
			custom={index}
			whileHover={hover ? { y: -4 } : undefined}
			className={cn(
				"rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,41,58,0.04),0_8px_24px_-12px_rgba(16,41,58,0.12)]",
				hover && "transition-shadow hover:shadow-xl",
				className,
			)}
		>
			{children}
		</motion.section>
	);
}

export function CardTitle({
	icon: Icon,
	tone = "teal",
	children,
	action,
}: {
	icon?: React.ComponentType<{ className?: string }>;
	tone?: Tone;
	children: React.ReactNode;
	action?: React.ReactNode;
}) {
	return (
		<div className="mb-4 flex items-center justify-between gap-3">
			<h2 className="flex items-center gap-2.5 text-[17px] font-semibold text-slate-900">
				{Icon && (
					<span className={cn("flex size-8 items-center justify-center rounded-xl", TONES[tone].soft)}>
						<Icon className="size-[18px]" />
					</span>
				)}
				{children}
			</h2>
			{action}
		</div>
	);
}

export function Chip({ tone = "slate", children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
	return (
		<span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset", TONES[tone].chip, className)}>
			{children}
		</span>
	);
}

export function iniciales(nombre: string) {
	return nombre
		.replace(/^(Dr|Dra)\.\s*/i, "")
		.split(/[\s,]+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((p) => p[0]?.toUpperCase())
		.join("");
}

export function Avatar({ name, size = "md", online }: { name: string; size?: "sm" | "md" | "lg" | "xl"; online?: boolean }) {
	const sizes = { sm: "size-7 text-[11px]", md: "size-10 text-sm", lg: "size-12 text-base", xl: "size-16 text-xl" };
	return (
		<span className="relative inline-flex shrink-0">
			<span className={cn("flex items-center justify-center rounded-2xl font-bold", TONES[toneFor(name)].soft, sizes[size])}>{iniciales(name)}</span>
			{online !== undefined && (
				<span className={cn("absolute -bottom-0.5 -right-0.5 size-3 rounded-full ring-2 ring-white", online ? "bg-emerald-500" : "bg-slate-300")} />
			)}
		</span>
	);
}

export function PageHeader({
	eyebrow,
	title,
	description,
	actions,
	icon: Icon,
	tone = "teal",
}: {
	eyebrow?: string;
	title: string;
	description?: React.ReactNode;
	actions?: React.ReactNode;
	icon?: React.ComponentType<{ className?: string; strokeWidth?: number }>;
	tone?: Tone;
}) {
	return (
		<motion.header variants={aparecer} initial="hidden" animate="show" className="flex flex-wrap items-end justify-between gap-4">
			<div className="flex items-center gap-4">
				{Icon && (
					<motion.span
						initial={{ rotate: -12, scale: 0.6, opacity: 0 }}
						animate={{ rotate: 0, scale: 1, opacity: 1 }}
						transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.05 }}
						className={cn("hidden size-14 items-center justify-center rounded-2xl shadow-lg sm:flex", TONES[tone].tile)}
					>
						<Icon className="size-7" strokeWidth={1.8} />
					</motion.span>
				)}
				<div>
					{eyebrow && <p className={cn("text-sm font-semibold", TONES[tone].text)}>{eyebrow}</p>}
					<h1 className="text-3xl font-bold tracking-tight text-slate-900">{title}</h1>
					{description && <p className="mt-1 text-[15px] text-slate-600">{description}</p>}
				</div>
			</div>
			{actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
		</motion.header>
	);
}

export function StatCard({
	label,
	value,
	icon: Icon,
	tone = "teal",
	href,
	index = 0,
	format,
	hint,
}: {
	label: string;
	value: number;
	icon: React.ComponentType<{ className?: string }>;
	tone?: Tone;
	href?: string;
	index?: number;
	format?: (n: number) => string;
	hint?: React.ReactNode;
}) {
	const to = useTo();
	const body = (
		<>
			<div className="flex items-start justify-between">
				<span className={cn("flex size-11 items-center justify-center rounded-2xl shadow-sm", TONES[tone].tile)}>
					<Icon className="size-5" />
				</span>
				{href && <ArrowUpRight className="size-5 text-slate-400 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-slate-700" />}
			</div>
			<div>
				<span className="block text-3xl font-bold tabular-nums tracking-tight text-slate-900 md:text-4xl">
					<CountUp value={value} format={format} />
				</span>
				<span className="mt-1 block text-sm font-medium text-slate-600">{label}</span>
				{hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
			</div>
		</>
	);
	const cls = cn(
		"group flex h-full flex-col gap-4 rounded-3xl border border-slate-200/80 bg-gradient-to-br p-4 shadow-[0_1px_2px_rgba(16,41,58,0.04)] transition duration-200 hover:-translate-y-1 hover:shadow-lg md:p-5",
		TONES[tone].card,
	);
	return (
		<motion.div variants={aparecer} initial="hidden" animate="show" custom={index}>
			{href ? (
				<Link href={to(href)} className={cls}>
					{body}
				</Link>
			) : (
				<div className={cls}>{body}</div>
			)}
		</motion.div>
	);
}

/** Pestañas con una píldora que se desliza entre opciones. */
export function Tabs<T extends string>({
	value,
	onChange,
	options,
}: {
	value: T;
	onChange: (v: T) => void;
	options: { value: T; label: string; count?: number }[];
}) {
	const id = useId();
	return (
		<div role="tablist" className="inline-flex flex-wrap items-center gap-1 rounded-2xl bg-slate-100/80 p-1">
			{options.map((o) => {
				const active = o.value === value;
				return (
					<button
						key={o.value}
						type="button"
						role="tab"
						aria-selected={active}
						onClick={() => onChange(o.value)}
						className={cn("relative h-9 rounded-xl px-4 text-sm font-semibold transition-colors", active ? "text-[#065F69]" : "text-slate-600 hover:text-slate-900")}
					>
						{active && (
							<motion.span
								layoutId={`tab-${id}`}
								className="absolute inset-0 rounded-xl bg-white shadow-sm"
								transition={{ type: "spring", stiffness: 420, damping: 34 }}
							/>
						)}
						<span className="relative flex items-center gap-1.5">
							{o.label}
							{o.count !== undefined && (
								<span className={cn("rounded-full px-1.5 text-xs", active ? "bg-[#E6F5F7] text-[#065F69]" : "bg-slate-200 text-slate-600")}>{o.count}</span>
							)}
						</span>
					</button>
				);
			})}
		</div>
	);
}

export function SearchInput({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
	return (
		<label className={cn("group flex h-11 items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 shadow-sm transition focus-within:border-[#09A4B5] focus-within:ring-4 focus-within:ring-[#09A4B5]/15", className)}>
			<Search className="size-[18px] text-slate-400 transition group-focus-within:text-[#07808E]" />
			<span className="sr-only">{placeholder}</span>
			<input
				value={value}
				onChange={(e) => onChange(e.target.value)}
				placeholder={placeholder}
				className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
			/>
		</label>
	);
}

export function EmptyState({ text, icon: Icon = CheckCircle2 }: { text: string; icon?: React.ComponentType<{ className?: string }> }) {
	return (
		<motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center gap-2 rounded-2xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-600">
			<span className="flex size-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
				<Icon className="size-5" />
			</span>
			{text}
		</motion.div>
	);
}

/** Barra de progreso que se llena con animación. */
export function Progress({ value, tone = "teal", className }: { value: number; tone?: Tone; className?: string }) {
	return (
		<div className={cn("h-2 overflow-hidden rounded-full bg-slate-200", className)}>
			<motion.div
				className={cn("h-full rounded-full", tone === "teal" ? "bg-gradient-to-r from-[#09A4B5] to-emerald-500" : TONES[tone].dot)}
				initial={{ width: 0 }}
				animate={{ width: `${Math.max(0, Math.min(100, value))}%` }}
				transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
			/>
		</div>
	);
}

/** Panel lateral deslizable (para detalles rápidos sin cambiar de pantalla). */
export function Drawer({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
	const [montado, setMontado] = useState(false);
	useEffect(() => setMontado(true), []);
	if (!montado) return null;
	// Portal a body: así el panel ocupa la pantalla aunque algún contenedor tenga transform.
	return createPortal(
		<AnimatePresence>
			{open && (
				<div data-nuevo="" className="fixed inset-0 z-50">
					<motion.button
						type="button"
						aria-label="Cerrar"
						className="absolute inset-0 bg-slate-900/30 backdrop-blur-[2px]"
						onClick={onClose}
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
					/>
					<motion.aside
						role="dialog"
						aria-label={title}
						className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col overflow-y-auto bg-white p-6 shadow-2xl"
						initial={{ x: "100%" }}
						animate={{ x: 0 }}
						exit={{ x: "100%" }}
						transition={{ type: "spring", stiffness: 320, damping: 34 }}
					>
						{children}
					</motion.aside>
				</div>
			)}
		</AnimatePresence>,
		document.body,
	);
}

/** Logo de WhatsApp (relleno, toma el color del texto). Para todo lo que abre o representa WhatsApp. */
export function WhatsAppIcon({ className, strokeWidth: _sw, ...rest }: { className?: string; strokeWidth?: number } & React.SVGProps<SVGSVGElement>) {
	return (
		<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={cn("size-5", className)} {...rest}>
			<path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
		</svg>
	);
}

/**
 * Decoración de los encabezados grandes (hero): anillos que giran y el ícono
 * de la sección centrado dentro del círculo, siempre alineado.
 */
export function HeroDecor({ icon: Icon, className }: { icon: React.ComponentType<{ className?: string; strokeWidth?: number }>; className?: string }) {
	const reduce = useReducedMotion();
	return (
		<div aria-hidden="true" className={cn("pointer-events-none absolute -right-10 top-1/2 hidden size-72 -translate-y-1/2 md:block", className)}>
			<motion.svg className="absolute inset-0 size-full text-white/10" viewBox="0 0 200 200" fill="none" animate={reduce ? undefined : { rotate: 360 }} transition={{ duration: 60, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}>
				<circle cx="100" cy="100" r="98" stroke="currentColor" strokeWidth="2" />
				<circle cx="100" cy="100" r="70" stroke="currentColor" strokeWidth="2" />
				<circle cx="100" cy="2" r="6" fill="currentColor" />
			</motion.svg>
			<div className="absolute inset-0 grid place-items-center">
				<motion.span
					className="grid size-[42%] place-items-center rounded-full bg-white/10 text-white/30"
					animate={reduce ? undefined : { y: [0, -6, 0] }}
					transition={{ duration: 6, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
				>
					<Icon className="size-[52%]" strokeWidth={1.4} />
				</motion.span>
			</div>
		</div>
	);
}
