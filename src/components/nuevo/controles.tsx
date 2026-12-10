"use client";

/** Controles compartidos del rediseño: popover, listas de selección, switch, segmentado y casilla. */
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";
import type React from "react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** Botón que abre un panel flotante. Cierra con Escape o clic afuera. */
export function Popover({
	label,
	icon: Icon,
	count,
	active,
	align = "left",
	children,
	className,
	panelClassName,
	buttonClassName,
	hideChevron,
	ariaLabel,
	disabled,
	title,
}: {
	label: React.ReactNode;
	icon?: React.ComponentType<{ className?: string }>;
	count?: number;
	active?: boolean;
	align?: "left" | "right";
	children: React.ReactNode | ((cerrar: () => void) => React.ReactNode);
	className?: string;
	panelClassName?: string;
	buttonClassName?: string;
	hideChevron?: boolean;
	ariaLabel?: string;
	disabled?: boolean;
	title?: string;
}) {
	const [open, setOpen] = useState(false);
	const ref = useRef<HTMLDivElement>(null);
	const id = useId();
	useEffect(() => {
		if (!open) return;
		const fuera = (e: MouseEvent) => {
			if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
		};
		const esc = (e: KeyboardEvent) => {
			if (e.key === "Escape") setOpen(false);
		};
		document.addEventListener("mousedown", fuera);
		document.addEventListener("keydown", esc);
		return () => {
			document.removeEventListener("mousedown", fuera);
			document.removeEventListener("keydown", esc);
		};
	}, [open]);
	const cerrar = () => setOpen(false);
	return (
		<div ref={ref} className={cn("relative", className)}>
			<button
				type="button"
				aria-expanded={open}
				aria-controls={id}
				aria-label={ariaLabel}
				disabled={disabled}
				title={title}
				onClick={() => setOpen((o) => !o)}
				className={cn(
					"inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-xl border px-3 text-sm font-semibold shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50",
					active ? "border-[#09A4B5] bg-[#E6F5F7] text-[#065F69]" : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50",
					buttonClassName,
				)}
			>
				{Icon && <Icon className="size-4" />}
				{label}
				{!!count && (
					<motion.span key={count} initial={{ scale: 0.4 }} animate={{ scale: 1 }} className="rounded-full bg-[#07808E] px-1.5 text-xs text-white">
						{count}
					</motion.span>
				)}
				{!hideChevron && <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />}
			</button>
			<AnimatePresence>
				{open && (
					<motion.div
						id={id}
						initial={{ opacity: 0, y: -6, scale: 0.97 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: -6, scale: 0.97 }}
						transition={{ type: "spring", stiffness: 420, damping: 32 }}
						className={cn(
							"absolute top-full z-40 mt-2 w-72 origin-top rounded-2xl border border-slate-200 bg-white/95 p-1.5 shadow-[0_24px_60px_-16px_rgba(16,41,58,0.28),0_0_48px_-24px_rgba(9,164,181,0.55)] backdrop-blur-xl",
							align === "right" ? "right-0" : "left-0",
							panelClassName,
						)}
					>
						{typeof children === "function" ? children(cerrar) : children}
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}

/** Lista con casillas (selección múltiple) o radios (una sola). */
export function ListaOpciones<T extends string | number>({
	options,
	value,
	onChange,
	multiple,
	label,
	limpiar = "Limpiar selección",
	todos,
}: {
	options: { value: T; label: string; hint?: React.ReactNode; dot?: string; icon?: React.ComponentType<{ className?: string }> }[];
	value: T[];
	onChange: (v: T[]) => void;
	multiple?: boolean;
	label: string;
	limpiar?: string;
	/** Texto de la opción "todos" (solo selección simple). */
	todos?: string;
}) {
	const toggle = (v: T) => {
		if (multiple) onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
		else onChange(value.includes(v) ? [] : [v]);
	};
	return (
		<div role="group" aria-label={label} className="flex flex-col gap-0.5">
			{todos !== undefined && (
				<Opcion checked={value.length === 0} onClick={() => onChange([])} radio>
					{todos}
				</Opcion>
			)}
			{options.map((o) => (
				<Opcion key={String(o.value)} checked={value.includes(o.value)} onClick={() => toggle(o.value)} radio={!multiple} dot={o.dot} hint={o.hint} icon={o.icon}>
					{o.label}
				</Opcion>
			))}
			{multiple && value.length > 0 && (
				<button type="button" onClick={() => onChange([])} className="mt-1 h-10 rounded-xl px-3 text-left text-sm font-semibold text-rose-700 hover:bg-rose-50">
					{limpiar}
				</button>
			)}
		</div>
	);
}

function Opcion({
	checked,
	onClick,
	children,
	radio,
	dot,
	hint,
	icon: Icon,
}: {
	checked: boolean;
	onClick: () => void;
	children: React.ReactNode;
	radio?: boolean;
	dot?: string;
	hint?: React.ReactNode;
	icon?: React.ComponentType<{ className?: string }>;
}) {
	return (
		<button
			type="button"
			role={radio ? "radio" : "checkbox"}
			aria-checked={checked}
			onClick={onClick}
			className={cn(
				"group/op flex min-h-10 w-full items-center gap-3 rounded-[0.625rem] px-2.5 text-left text-sm transition-colors focus-visible:shadow-[inset_0_0_0_1px_rgba(9,164,181,0.5)] focus-visible:outline-none",
				checked ? "bg-[#09A4B5]/10 font-semibold text-[#065F69]" : "text-slate-700 hover:bg-slate-100 hover:text-slate-900",
			)}
		>
			<span
				className={cn(
					"flex size-5 shrink-0 items-center justify-center border-2 transition",
					radio ? "rounded-full" : "rounded-md",
					checked ? "border-[#07808E] bg-[#07808E] text-white" : "border-slate-300 bg-white",
				)}
			>
				<AnimatePresence>
					{checked && (
						<motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
							<Check className="size-3.5" strokeWidth={3} />
						</motion.span>
					)}
				</AnimatePresence>
			</span>
			{dot && <span className={cn("size-2 shrink-0 rounded-full", dot)} />}
			{Icon && (
				<span
					className={cn(
						"grid size-7 shrink-0 place-items-center rounded-lg border transition-colors",
						checked ? "border-[#09A4B5]/30 bg-[#09A4B5]/15 text-[#07808E]" : "border-slate-200 bg-slate-50 text-slate-500 group-hover/op:text-slate-700",
					)}
				>
					<Icon className="size-4" />
				</span>
			)}
			<span className="flex-1">{children}</span>
			{hint && <span className="text-xs font-medium text-slate-500">{hint}</span>}
		</button>
	);
}

/** Interruptor accesible (role="switch"). */
export function Switch({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: React.ReactNode; description?: React.ReactNode }) {
	return (
		<button
			type="button"
			role="switch"
			aria-checked={checked}
			onClick={() => onChange(!checked)}
			className="flex min-h-10 w-full items-center justify-between gap-3 rounded-xl px-3 py-1.5 text-left text-sm text-slate-700 transition hover:bg-slate-50"
		>
			<span className="flex flex-col">
				<span className="font-medium">{label}</span>
				{description && <span className="text-xs text-slate-500">{description}</span>}
			</span>
			<span className={cn("relative flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors", checked ? "bg-[#07808E]" : "bg-slate-300")}>
				<motion.span layout transition={{ type: "spring", stiffness: 600, damping: 34 }} className={cn("size-5 rounded-full bg-white shadow", checked && "ml-auto")} />
			</span>
		</button>
	);
}

/** Botones de opción única con una píldora que se desliza. */
export function Segmentado<T extends string | number>({
	value,
	onChange,
	options,
	label,
	className,
}: {
	value: T;
	onChange: (v: T) => void;
	options: { value: T; label: string; count?: number; icon?: React.ComponentType<{ className?: string }> }[];
	label: string;
	className?: string;
}) {
	const id = useId();
	return (
		<div role="group" aria-label={label} className={cn("inline-flex items-center gap-1 rounded-2xl bg-slate-100/80 p-1", className)}>
			{options.map((o) => {
				const on = o.value === value;
				const Icon = o.icon;
				return (
					<button
						key={String(o.value)}
						type="button"
						aria-pressed={on}
						onClick={() => onChange(o.value)}
						className={cn("relative inline-flex h-9 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-sm font-semibold transition-colors", on ? "text-[#065F69]" : "text-slate-600 hover:text-slate-900")}
					>
						{on && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-xl bg-white shadow-sm" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
						{Icon && <Icon className="relative size-4" />}
						<span className="relative">{o.label}</span>
						{o.count !== undefined && <span className={cn("relative rounded-full px-1.5 text-xs", on ? "bg-[#E6F5F7] text-[#065F69]" : "bg-slate-200 text-slate-600")}>{o.count}</span>}
					</button>
				);
			})}
		</div>
	);
}

/** Casilla de selección de fila (role checkbox, admite estado mixto). */
export function Casilla({ checked, mixed, onChange, label }: { checked: boolean; mixed?: boolean; onChange: () => void; label: string }) {
	return (
		<button
			type="button"
			role="checkbox"
			aria-checked={mixed ? "mixed" : checked}
			aria-label={label}
			onClick={(e) => {
				e.stopPropagation();
				onChange();
			}}
			className="flex size-10 items-center justify-center rounded-xl transition hover:bg-slate-100"
		>
			<span className={cn("flex size-5 items-center justify-center rounded-md border-2 transition", checked || mixed ? "border-[#07808E] bg-[#07808E] text-white" : "border-slate-300 bg-white")}>
				<AnimatePresence mode="wait">
					{(checked || mixed) && (
						<motion.span key={mixed ? "m" : "c"} initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }}>
							{mixed ? <span className="block h-0.5 w-2.5 rounded bg-white" /> : <Check className="size-3.5" strokeWidth={3} />}
						</motion.span>
					)}
				</AnimatePresence>
			</span>
		</button>
	);
}

export const inputCls =
	"h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-500 focus:border-[#09A4B5] focus:ring-4 focus:ring-[#09A4B5]/15";
