"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Ban } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { btn } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";

/** Diálogo de confirmación (portal a body), para acciones destructivas. */
export function Confirmar({
	open,
	titulo,
	texto,
	confirmar,
	onCancel,
	onConfirm,
}: {
	open: boolean;
	titulo: string;
	texto: React.ReactNode;
	confirmar: string;
	onCancel: () => void;
	onConfirm: () => void;
}) {
	const [montado, setMontado] = useState(false);
	useEffect(() => setMontado(true), []);
	useEffect(() => {
		if (!open) return;
		const esc = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
		document.addEventListener("keydown", esc);
		return () => document.removeEventListener("keydown", esc);
	}, [open, onCancel]);
	if (!montado) return null;
	return createPortal(
		<AnimatePresence>
			{open && (
				<div className="fixed inset-0 z-50 flex items-center justify-center p-4">
					<motion.button
						type="button"
						aria-label="Cerrar"
						className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]"
						onClick={onCancel}
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
					/>
					<motion.div
						role="alertdialog"
						aria-label={titulo}
						initial={{ opacity: 0, scale: 0.94, y: 12 }}
						animate={{ opacity: 1, scale: 1, y: 0 }}
						exit={{ opacity: 0, scale: 0.94, y: 12 }}
						transition={{ type: "spring", stiffness: 360, damping: 30 }}
						className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
					>
						<span className="flex size-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-700">
							<Ban className="size-6" />
						</span>
						<h2 className="mt-4 text-lg font-bold text-slate-900">{titulo}</h2>
						<p className="mt-2 text-sm leading-relaxed text-slate-600">{texto}</p>
						<div className="mt-6 flex justify-end gap-2">
							<button type="button" onClick={onCancel} className={btn.secondary}>
								Cancelar
							</button>
							<button
								type="button"
								onClick={onConfirm}
								className={cn(btn.primary, "from-rose-500 to-rose-700 shadow-rose-500/25")}
							>
								{confirmar}
							</button>
						</div>
					</motion.div>
				</div>
			)}
		</AnimatePresence>,
		document.body,
	);
}
