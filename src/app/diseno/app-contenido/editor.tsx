"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowUp, ChevronDown, FileText, FileUp, GripVertical, Trash2, X } from "lucide-react";
import { useId } from "react";
import { toast } from "sonner";
import { inputCls } from "@/components/nuevo/controles";
import { Chip, toneFor } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { type Campo, type Item, SECCIONES, type ClaveContenido, TEXTO_OPCION } from "./datos";

export function TarjetaItem({
	clave,
	item,
	indice,
	total,
	abierto,
	onToggle,
	onCambiar,
	onMover,
	onQuitar,
}: {
	clave: ClaveContenido;
	item: Item;
	indice: number;
	total: number;
	abierto: boolean;
	onToggle: () => void;
	onCambiar: (campo: string, valor: unknown) => void;
	onMover: (hacia: -1 | 1) => void;
	onQuitar: () => void;
}) {
	const seccion = SECCIONES[clave];
	const campoSeccion = seccion.campos.find((c) => c.nombre === "seccion");
	const textoSeccion = TEXTO_OPCION(campoSeccion, item.seccion);
	const campoTipo = seccion.campos.find((c) => c.nombre === "tipo");
	const panelId = useId();
	return (
		<motion.div
			layout
			initial={{ opacity: 0, y: 10 }}
			animate={{ opacity: 1, y: 0 }}
			exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
			transition={{ type: "spring", stiffness: 380, damping: 34 }}
			className={cn(
				"overflow-hidden rounded-2xl border bg-white shadow-[0_1px_2px_rgba(16,41,58,0.04)] transition-colors",
				abierto ? "border-[#09A4B5]/50 shadow-lg" : "border-slate-200/80 hover:border-slate-300",
			)}
		>
			<div className="flex items-center gap-2 p-2 pl-3">
				<GripVertical className="hidden size-4 shrink-0 text-slate-300 sm:block" />
				<span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xs font-bold tabular-nums text-slate-600">{indice + 1}</span>
				<button type="button" onClick={onToggle} aria-expanded={abierto} aria-controls={panelId} className="flex min-h-10 min-w-0 flex-1 items-center gap-3 rounded-xl px-1 text-left">
					<span className="min-w-0 flex-1">
						<span className="block truncate text-sm font-semibold text-slate-900">{seccion.titulo(item)}</span>
						<span className="mt-0.5 flex flex-wrap items-center gap-1.5">
							<Chip tone={toneFor(String(item.seccion))} className="py-0.5">{textoSeccion}</Chip>
							{campoTipo && <Chip className="py-0.5">{TEXTO_OPCION(campoTipo, item.tipo)}</Chip>}
							{clave === "app_urgencias" && <span className="text-xs text-slate-500">{(item.pasos as string[] | undefined)?.filter((p) => p.trim()).length ?? 0} pasos</span>}
							{"archivo" in item && item.archivo ? (
								<span className="inline-flex items-center gap-1 text-xs font-medium text-rose-700"><FileText className="size-3.5" /> PDF</span>
							) : null}
						</span>
					</span>
					<ChevronDown className={cn("size-5 shrink-0 text-slate-400 transition-transform", abierto && "rotate-180")} />
				</button>
				<div className="flex shrink-0 items-center">
					<button type="button" aria-label="Subir" disabled={indice === 0} onClick={() => onMover(-1)} className="flex size-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30">
						<ArrowUp className="size-4" />
					</button>
					<button type="button" aria-label="Bajar" disabled={indice === total - 1} onClick={() => onMover(1)} className="flex size-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30">
						<ArrowDown className="size-4" />
					</button>
					<button type="button" aria-label="Quitar" onClick={onQuitar} className="flex size-9 items-center justify-center rounded-lg text-rose-500 transition hover:bg-rose-50 hover:text-rose-700">
						<Trash2 className="size-4" />
					</button>
				</div>
			</div>
			<AnimatePresence initial={false}>
				{abierto && (
					<motion.div id={panelId} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}>
						<div className="grid gap-4 border-t border-slate-100 bg-slate-50/50 p-4 md:grid-cols-2">
							{seccion.campos.map((campo) => (
								<CampoItem key={campo.nombre} campo={campo} valor={item[campo.nombre]} alCambiar={(v) => onCambiar(campo.nombre, v)} />
							))}
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</motion.div>
	);
}

function CampoItem({ campo, valor, alCambiar }: { campo: Campo; valor: unknown; alCambiar: (valor: unknown) => void }) {
	const htmlId = useId();
	const ancho = campo.tipo === "parrafo" || campo.tipo === "lineas" ? "md:col-span-2" : "";
	const area = cn(inputCls, "h-auto resize-y py-2.5 leading-relaxed");
	return (
		<div className={cn("flex flex-col gap-1.5", ancho)}>
			<label htmlFor={htmlId} className="text-xs font-semibold uppercase tracking-wider text-slate-500">
				{campo.etiqueta}
			</label>
			{campo.tipo === "texto" ? (
				<input id={htmlId} className={inputCls} value={String(valor ?? "")} onChange={(e) => alCambiar(e.target.value)} />
			) : campo.tipo === "parrafo" ? (
				<textarea id={htmlId} rows={5} className={area} value={String(valor ?? "")} onChange={(e) => alCambiar(e.target.value)} />
			) : campo.tipo === "lineas" ? (
				<textarea id={htmlId} rows={6} className={area} value={Array.isArray(valor) ? valor.join("\n") : ""} onChange={(e) => alCambiar(e.target.value.split("\n"))} />
			) : campo.tipo === "opciones" ? (
				<select id={htmlId} className={cn(inputCls, "font-medium")} value={String(valor ?? "ninguna")} onChange={(e) => alCambiar(e.target.value)}>
					{campo.opciones?.map((o) => (
						<option key={o.valor} value={o.valor}>
							{o.texto}
						</option>
					))}
				</select>
			) : (
				<div className="flex min-h-10 flex-wrap items-center gap-2">
					{valor ? (
						<a href={String(valor)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 ring-1 ring-inset ring-rose-200 hover:bg-rose-100">
							<FileText className="size-4" /> Ver el PDF
						</a>
					) : (
						<span className="text-sm text-slate-500">Sin PDF</span>
					)}
					<label htmlFor={htmlId} className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50">
						<FileUp className="size-4" /> {valor ? "Cambiar" : "Subir"} PDF
					</label>
					<input
						id={htmlId}
						type="file"
						accept="application/pdf"
						className="sr-only"
						onChange={(e) => {
							const archivo = e.target.files?.[0];
							if (archivo) {
								alCambiar(`https://legalistas.ar/recursos/${encodeURIComponent(archivo.name)}`);
								toast.success("PDF subido. Acordate de guardar los cambios.");
							}
							e.target.value = "";
						}}
					/>
					{valor ? (
						<button type="button" onClick={() => alCambiar("")} className="inline-flex h-10 items-center gap-1 rounded-xl px-3 text-sm font-semibold text-slate-600 hover:bg-slate-100">
							<X className="size-4" /> Quitar
						</button>
					) : null}
				</div>
			)}
			{campo.ayuda ? <p className="text-xs text-slate-500">{campo.ayuda}</p> : null}
		</div>
	);
}
