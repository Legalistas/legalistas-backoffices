"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
	Archive,
	Bot,
	Briefcase,
	CalendarCheck,
	CalendarClock,
	ChevronDown,
	Clock,
	FileText,
	Globe,
	Handshake,
	Instagram,
	Mail,
	Megaphone,
	MessageSquare,
	Phone,
	Radio,
	Search,
	Send,
	Smartphone,
	Trophy,
	UserCheck,
	Users,
	XCircle,
	type LucideIcon,
} from "lucide-react";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { type Tone, WhatsAppIcon } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";

type IconT = LucideIcon | typeof WhatsAppIcon;

/** Cierra un popover al hacer clic afuera o con Escape. */
export function useAfuera<T extends HTMLElement>(abierto: boolean, cerrar: () => void) {
	const ref = useRef<T>(null);
	useEffect(() => {
		if (!abierto) return;
		const click = (e: MouseEvent) => {
			if (ref.current && !ref.current.contains(e.target as Node)) cerrar();
		};
		const tecla = (e: KeyboardEvent) => e.key === "Escape" && cerrar();
		document.addEventListener("mousedown", click);
		document.addEventListener("keydown", tecla);
		return () => {
			document.removeEventListener("mousedown", click);
			document.removeEventListener("keydown", tecla);
		};
	}, [abierto, cerrar]);
	return ref;
}

/** Color e ícono de cada columna (mismos íconos que el tablero original). */
export const COL_ESTILO: Record<number, { tone: Tone; icon: IconT }> = {
	1: { tone: "blue", icon: MessageSquare },
	2: { tone: "amber", icon: CalendarClock },
	3: { tone: "amber", icon: CalendarCheck },
	4: { tone: "blue", icon: Briefcase },
	12: { tone: "rose", icon: Mail },
	5: { tone: "violet", icon: Clock },
	13: { tone: "teal", icon: Send },
	6: { tone: "violet", icon: Handshake },
	8: { tone: "teal", icon: FileText },
	9: { tone: "emerald", icon: Trophy },
	10: { tone: "rose", icon: XCircle },
	11: { tone: "slate", icon: Archive },
};

export const CANAL_ICON: Record<number, IconT> = {
	1: Globe,
	2: Phone,
	3: Users,
	4: Instagram,
	5: Search,
	6: WhatsAppIcon,
	7: Radio,
	8: UserCheck,
	10: Globe,
	11: Smartphone,
	12: Bot,
	13: Megaphone,
	14: UserCheck,
	15: Users,
	16: Smartphone,
	17: Smartphone,
};

/** Como en el CRM: app de clientes en celeste, Pauta en violeta, el resto blanco. */
export function colorCanal(canalId: number) {
	if (canalId === 16 || canalId === 17) return "bg-sky-50 border-sky-200";
	if (canalId === 13) return "bg-violet-50 border-violet-200";
	return "bg-white border-slate-200";
}

export const selectCls =
	"h-11 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 shadow-sm outline-none transition focus:border-[#09A4B5] focus:ring-4 focus:ring-[#09A4B5]/15";

export function Campo({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
	return (
		<label className={cn("flex flex-col gap-1.5", className)}>
			<span className="text-xs font-semibold text-slate-600">{label}</span>
			{children}
		</label>
	);
}

/** Interruptor accesible (role=switch) con perilla animada. */
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
	return (
		<button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="inline-flex min-h-10 items-center gap-2.5 rounded-xl px-1 text-sm font-semibold text-slate-700">
			<span className={cn("relative flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors", checked ? "bg-[#07808E]" : "bg-slate-300")}>
				<motion.span layout transition={{ type: "spring", stiffness: 600, damping: 32 }} className={cn("size-5 rounded-full bg-white shadow", checked && "ml-auto")} />
			</span>
			{label}
		</button>
	);
}

/** Selector múltiple con búsqueda (Abogado Responsable / Interno). */
export function MultiSelect({ label, opciones, valor, onChange }: { label: string; opciones: { id: number; nombre: string }[]; valor: number[]; onChange: (v: number[]) => void }) {
	const [abierto, setAbierto] = useState(false);
	const [q, setQ] = useState("");
	const ref = useAfuera<HTMLDivElement>(abierto, () => setAbierto(false));
	const visibles = opciones.filter((o) => o.nombre.toLowerCase().includes(q.toLowerCase()));
	const texto = valor.length === 0 ? "Todos" : valor.length === 1 ? opciones.find((o) => o.id === valor[0])?.nombre : `${valor.length} seleccionados`;
	return (
		<div ref={ref} className="relative flex flex-col gap-1.5">
			<span className="text-xs font-semibold text-slate-600">{label}</span>
			<button type="button" aria-expanded={abierto} onClick={() => setAbierto((a) => !a)} className={cn(selectCls, "flex items-center justify-between gap-2 text-left")}>
				<span className="truncate">{texto}</span>
				<ChevronDown className={cn("size-4 shrink-0 text-slate-500 transition", abierto && "rotate-180")} />
			</button>
			<AnimatePresence>
				{abierto && (
					<>
						<motion.div
							initial={{ opacity: 0, y: -6, scale: 0.97 }}
							animate={{ opacity: 1, y: 0, scale: 1 }}
							exit={{ opacity: 0, y: -6, scale: 0.97 }}
							className="absolute left-0 right-0 top-full z-40 mt-1 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl"
						>
							<input
								value={q}
								onChange={(e) => setQ(e.target.value)}
								placeholder="Buscar abogado…"
								aria-label="Buscar abogado"
								className="mb-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-[#09A4B5]"
							/>
							{valor.length > 0 && (
								<button type="button" onClick={() => onChange([])} className="h-10 w-full rounded-lg px-3 text-left text-sm font-semibold text-[#07707C] hover:bg-slate-50">
									Limpiar selección
								</button>
							)}
							{visibles.map((o) => {
								const on = valor.includes(o.id);
								return (
									<label key={o.id} className="flex h-10 cursor-pointer items-center gap-2.5 rounded-lg px-3 text-sm text-slate-700 hover:bg-slate-50">
										<input type="checkbox" checked={on} onChange={() => onChange(on ? valor.filter((v) => v !== o.id) : [...valor, o.id])} className="size-4 accent-[#07808E]" />
										{o.nombre}
									</label>
								);
							})}
							{visibles.length === 0 && <p className="px-3 py-2 text-sm text-slate-500">Sin resultados</p>}
						</motion.div>
					</>
				)}
			</AnimatePresence>
		</div>
	);
}

const CONFETTI = ["bg-emerald-500", "bg-[#09A4B5]", "bg-amber-400", "bg-rose-500", "bg-violet-500", "bg-blue-500"];

/** Explosión de papelitos al ganar una oportunidad. */
export function Burst() {
	const reduce = useReducedMotion();
	if (reduce) return null;
	return (
		<span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 z-20">
			{Array.from({ length: 18 }).map((_, i) => {
				const ang = (i / 18) * Math.PI * 2;
				const dist = 60 + (i % 3) * 22;
				return (
					<motion.span
						key={i}
						className={cn("absolute size-2 rounded-sm", CONFETTI[i % CONFETTI.length])}
						initial={{ x: 0, y: 0, opacity: 1, scale: 0.4, rotate: 0 }}
						animate={{ x: Math.cos(ang) * dist, y: Math.sin(ang) * dist + 20, opacity: 0, scale: 1.1, rotate: 180 + i * 30 }}
						transition={{ duration: 1.1, ease: "easeOut" }}
					/>
				);
			})}
			<motion.span
				className="absolute -left-10 -top-10 size-20 rounded-full border-4 border-emerald-400"
				initial={{ scale: 0.2, opacity: 0.9 }}
				animate={{ scale: 1.6, opacity: 0 }}
				transition={{ duration: 0.7 }}
			/>
		</span>
	);
}

/** Modal centrado simple (motivo de pérdida, programar reunión, nuevo lead). */
export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
	return (
		<AnimatePresence>
			{open && (
				<div className="fixed inset-0 z-[60] flex items-end justify-center p-0 sm:items-center sm:p-4">
					<motion.button type="button" aria-label="Cerrar" className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
					<motion.div
						role="dialog"
						aria-modal="true"
						aria-label={title}
						initial={{ opacity: 0, y: 40, scale: 0.97 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: 40, scale: 0.97 }}
						transition={{ type: "spring", stiffness: 380, damping: 32 }}
						className="relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl"
					>
						<h2 className="mb-4 text-lg font-bold tracking-tight text-slate-900">{title}</h2>
						{children}
					</motion.div>
				</div>
			)}
		</AnimatePresence>
	);
}
