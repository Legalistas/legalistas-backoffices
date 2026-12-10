"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { btn, type Tone, TONES } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import type { Destinatario, Resumen } from "./datos";

/** Modal centrado, en portal a body (abajo en el celular). */
export function Modal({
	open,
	onClose,
	title,
	description,
	children,
	footer,
}: {
	open: boolean;
	onClose: () => void;
	title: string;
	description?: React.ReactNode;
	children?: React.ReactNode;
	footer?: React.ReactNode;
}) {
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
				<div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4">
					<motion.button type="button" aria-label="Cerrar" className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
					<motion.div
						role="dialog"
						aria-modal="true"
						aria-label={title}
						initial={{ opacity: 0, y: 40, scale: 0.97 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: 40, scale: 0.97 }}
						transition={{ type: "spring", stiffness: 380, damping: 32 }}
						className="relative flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
					>
						<div className="flex items-start justify-between gap-3 px-6 pb-2 pt-6">
							<div>
								<h2 className="text-lg font-bold tracking-tight text-slate-900">{title}</h2>
								{description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
							</div>
							<button type="button" onClick={onClose} aria-label="Cerrar" className={cn(btn.icon, "-mr-2 -mt-1")}>
								<X className="size-5" />
							</button>
						</div>
						<div className="flex-1 overflow-y-auto px-6 py-3">{children}</div>
						{footer && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-4">{footer}</div>}
					</motion.div>
				</div>
			)}
		</AnimatePresence>,
		document.body,
	);
}

/** Cifras de una campaña: enviados, entregados, leídos, fallidos, salteados y en cola. */
export function Cifras({ r, grande }: { r: Resumen; grande?: boolean }) {
	const items: { label: string; valor: number; tone: Tone }[] = [
		{ label: "Enviados", valor: r.enviados, tone: "slate" },
		{ label: "Entregados", valor: r.entregados, tone: "emerald" },
		{ label: "Leídos", valor: r.leidos, tone: "blue" },
		{ label: "Fallidos", valor: r.fallidos, tone: r.fallidos > 0 ? "rose" : "slate" },
		{ label: "Salteados", valor: r.omitidos, tone: "amber" },
		...(r.pendientes ? [{ label: "En cola", valor: r.pendientes, tone: "violet" as Tone }] : []),
	];
	if (grande)
		return (
			<dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
				{items.map((i) => (
					<div key={i.label} className={cn("rounded-2xl bg-gradient-to-br px-4 py-3 ring-1 ring-inset ring-slate-200/70", TONES[i.tone].card)}>
						<dt className="text-xs font-semibold text-slate-500">{i.label}</dt>
						<dd className={cn("text-2xl font-bold tabular-nums", i.tone === "slate" ? "text-slate-900" : TONES[i.tone].text)}>{i.valor}</dd>
					</div>
				))}
			</dl>
		);
	return (
		<dl className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
			{items.map((i) => (
				<div key={i.label} className="flex items-baseline gap-1">
					<dt className="text-slate-500">{i.label}</dt>
					<dd className={cn("font-bold tabular-nums", i.tone === "rose" ? "text-rose-700" : "text-slate-800")}>{i.valor}</dd>
				</div>
			))}
		</dl>
	);
}

/** Qué pasó con un destinatario, según su estado y el del mensaje en Twilio. */
export function estadoDestinatario(d: Destinatario): { texto: string; tone: Tone; clave: string } {
	if (d.estado === "PENDIENTE") return { texto: "En cola", tone: "violet", clave: "cola" };
	if (d.estado === "OMITIDO") return { texto: "Salteado", tone: "amber", clave: "salteado" };
	if (d.estado === "ERROR") return { texto: "No se envió", tone: "rose", clave: "error" };
	switch (d.status) {
		case "read":
			return { texto: "✓✓ Leído", tone: "blue", clave: "leido" };
		case "delivered":
			return { texto: "✓✓ Entregado", tone: "emerald", clave: "entregado" };
		case "failed":
		case "undelivered":
			return { texto: "⚠ No se entregó", tone: "rose", clave: "no-entregado" };
		default:
			return { texto: "✓ Enviado", tone: "slate", clave: "enviado" };
	}
}

/** Barra horizontal simple para estadísticas. */
export function Barra({ label, valor, max, tone = "teal", sufijo }: { label: React.ReactNode; valor: number; max: number; tone?: Tone; sufijo?: string }) {
	const pct = max ? (valor / max) * 100 : 0;
	return (
		<div className="flex flex-col gap-1.5">
			<div className="flex items-center justify-between gap-3 text-sm">
				<span className="truncate font-medium text-slate-700">{label}</span>
				<span className="font-bold tabular-nums text-slate-900">
					{valor}
					{sufijo}
				</span>
			</div>
			<div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
				<motion.div
					className={cn("h-full rounded-full", tone === "teal" ? "bg-gradient-to-r from-[#09A4B5] to-emerald-500" : TONES[tone].dot)}
					initial={{ width: 0 }}
					animate={{ width: `${Math.min(100, pct)}%` }}
					transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
				/>
			</div>
		</div>
	);
}
