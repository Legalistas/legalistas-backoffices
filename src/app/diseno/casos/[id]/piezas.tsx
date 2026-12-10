"use client";

// Piezas chicas que comparten las pestañas del detalle de un caso (demo).
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import type React from "react";
import { useEffect, useId } from "react";
import { TONES, type Tone } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import type { Detalle } from "./detalle";

export type Actualizar = (fn: (d: Detalle) => Detalle) => void;
export interface TabProps {
	d: Detalle;
	set: Actualizar;
	cliente: string;
}

// ── Fechas ─────────────────────────────────────────────────────────

export const fecha = (iso: string) => {
	const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
	return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" });
};
export const fechaHora = (iso: string) => {
	const d = new Date(iso);
	return Number.isNaN(d.getTime()) ? "—" : `${d.toLocaleDateString("es-AR", { day: "2-digit", month: "short" })} · ${d.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })}`;
};
export const diasHasta = (isoDia: string) => Math.round((new Date(`${isoDia.slice(0, 10)}T12:00:00`).getTime() - new Date().setHours(12, 0, 0, 0)) / 86_400_000);
export const pesos = (n: number) => n.toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
export const hoyISO = () => new Date().toISOString();

// ── Formularios ────────────────────────────────────────────────────

export const inputCls =
	"h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#09A4B5] focus:ring-4 focus:ring-[#09A4B5]/15 disabled:bg-slate-50 disabled:text-slate-500";
export const textareaCls = cn(inputCls, "h-auto resize-none py-2.5 leading-relaxed");

export function Field({ label, children, hint, className, required }: { label: string; children: (id: string) => React.ReactNode; hint?: React.ReactNode; className?: string; required?: boolean }) {
	const id = useId();
	return (
		<div className={cn("flex flex-col gap-1.5", className)}>
			<label htmlFor={id} className="text-sm font-medium text-slate-700">
				{label}
				{required && <span className="text-rose-600"> *</span>}
			</label>
			{children(id)}
			{hint && <p className="text-xs text-slate-500">{hint}</p>}
		</div>
	);
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
	return (
		<button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className="inline-flex min-h-10 items-center">
			<span className={cn("relative h-6 w-11 rounded-full transition-colors", checked ? "bg-[#07808E]" : "bg-slate-300")}>
				<motion.span layout transition={{ type: "spring", stiffness: 500, damping: 30 }} className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow", checked ? "right-0.5" : "left-0.5")} />
			</span>
		</button>
	);
}

// ── Contenedores ───────────────────────────────────────────────────

/** Modal centrado con fondo; se cierra con Escape o tocando afuera. */
export function Modal({ open, onClose, title, description, children, footer, wide }: { open: boolean; onClose: () => void; title: string; description?: React.ReactNode; children?: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
	useEffect(() => {
		if (!open) return;
		const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
		window.addEventListener("keydown", k);
		return () => window.removeEventListener("keydown", k);
	}, [open, onClose]);
	return (
		<AnimatePresence>
			{open && (
				<div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
					<motion.button type="button" aria-label="Cerrar" onClick={onClose} className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
					<motion.div
						role="dialog"
						aria-modal="true"
						aria-label={title}
						initial={{ opacity: 0, y: 40, scale: 0.97 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: 30, scale: 0.97 }}
						transition={{ type: "spring", stiffness: 380, damping: 32 }}
						className={cn("relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl", wide ? "sm:max-w-3xl" : "sm:max-w-lg")}
					>
						<div className="flex items-start justify-between gap-3 border-b border-slate-100 px-6 py-4">
							<div>
								<h2 className="text-lg font-bold tracking-tight text-slate-900">{title}</h2>
								{description && <p className="mt-0.5 text-sm text-slate-600">{description}</p>}
							</div>
							<button type="button" onClick={onClose} aria-label="Cerrar" className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900">
								<X className="size-5" />
							</button>
						</div>
						<div className="flex flex-col gap-4 overflow-y-auto px-6 py-5">{children}</div>
						{footer && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-4">{footer}</div>}
					</motion.div>
				</div>
			)}
		</AnimatePresence>
	);
}

/** Encabezado de cada pestaña: ícono, título, resumen y acciones. */
export function TabHeader({ icon: Icon, tone = "teal", title, sub, children }: { icon: React.ComponentType<{ className?: string }>; tone?: Tone; title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
	return (
		<div className="mb-4 flex flex-wrap items-center justify-between gap-3">
			<div className="flex items-center gap-2.5">
				<span className={cn("flex size-9 items-center justify-center rounded-xl", TONES[tone].soft)}>
					<Icon className="size-[18px]" />
				</span>
				<div>
					<h2 className="text-[17px] font-semibold text-slate-900">{title}</h2>
					{sub && <p className="text-xs text-slate-500">{sub}</p>}
				</div>
			</div>
			{children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
		</div>
	);
}

export function Vacio({ icon: Icon, titulo, texto, children }: { icon: React.ComponentType<{ className?: string }>; titulo: string; texto?: string; children?: React.ReactNode }) {
	return (
		<motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-10 text-center">
			<span className="flex size-12 items-center justify-center rounded-2xl bg-white text-slate-500 shadow-sm">
				<Icon className="size-6" />
			</span>
			<p className="font-semibold text-slate-800">{titulo}</p>
			{texto && <p className="max-w-sm text-sm text-slate-600">{texto}</p>}
			{children}
		</motion.div>
	);
}

/** Botón de ícono con nombre accesible. */
export function IconBtn({ label, onClick, children, tone }: { label: string; onClick?: () => void; children: React.ReactNode; tone?: "danger" }) {
	return (
		<button
			type="button"
			title={label}
			aria-label={label}
			onClick={onClick}
			className={cn("inline-flex size-10 items-center justify-center rounded-xl transition", tone === "danger" ? "text-slate-500 hover:bg-rose-50 hover:text-rose-700" : "text-slate-500 hover:bg-slate-100 hover:text-slate-900")}
		>
			{children}
		</button>
	);
}

/** Lista animada: los ítems entran y salen con resorte. */
export const itemAnim = {
	layout: true,
	initial: { opacity: 0, y: -10, scale: 0.98 },
	animate: { opacity: 1, y: 0, scale: 1 },
	exit: { opacity: 0, x: 30, transition: { duration: 0.18 } },
	transition: { type: "spring" as const, stiffness: 380, damping: 30 },
};

export const tarjeta = "rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,41,58,0.04),0_8px_24px_-12px_rgba(16,41,58,0.12)]";
