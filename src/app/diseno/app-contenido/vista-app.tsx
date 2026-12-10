"use client";

import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Calculator, ChevronDown, Download, FileText, Newspaper, PlusCircle, Siren } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { WhatsAppIcon } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { type ClaveContenido, type Item, SECCIONES, TEXTO_OPCION } from "./datos";

const ICONO_TIPO: Record<string, React.ComponentType<{ className?: string }>> = { guia: BookOpen, modelo: FileText, folleto: Newspaper };
const ACCION: Record<string, { label: string; icon: React.ComponentType<{ className?: string }>; cls: string }> = {
	nuevo_accidente: { label: "Cargar mi consulta", icon: PlusCircle, cls: "bg-[#07808E] text-white" },
	calculadora: { label: "Calcular mi indemnización", icon: Calculator, cls: "bg-[#07808E] text-white" },
	urgencias: { label: "Ver urgencias", icon: Siren, cls: "bg-rose-600 text-white" },
	whatsapp: { label: "Escribinos por WhatsApp", icon: WhatsAppIcon, cls: "bg-[#25D366] text-white" },
};

/** Cómo se ve la sección en la app de clientes (aproximado, para orientarse mientras se edita). */
export function VistaApp({ clave, items }: { clave: ClaveContenido; items: Item[] }) {
	const seccion = SECCIONES[clave];
	return (
		<div className="mx-auto w-full max-w-[300px]">
			<div className="rounded-[2.6rem] bg-slate-900 p-2.5 shadow-2xl shadow-slate-900/25">
				<div className="relative h-[560px] overflow-hidden rounded-[2.1rem] bg-[#F4F8F9]">
					<div className="absolute left-1/2 top-2 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-slate-900" />
					<div className="bg-gradient-to-br from-[#09A4B5] to-[#07707C] px-5 pb-5 pt-10 text-white">
						<p className="text-[11px] font-medium opacity-80">Legalistas</p>
						<p className="text-lg font-bold">{seccion.label}</p>
					</div>
					<div className="h-[calc(100%-92px)] overflow-y-auto px-3 py-3 [scrollbar-width:none]">
						{items.length === 0 ? (
							<p className="mt-16 px-6 text-center text-xs text-slate-500">Vacía: la app no muestra esta sección.</p>
						) : clave === "app_recursos" ? (
							<Recursos items={items} />
						) : clave === "app_urgencias" ? (
							<Urgencias items={items} />
						) : (
							<Faq items={items} />
						)}
					</div>
				</div>
			</div>
			<p className="mt-3 text-center text-xs text-slate-500">Vista aproximada en la app de clientes</p>
		</div>
	);
}

function Recursos({ items }: { items: Item[] }) {
	const campo = SECCIONES.app_recursos.campos.find((c) => c.nombre === "seccion");
	const grupos = [...new Set(items.map((i) => String(i.seccion)))];
	return (
		<div className="flex flex-col gap-3">
			{grupos.map((g) => (
				<div key={g}>
					<p className="mb-1.5 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">{TEXTO_OPCION(campo, g)}</p>
					<div className="flex flex-col gap-1.5">
						{items
							.filter((i) => String(i.seccion) === g)
							.map((i, n) => {
								const Icon = ICONO_TIPO[String(i.tipo)] ?? BookOpen;
								return (
									<motion.div layout key={String(i.id ?? n)} className="flex items-start gap-2.5 rounded-2xl bg-white p-2.5 shadow-sm">
										<span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#E6F5F7] text-[#07808E]">
											<Icon className="size-4" />
										</span>
										<span className="min-w-0 flex-1">
											<span className="block text-xs font-bold text-slate-900">{String(i.titulo || "Sin título")}</span>
											<span className="line-clamp-2 text-[10px] leading-snug text-slate-500">{String(i.descripcion ?? "")}</span>
										</span>
										{i.archivo ? <Download className="mt-1 size-3.5 shrink-0 text-[#07808E]" /> : null}
									</motion.div>
								);
							})}
					</div>
				</div>
			))}
		</div>
	);
}

function Urgencias({ items }: { items: Item[] }) {
	return (
		<div className="flex flex-col gap-3">
			{items.map((i, n) => {
				const pasos = ((i.pasos as string[] | undefined) ?? []).filter((p) => p.trim());
				return (
					<motion.div layout key={n} className="rounded-2xl bg-white p-3 shadow-sm">
						<p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-rose-700">
							<Siren className="size-3.5" /> {String(i.titulo || "Sin título")}
						</p>
						<ol className="flex flex-col gap-1.5">
							{pasos.map((p, k) => (
								<li key={k} className="flex gap-2 text-[10px] leading-snug text-slate-700">
									<span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-rose-100 text-[9px] font-bold text-rose-700">{k + 1}</span>
									{p}
								</li>
							))}
						</ol>
						{i.archivo ? <p className="mt-2 flex items-center gap-1 text-[10px] font-semibold text-[#07808E]"><Download className="size-3" /> Descargar la guía</p> : null}
					</motion.div>
				);
			})}
		</div>
	);
}

function Faq({ items }: { items: Item[] }) {
	const [abierta, setAbierta] = useState(0);
	return (
		<div className="flex flex-col gap-1.5">
			{items.map((i, n) => {
				const on = abierta === n;
				const accion = ACCION[String(i.accion ?? "")];
				const parrafos = String(i.respuesta ?? "").split(/\n\s*\n/);
				return (
					<motion.div layout key={String(i.id ?? n)} className="overflow-hidden rounded-2xl bg-white shadow-sm">
						<button type="button" onClick={() => setAbierta(on ? -1 : n)} className="flex w-full items-center gap-2 p-2.5 text-left text-xs font-bold text-slate-900">
							<span className="flex-1">{String(i.pregunta || "Pregunta sin texto")}</span>
							<ChevronDown className={cn("size-3.5 shrink-0 text-slate-400 transition-transform", on && "rotate-180")} />
						</button>
						<AnimatePresence initial={false}>
							{on && (
								<motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
									<div className="flex flex-col gap-1.5 px-2.5 pb-2.5 text-[10px] leading-snug text-slate-600">
										{parrafos.map((p, k) => {
											const lineas = p.split("\n");
											return lineas.every((l) => l.startsWith("- ")) ? (
												<ul key={k} className="list-disc pl-4">
													{lineas.map((l, j) => <li key={j}>{l.slice(2)}</li>)}
												</ul>
											) : (
												<p key={k}>
													{lineas.map((l, j) => (l.startsWith("- ") ? <span key={j} className="block pl-2">• {l.slice(2)}</span> : <span key={j} className="block">{l}</span>))}
												</p>
											);
										})}
										{accion && (
											<span className={cn("mt-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[10px] font-bold", accion.cls)}>
												<accion.icon className="size-3.5" /> {accion.label}
											</span>
										)}
									</div>
								</motion.div>
							)}
						</AnimatePresence>
					</motion.div>
				);
			})}
		</div>
	);
}
