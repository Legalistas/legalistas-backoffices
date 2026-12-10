"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AtSign, Bold, Italic, List, Send, StickyNote, Trash2, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Avatar, btn, Chip } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { ABOGADOS } from "../../datos";
import { EQUIPO_INTERNO } from "../detalle";
import { fechaHora, hoyISO, IconBtn, itemAnim, Modal, TabHeader, type TabProps, tarjeta, textareaCls, Vacio } from "../piezas";

const PERSONAS = [...ABOGADOS, ...EQUIPO_INTERNO];

export function NotasTab({ d, set }: TabProps) {
	const [texto, setTexto] = useState("");
	const [menciones, setMenciones] = useState<string[]>([]);
	const [mencionar, setMencionar] = useState(false);
	const [borrar, setBorrar] = useState<number | null>(null);
	const ref = useRef<HTMLTextAreaElement>(null);

	const envolver = (a: string, b = a) => {
		const el = ref.current;
		if (!el) return;
		const { selectionStart: s, selectionEnd: e } = el;
		setTexto(texto.slice(0, s) + a + texto.slice(s, e) + b + texto.slice(e));
		requestAnimationFrame(() => el.focus());
	};

	const guardar = () => {
		const t = texto.trim();
		if (!t) return void toast.error("Escribí la nota antes de guardar");
		set((x) => ({ ...x, notas: [{ id: Date.now(), autor: "Vos", fecha: hoyISO(), texto: t, menciones }, ...x.notas] }));
		toast.success(menciones.length ? `Nota guardada. Avisamos a ${menciones.join(", ")}` : "Nota guardada");
		setTexto("");
		setMenciones([]);
	};

	return (
		<div className={tarjeta}>
			<TabHeader icon={StickyNote} tone="amber" title="Notas" sub={`${d.notas.length} ${d.notas.length === 1 ? "nota" : "notas"}`} />

			{/* Nueva nota: siempre a la vista */}
			<div className="rounded-2xl border border-slate-200 bg-white focus-within:border-[#09A4B5] focus-within:ring-4 focus-within:ring-[#09A4B5]/15">
				<div className="flex flex-wrap items-center gap-1 border-b border-slate-100 px-2 py-1">
					<IconBtn label="Negrita" onClick={() => envolver("**")}>
						<Bold className="size-4" />
					</IconBtn>
					<IconBtn label="Cursiva" onClick={() => envolver("_")}>
						<Italic className="size-4" />
					</IconBtn>
					<IconBtn label="Lista" onClick={() => envolver("\n• ", "")}>
						<List className="size-4" />
					</IconBtn>
					<div className="relative">
						<button type="button" onClick={() => setMencionar((v) => !v)} aria-expanded={mencionar} className={btn.ghost}>
							<AtSign className="size-4" />
							Mencionar
						</button>
						<AnimatePresence>
							{mencionar && (
								<motion.ul
									initial={{ opacity: 0, y: -6, scale: 0.97 }}
									animate={{ opacity: 1, y: 0, scale: 1 }}
									exit={{ opacity: 0, y: -6, scale: 0.97 }}
									className="absolute left-0 top-11 z-20 w-56 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl"
								>
									{PERSONAS.map((p) => (
										<li key={p}>
											<button
												type="button"
												onClick={() => {
													setMenciones((m) => (m.includes(p) ? m : [...m, p]));
													setTexto((t) => `${t}${t && !t.endsWith(" ") ? " " : ""}@${p} `);
													setMencionar(false);
													ref.current?.focus();
												}}
												className="flex min-h-10 w-full items-center gap-2 rounded-xl px-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-100"
											>
												<Avatar name={p} size="sm" />
												{p}
											</button>
										</li>
									))}
								</motion.ul>
							)}
						</AnimatePresence>
					</div>
				</div>
				<label htmlFor="nueva-nota" className="sr-only">
					Nueva nota
				</label>
				<textarea
					id="nueva-nota"
					ref={ref}
					rows={3}
					value={texto}
					onChange={(e) => setTexto(e.target.value)}
					placeholder="Escribí una nota… usá @ para avisarle a alguien del equipo"
					className={cn(textareaCls, "rounded-none border-0 focus:ring-0")}
				/>
				<div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-3">
					<div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
						{menciones.length > 0 && <span>Se notificará a:</span>}
						<AnimatePresence>
							{menciones.map((m) => (
								<motion.span key={m} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="inline-flex items-center gap-1 rounded-full bg-[#E6F5F7] py-0.5 pl-2 pr-0.5 font-semibold text-[#065F69]">
									{m}
									<button type="button" aria-label={`Quitar a ${m}`} onClick={() => setMenciones((x) => x.filter((y) => y !== m))} className="rounded-full p-1 hover:bg-white">
										<X className="size-3" />
									</button>
								</motion.span>
							))}
						</AnimatePresence>
					</div>
					<div className="flex gap-2">
						<button type="button" className={btn.ghost} onClick={() => (setTexto(""), setMenciones([]))} disabled={!texto}>
							Cancelar
						</button>
						<button type="button" onClick={guardar} disabled={!texto.trim()} className={cn(btn.primary, "disabled:pointer-events-none disabled:opacity-50")}>
							<Send className="size-4" />
							Guardar nota
						</button>
					</div>
				</div>
			</div>

			{d.notas.length === 0 ? (
				<div className="mt-4">
					<Vacio icon={StickyNote} titulo="No hay notas registradas" texto="Escribí arriba para documentar información importante." />
				</div>
			) : (
				<ul className="mt-4 flex flex-col gap-3">
					<AnimatePresence initial={false}>
						{d.notas.map((n) => (
							<motion.li key={n.id} {...itemAnim} className="group flex gap-3 rounded-2xl border border-slate-100 bg-slate-50/60 p-4 transition hover:bg-white hover:shadow-md">
								<Avatar name={n.autor} />
								<div className="min-w-0 flex-1">
									<div className="flex flex-wrap items-center gap-2">
										<span className="text-sm font-semibold text-slate-900">{n.autor}</span>
										<span className="text-xs text-slate-500">{fechaHora(n.fecha)}</span>
										{n.crm && <Chip tone="amber">CRM</Chip>}
									</div>
									<p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-800">{n.texto}</p>
									{n.menciones?.length ? <p className="mt-1.5 text-xs text-slate-500">Avisado: {n.menciones.join(", ")}</p> : null}
								</div>
								{/* Las notas del CRM se gestionan desde el CRM */}
								{!n.crm && (
									<IconBtn label="Eliminar nota" tone="danger" onClick={() => setBorrar(n.id)}>
										<Trash2 className="size-4" />
									</IconBtn>
								)}
							</motion.li>
						))}
					</AnimatePresence>
				</ul>
			)}

			<Modal
				open={borrar !== null}
				onClose={() => setBorrar(null)}
				title="Eliminar nota"
				description="¿Seguro que querés eliminar esta nota? No se puede deshacer."
				footer={
					<>
						<button type="button" className={btn.secondary} onClick={() => setBorrar(null)}>
							Cancelar
						</button>
						<button
							type="button"
							className={cn(btn.primary, "from-rose-600 to-rose-700 shadow-rose-600/25")}
							onClick={() => {
								set((x) => ({ ...x, notas: x.notas.filter((n) => n.id !== borrar) }));
								setBorrar(null);
								toast.success("Nota eliminada correctamente");
							}}
						>
							Eliminar
						</button>
					</>
				}
			/>
		</div>
	);
}
