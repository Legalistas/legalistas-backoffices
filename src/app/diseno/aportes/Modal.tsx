"use client";

/** Diálogo centrado del rediseño (confirmaciones y formularios cortos). Portal a body. */
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

export function Modal({
	open,
	onClose,
	title,
	description,
	children,
	footer,
	className,
}: {
	open: boolean;
	onClose: () => void;
	title: string;
	description?: React.ReactNode;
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
				<div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
					<motion.button
						type="button"
						aria-label="Cerrar"
						className="absolute inset-0 bg-slate-900/35 backdrop-blur-[2px]"
						onClick={onClose}
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
					/>
					<motion.div
						role="dialog"
						aria-modal="true"
						aria-label={title}
						className={cn("relative flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl", className)}
						initial={{ opacity: 0, y: 24, scale: 0.97 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: 24, scale: 0.97 }}
						transition={{ type: "spring", stiffness: 360, damping: 32 }}
					>
						<div className="flex items-start justify-between gap-3 px-6 pb-2 pt-5">
							<div>
								<h2 className="text-lg font-bold text-slate-900">{title}</h2>
								{description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
							</div>
							<button type="button" onClick={onClose} aria-label="Cerrar" className="flex size-10 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100">
								<X className="size-5" />
							</button>
						</div>
						{children && <div className="overflow-y-auto px-6 py-3">{children}</div>}
						{footer && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-6 py-4">{footer}</div>}
					</motion.div>
				</div>
			)}
		</AnimatePresence>,
		document.body,
	);
}

/** Campo con etiqueta para formularios. */
export function Campo({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
	return (
		<label className={cn("flex flex-col gap-1.5 text-sm", className)}>
			<span className="font-semibold text-slate-700">{label}</span>
			{children}
		</label>
	);
}
