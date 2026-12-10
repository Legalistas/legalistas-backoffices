"use client";

/** Modal centrado con portal a body (lo usan Archivos y Carpetas MinIO). */
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, X } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { btn } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";

export function Modal({
	open,
	onClose,
	title,
	description,
	icon: Icon,
	children,
	footer,
	className,
}: {
	open: boolean;
	onClose: () => void;
	title: string;
	description?: React.ReactNode;
	icon?: React.ComponentType<{ className?: string }>;
	children?: React.ReactNode;
	footer?: React.ReactNode;
	className?: string;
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
						<div className="flex items-start gap-3 pr-8">
							{Icon && (
								<span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#E6F5F7] text-[#07808E]">
									<Icon className="size-5" />
								</span>
							)}
							<div className="min-w-0">
								<h2 className="text-xl font-bold tracking-tight text-slate-900">{title}</h2>
								{description && <p className="mt-0.5 text-sm text-slate-600">{description}</p>}
							</div>
						</div>
						{children && <div className="mt-5">{children}</div>}
						{footer && <div className="mt-6 flex flex-wrap justify-end gap-2">{footer}</div>}
					</motion.div>
				</div>
			)}
		</AnimatePresence>,
		document.body,
	);
}

/** Confirmación destructiva (reemplaza al window.confirm del original). */
export function Confirmar({
	pedido,
	onCerrar,
}: {
	pedido: { titulo: string; texto: React.ReactNode; boton: string; accion: () => void } | null;
	onCerrar: () => void;
}) {
	return (
		<Modal
			open={!!pedido}
			onClose={onCerrar}
			title={pedido?.titulo ?? ""}
			icon={AlertTriangle}
			footer={
				<>
					<button type="button" className={btn.secondary} onClick={onCerrar}>
						Cancelar
					</button>
					<button
						type="button"
						className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white shadow-lg shadow-rose-600/25 transition hover:-translate-y-0.5 hover:bg-rose-700"
						onClick={() => {
							pedido?.accion();
							onCerrar();
						}}
					>
						{pedido?.boton}
					</button>
				</>
			}
		>
			<p className="text-sm text-slate-600">{pedido?.texto}</p>
		</Modal>
	);
}
