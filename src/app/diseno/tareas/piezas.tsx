"use client";

// Piezas chicas de la demo de Tareas: popovers y menús (con portal a body),
// modales, confirmación, selectores de personas / fecha / prioridad, ícono y
// color de proyecto, y el círculo de completar.
import { AnimatePresence, motion } from "framer-motion";
import {
	BarChart3,
	Briefcase,
	Building2,
	Calculator,
	CalendarDays,
	Check,
	ChevronLeft,
	ChevronRight,
	Code,
	FileText,
	Flag,
	Folder,
	Gavel,
	Handshake,
	Heart,
	KanbanSquare,
	Laptop,
	Lightbulb,
	type LucideIcon,
	Mail,
	Megaphone,
	Rocket,
	Scale,
	Search,
	Shield,
	Star,
	Target,
	Users,
	Wallet,
	X,
} from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Avatar, btn } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { dayKey, type Persona, type Prioridad, PRIORITY_LABEL, PROJECT_COLORS, todayKey } from "./datos";

// ── Portal seguro (solo en el cliente) ─────────────────────────────

function useMontado() {
	const [m, setM] = useState(false);
	useEffect(() => setM(true), []);
	return m;
}

// ── Popover anclado ────────────────────────────────────────────────

interface PopEntrada {
	id: string;
	contiene: (n: Node) => boolean;
	cerrar: () => void;
}
const pila: PopEntrada[] = [];
let escuchando = false;
function escuchar() {
	if (escuchando || typeof window === "undefined") return;
	escuchando = true;
	document.addEventListener(
		"mousedown",
		(e) => {
			const target = e.target as Node;
			for (let i = pila.length - 1; i >= 0; i--) {
				if (pila[i].contiene(target)) break;
				pila[i].cerrar();
			}
		},
		true,
	);
	document.addEventListener("keydown", (e) => {
		if (e.key === "Escape" && pila.length) {
			e.stopPropagation();
			pila[pila.length - 1].cerrar();
		}
	});
}

export function Pop({
	button,
	label,
	className,
	children,
	align = "start",
	width,
	open: abiertoProp,
	onOpenChange,
	title,
	disabled,
	pressed,
}: {
	button: React.ReactNode;
	label?: string;
	className?: string;
	children: React.ReactNode | ((cerrar: () => void) => React.ReactNode);
	align?: "start" | "end";
	width?: number;
	open?: boolean;
	onOpenChange?: (o: boolean) => void;
	title?: string;
	disabled?: boolean;
	pressed?: boolean;
}) {
	const id = useId();
	const [abiertoInterno, setAbiertoInterno] = useState(false);
	const abierto = abiertoProp ?? abiertoInterno;
	const setAbierto = useCallback(
		(o: boolean) => {
			setAbiertoInterno(o);
			onOpenChange?.(o);
		},
		[onOpenChange],
	);
	const ancla = useRef<HTMLButtonElement>(null);
	const caja = useRef<HTMLDivElement>(null);
	const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
	const montado = useMontado();

	const ubicar = useCallback(() => {
		const a = ancla.current?.getBoundingClientRect();
		const c = caja.current;
		if (!a || !c) return;
		const w = c.offsetWidth;
		const h = c.offsetHeight;
		let left = align === "end" ? a.right - w : a.left;
		left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
		let top = a.bottom + 6;
		if (top + h > window.innerHeight - 8 && a.top - h - 6 > 8) top = a.top - h - 6;
		setPos({ top, left });
	}, [align]);

	useLayoutEffect(() => {
		if (!abierto) {
			setPos(null);
			return;
		}
		ubicar();
		const ro = new ResizeObserver(ubicar);
		if (caja.current) ro.observe(caja.current);
		window.addEventListener("resize", ubicar);
		window.addEventListener("scroll", ubicar, true);
		return () => {
			ro.disconnect();
			window.removeEventListener("resize", ubicar);
			window.removeEventListener("scroll", ubicar, true);
		};
	}, [abierto, ubicar]);

	useEffect(() => {
		if (!abierto) return;
		escuchar();
		const entrada: PopEntrada = {
			id,
			contiene: (n) => !!(ancla.current?.contains(n) || caja.current?.contains(n)),
			cerrar: () => setAbierto(false),
		};
		pila.push(entrada);
		return () => {
			const i = pila.findIndex((p) => p.id === id);
			if (i >= 0) pila.splice(i, 1);
		};
	}, [abierto, id, setAbierto]);

	const cerrar = () => setAbierto(false);

	return (
		<>
			<button
				ref={ancla}
				type="button"
				aria-label={label}
				title={title}
				aria-expanded={abierto}
				aria-pressed={pressed}
				data-state={abierto ? "open" : "closed"}
				disabled={disabled}
				onPointerDown={(e) => e.stopPropagation()}
				onClick={(e) => {
					e.stopPropagation();
					setAbierto(!abierto);
				}}
				className={className}
			>
				{button}
			</button>
			{montado &&
				createPortal(
					<AnimatePresence>
						{abierto && (
							<motion.div
								ref={caja}
								data-pop
								role="dialog"
								initial={{ opacity: 0, y: -4, scale: 0.97 }}
								animate={{ opacity: pos ? 1 : 0, y: 0, scale: 1 }}
								exit={{ opacity: 0, y: -4, scale: 0.97 }}
								transition={{ type: "spring", stiffness: 520, damping: 34 }}
								style={{ position: "fixed", top: pos?.top ?? -9999, left: pos?.left ?? -9999, width }}
								className="z-[80] max-h-[80vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 text-slate-800 shadow-xl shadow-slate-900/10 [scrollbar-width:thin]"
								onClick={(e) => e.stopPropagation()}
								onPointerDown={(e) => e.stopPropagation()}
								onKeyDown={(e) => e.stopPropagation()}
							>
								{typeof children === "function" ? children(cerrar) : children}
							</motion.div>
						)}
					</AnimatePresence>,
					document.body,
				)}
		</>
	);
}

export function MenuItem({
	icon: Icon,
	children,
	onClick,
	danger,
	checked,
	hint,
}: {
	icon?: React.ComponentType<{ className?: string }>;
	children: React.ReactNode;
	onClick: () => void;
	danger?: boolean;
	checked?: boolean;
	hint?: React.ReactNode;
}) {
	return (
		<button
			type="button"
			role="menuitem"
			onClick={onClick}
			className={cn(
				"flex min-h-9 w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-sm transition-colors",
				danger ? "text-rose-700 hover:bg-rose-50" : "text-slate-700 hover:bg-slate-100 hover:text-slate-900",
			)}
		>
			{Icon && <Icon className={cn("size-4 shrink-0", danger ? "text-rose-600" : "text-slate-500")} />}
			<span className="min-w-0 flex-1">{children}</span>
			{hint}
			{checked !== undefined && <Check className={cn("size-4 shrink-0 text-[#07808E]", checked ? "opacity-100" : "opacity-0")} />}
		</button>
	);
}

/** Grupo plegable dentro de un menú (hace las veces de submenú). */
export function MenuGroup({ icon: Icon, label, children }: { icon?: React.ComponentType<{ className?: string }>; label: string; children: React.ReactNode }) {
	const [open, setOpen] = useState(false);
	return (
		<div>
			<button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-9 w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-sm text-slate-700 hover:bg-slate-100">
				{Icon && <Icon className="size-4 shrink-0 text-slate-500" />}
				<span className="flex-1">{label}</span>
				<ChevronRight className={cn("size-4 text-slate-400 transition-transform", open && "rotate-90")} />
			</button>
			<AnimatePresence initial={false}>
				{open && (
					<motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden pl-6">
						{children}
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}

export const MenuSep = () => <div className="my-1 h-px bg-slate-100" />;

// ── Modal ──────────────────────────────────────────────────────────

export function Modal({
	open,
	onClose,
	title,
	description,
	children,
	className,
}: {
	open: boolean;
	onClose: () => void;
	title: string;
	description?: React.ReactNode;
	children: React.ReactNode;
	className?: string;
}) {
	const montado = useMontado();
	useEffect(() => {
		if (!open) return;
		const onKey = (e: KeyboardEvent) => e.key === "Escape" && !pila.length && onClose();
		document.addEventListener("keydown", onKey);
		return () => document.removeEventListener("keydown", onKey);
	}, [open, onClose]);
	if (!montado) return null;
	return createPortal(
		<AnimatePresence>
			{open && (
				<div className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto p-4 sm:items-center">
					<motion.button type="button" aria-label="Cerrar" className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
					<motion.div
						role="dialog"
						aria-modal
						aria-label={title}
						initial={{ opacity: 0, y: 20, scale: 0.96 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: 12, scale: 0.97 }}
						transition={{ type: "spring", stiffness: 380, damping: 32 }}
						className={cn("relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl", className)}
					>
						<button type="button" aria-label="Cerrar" onClick={onClose} className={cn(btn.icon, "absolute right-3 top-3 size-9")}>
							<X className="size-4" />
						</button>
						<h2 className="pr-8 text-xl font-bold tracking-tight text-slate-900">{title}</h2>
						{description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
						<div className="mt-5">{children}</div>
					</motion.div>
				</div>
			)}
		</AnimatePresence>,
		document.body,
	);
}

/** Confirmación con promesa, como useConfirm del original. */
export function useConfirm() {
	const [pedido, setPedido] = useState<{ title: string; description: string; confirmLabel: string; resolve: (ok: boolean) => void } | null>(null);
	const confirm = (o: { title: string; description: string; confirmLabel: string }) => new Promise<boolean>((resolve) => setPedido({ ...o, resolve }));
	const cerrar = (ok: boolean) => {
		pedido?.resolve(ok);
		setPedido(null);
	};
	const dialog = (
		<Modal open={!!pedido} onClose={() => cerrar(false)} title={pedido?.title ?? ""} description={pedido?.description}>
			<div className="flex justify-end gap-2">
				<button type="button" className={btn.secondary} onClick={() => cerrar(false)}>
					Cancelar
				</button>
				<button type="button" className="inline-flex h-11 items-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white shadow-lg shadow-rose-600/20 transition hover:bg-rose-700" onClick={() => cerrar(true)}>
					{pedido?.confirmLabel}
				</button>
			</div>
		</Modal>
	);
	return { confirm, dialog };
}

// ── Formularios ────────────────────────────────────────────────────

export const inputCls =
	"h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-[#09A4B5] focus:ring-4 focus:ring-[#09A4B5]/15";

export function Campo({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
	return (
		<div className="space-y-1.5">
			<label htmlFor={htmlFor} className="text-sm font-semibold text-slate-700">
				{label}
			</label>
			{children}
		</div>
	);
}

export function Selector<T extends string>({ value, onChange, options, className, id, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; className?: string; id?: string; label?: string }) {
	return (
		<select id={id} aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)} className={cn(inputCls, "cursor-pointer pr-8", className)}>
			{options.map((o) => (
				<option key={o.value} value={o.value}>
					{o.label}
				</option>
			))}
		</select>
	);
}

// ── Proyecto: ícono y color ────────────────────────────────────────

export const PROJECT_ICONS: Record<string, { icon: LucideIcon; label: string }> = {
	board: { icon: KanbanSquare, label: "Tablero" },
	scale: { icon: Scale, label: "Balanza" },
	gavel: { icon: Gavel, label: "Martillo" },
	file: { icon: FileText, label: "Documento" },
	folder: { icon: Folder, label: "Carpeta" },
	briefcase: { icon: Briefcase, label: "Maletín" },
	handshake: { icon: Handshake, label: "Acuerdo" },
	users: { icon: Users, label: "Personas" },
	megaphone: { icon: Megaphone, label: "Megáfono" },
	target: { icon: Target, label: "Objetivo" },
	chart: { icon: BarChart3, label: "Gráfico" },
	wallet: { icon: Wallet, label: "Billetera" },
	calculator: { icon: Calculator, label: "Calculadora" },
	laptop: { icon: Laptop, label: "Computadora" },
	code: { icon: Code, label: "Código" },
	rocket: { icon: Rocket, label: "Cohete" },
	calendar: { icon: CalendarDays, label: "Calendario" },
	mail: { icon: Mail, label: "Correo" },
	building: { icon: Building2, label: "Edificio" },
	shield: { icon: Shield, label: "Escudo" },
	lightbulb: { icon: Lightbulb, label: "Idea" },
	flag: { icon: Flag, label: "Bandera" },
	star: { icon: Star, label: "Estrella" },
	heart: { icon: Heart, label: "Corazón" },
};

export function ProjectIcon({ icon, className }: { icon: string | null | undefined; className?: string }) {
	const Icon = PROJECT_ICONS[icon ?? ""]?.icon ?? KanbanSquare;
	return <Icon className={className} aria-hidden />;
}

export function ProjectBadge({ color, icon, size = "md" }: { color: string; icon: string; size?: "sm" | "md" | "lg" }) {
	const s = { sm: "size-6 rounded-md [&>svg]:size-3.5", md: "size-9 rounded-xl [&>svg]:size-[18px]", lg: "size-12 rounded-2xl [&>svg]:size-6" }[size];
	return (
		<span className={cn("grid shrink-0 place-items-center text-white shadow-[0_2px_6px_-2px_rgba(15,23,42,0.35)]", s)} style={{ backgroundColor: color }} aria-hidden>
			<ProjectIcon icon={icon} />
		</span>
	);
}

export function ProjectLookPicker({ color, icon, onColor, onIcon }: { color: string; icon: string; onColor: (c: string) => void; onIcon: (i: string) => void }) {
	return (
		<>
			<fieldset className="space-y-1.5">
				<legend className="text-sm font-semibold text-slate-700">Color</legend>
				<div className="flex flex-wrap gap-2">
					{PROJECT_COLORS.map((c) => (
						<motion.button
							key={c}
							type="button"
							whileHover={{ y: -2 }}
							whileTap={{ scale: 0.9 }}
							onClick={() => onColor(c)}
							aria-label={`Color ${c}`}
							aria-pressed={color === c}
							className={cn("grid size-9 place-items-center rounded-xl text-white ring-offset-2", color === c && "ring-2 ring-slate-900")}
							style={{ backgroundColor: c }}
						>
							{color === c && <Check className="size-4" strokeWidth={3} />}
						</motion.button>
					))}
				</div>
			</fieldset>
			<fieldset className="space-y-1.5">
				<legend className="text-sm font-semibold text-slate-700">Ícono</legend>
				<div className="grid grid-cols-8 gap-1.5">
					{Object.entries(PROJECT_ICONS).map(([key, { icon: Icon, label }]) => (
						<button
							key={key}
							type="button"
							onClick={() => onIcon(key)}
							aria-label={label}
							title={label}
							aria-pressed={icon === key}
							className={cn("grid aspect-square place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900", icon === key && "text-white shadow-md hover:text-white")}
							style={icon === key ? { backgroundColor: color } : undefined}
						>
							<Icon className="size-4" />
						</button>
					))}
				</div>
			</fieldset>
		</>
	);
}

// ── Completar ──────────────────────────────────────────────────────

export function CompleteToggle({ done, onClick, label, size = "md" }: { done: boolean; onClick: (e: React.MouseEvent) => void; label: string; size?: "sm" | "md" }) {
	return (
		<motion.button
			type="button"
			aria-label={label}
			title={label}
			aria-pressed={done}
			onPointerDown={(e) => e.stopPropagation()}
			onClick={onClick}
			whileTap={{ scale: 0.8 }}
			animate={{ backgroundColor: done ? "#10b981" : "rgba(255,255,255,0)", borderColor: done ? "#10b981" : "#94a3b8" }}
			className={cn("group/ct grid shrink-0 place-items-center rounded-full border-[1.5px]", size === "md" ? "size-[18px]" : "size-4")}
		>
			<Check className={cn("size-3 transition", done ? "text-white" : "text-slate-400 opacity-0 group-hover/ct:opacity-100")} strokeWidth={3} />
		</motion.button>
	);
}

// ── Personas ───────────────────────────────────────────────────────

export function AvatarStack({ names, max = 4 }: { names: string[]; max?: number }) {
	const vis = names.slice(0, max);
	const resto = names.length - vis.length;
	return (
		<span className="flex items-center -space-x-2">
			{vis.map((n) => (
				<span key={n} className="rounded-2xl ring-2 ring-white" title={n}>
					<Avatar name={n} size="sm" />
				</span>
			))}
			{resto > 0 && <span className="grid size-7 place-items-center rounded-2xl bg-slate-100 text-[11px] font-bold text-slate-600 ring-2 ring-white">+{resto}</span>}
		</span>
	);
}

export function PeopleList({ people, selected, onPick, withNone }: { people: Persona[]; selected: number[]; onPick: (id: number) => void; withNone?: boolean }) {
	const [q, setQ] = useState("");
	const opciones = [...(withNone ? [{ id: 0, name: "Sin asignar", puesto: "" }] : []), ...people].filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase()));
	return (
		<div className="w-64">
			<label className="flex items-center gap-2 border-b border-slate-100 px-2.5 pb-2 pt-1">
				<Search className="size-4 text-slate-400" />
				<span className="sr-only">Buscar persona</span>
				<input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar persona..." className="h-8 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400" />
			</label>
			<ul className="max-h-64 overflow-y-auto pt-1 [scrollbar-width:thin]">
				{opciones.length === 0 && <li className="px-3 py-4 text-center text-sm text-slate-500">Nadie con ese nombre.</li>}
				{opciones.map((p) => (
					<li key={p.id}>
						<button type="button" onClick={() => onPick(p.id)} className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-sm hover:bg-slate-100">
							{p.id === 0 ? <span className="grid size-7 place-items-center rounded-2xl border border-dashed border-slate-300 text-slate-400">–</span> : <Avatar name={p.name} size="sm" />}
							<span className="min-w-0 flex-1 truncate">{p.name}</span>
							<Check className={cn("size-4 text-[#07808E]", selected.includes(p.id) ? "opacity-100" : "opacity-0")} />
						</button>
					</li>
				))}
			</ul>
		</div>
	);
}

// ── Fecha ──────────────────────────────────────────────────────────

const DIAS = ["L", "M", "M", "J", "V", "S", "D"];

export function DueCalendar({ value, onPick }: { value: string | null; onPick: (d: string | null) => void }) {
	const base = value ? new Date(`${value}T12:00:00`) : new Date();
	const [mes, setMes] = useState(new Date(base.getFullYear(), base.getMonth(), 1));
	const primero = (mes.getDay() + 6) % 7;
	const diasMes = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate();
	const celdas = [...Array(primero).fill(null), ...Array.from({ length: diasMes }, (_, i) => new Date(mes.getFullYear(), mes.getMonth(), i + 1))];
	const hoy = todayKey();
	const atajo = (n: number) => {
		const d = new Date();
		d.setDate(d.getDate() + n);
		return dayKey(d);
	};
	const lunes = () => {
		const d = new Date();
		d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7));
		return dayKey(d);
	};
	return (
		<div className="w-72 p-1.5">
			<div className="mb-2 flex flex-wrap gap-1">
				{[
					["Hoy", atajo(0)],
					["Mañana", atajo(1)],
					["El lunes", lunes()],
					["En una semana", atajo(7)],
				].map(([l, d]) => (
					<button key={l} type="button" onClick={() => onPick(d)} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-[#E6F5F7] hover:text-[#065F69]">
						{l}
					</button>
				))}
			</div>
			<div className="flex items-center justify-between px-1 pb-1">
				<button type="button" aria-label="Mes anterior" className={cn(btn.icon, "size-8")} onClick={() => setMes(new Date(mes.getFullYear(), mes.getMonth() - 1, 1))}>
					<ChevronLeft className="size-4" />
				</button>
				<span className="text-sm font-semibold capitalize text-slate-800">{mes.toLocaleDateString("es-AR", { month: "long", year: "numeric" })}</span>
				<button type="button" aria-label="Mes siguiente" className={cn(btn.icon, "size-8")} onClick={() => setMes(new Date(mes.getFullYear(), mes.getMonth() + 1, 1))}>
					<ChevronRight className="size-4" />
				</button>
			</div>
			<div className="grid grid-cols-7 gap-0.5 text-center">
				{DIAS.map((d, i) => (
					<span key={`${d}${i}`} className="py-1 text-[11px] font-semibold text-slate-400">
						{d}
					</span>
				))}
				{celdas.map((d, i) => {
					if (!d) return <span key={`v${i}`} />;
					const k = dayKey(d);
					const sel = k === value;
					return (
						<button
							key={k}
							type="button"
							onClick={() => onPick(k)}
							className={cn(
								"grid aspect-square place-items-center rounded-lg text-sm tabular-nums transition",
								sel ? "bg-[#07808E] font-bold text-white" : k === hoy ? "font-bold text-[#07808E] ring-1 ring-inset ring-[#09A4B5]/40 hover:bg-[#E6F5F7]" : k < hoy ? "text-slate-400 hover:bg-slate-100" : "text-slate-700 hover:bg-slate-100",
							)}
						>
							{d.getDate()}
						</button>
					);
				})}
			</div>
			{value && (
				<button type="button" onClick={() => onPick(null)} className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-sm text-slate-600 hover:bg-slate-100">
					<X className="size-4" /> Quitar la fecha
				</button>
			)}
		</div>
	);
}

// ── Prioridad ──────────────────────────────────────────────────────

export const PRIORITY_STYLE: Record<Prioridad, string> = {
	LOW: "bg-slate-100 text-slate-700",
	MEDIUM: "bg-blue-50 text-blue-800",
	HIGH: "bg-amber-100 text-amber-900",
	URGENT: "bg-rose-100 text-rose-800",
};

export function PriorityList({ value, onPick }: { value: Prioridad; onPick: (p: Prioridad) => void }) {
	return (
		<ul className="w-48">
			{(["URGENT", "HIGH", "MEDIUM", "LOW"] as Prioridad[]).map((p) => (
				<li key={p}>
					<MenuItem onClick={() => onPick(p)} checked={value === p}>
						<span className={cn("rounded-md px-2 py-0.5 text-xs font-semibold", PRIORITY_STYLE[p])}>{PRIORITY_LABEL[p]}</span>
					</MenuItem>
				</li>
			))}
		</ul>
	);
}
