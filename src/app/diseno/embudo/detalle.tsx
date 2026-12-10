"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
	ArrowLeft,
	Briefcase,
	Calendar,
	CalendarCheck,
	CalendarClock,
	CalendarPlus,
	CheckCircle2,
	Clock,
	Download,
	ExternalLink,
	FilePlus2,
	FileText,
	Globe,
	History,
	Loader2,
	Mail,
	MapPin,
	Megaphone,
	Pencil,
	Phone,
	ShieldCheck,
	Sparkles,
	Star,
	Stethoscope,
	StickyNote,
	Tag,
	Trash2,
	UserRound,
	XCircle,
	type LucideIcon,
} from "lucide-react";
import type React from "react";
import { useState } from "react";
import { toast } from "sonner";
import { Avatar, btn, Chip, EmptyState, TONES, type Tone, WhatsAppIcon } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { COL_ESTILO, selectCls, useAfuera } from "./comun";
import { canal, COLUMNAS, fecha, fechaCorta, hora, type Lead, persona, servicio, type TipoLog, TIPOS_REUNION, tituloColumna } from "./datos";

const STATUS: Record<Lead["status"], { label: string; tone: Tone; icon: LucideIcon }> = {
	IN_PROGRESS: { label: "En Progreso", tone: "teal", icon: Clock },
	WON: { label: "Ganado", tone: "emerald", icon: CheckCircle2 },
	LOST: { label: "Perdido", tone: "rose", icon: XCircle },
};
const LOG: Record<TipoLog, { label: string; icon: LucideIcon; tone: Tone }> = {
	CREATED: { label: "Creación", icon: Sparkles, tone: "blue" },
	EMAIL: { label: "Email", icon: Mail, tone: "violet" },
	CALL: { label: "Llamada", icon: Phone, tone: "emerald" },
	MEETING: { label: "Reunión", icon: CalendarCheck, tone: "amber" },
	NOTE: { label: "Nota", icon: StickyNote, tone: "amber" },
	TASK: { label: "Tarea", icon: CheckCircle2, tone: "teal" },
	STATUS_CHANGE: { label: "Cambio de Estado", icon: Tag, tone: "teal" },
	OTHER: { label: "Otro", icon: History, tone: "slate" },
};
type TabId = "notas" | "actividades" | "documentos" | "timeline" | "ia";
const AHORA = "2026-12-09T12:00";

function Info({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value?: React.ReactNode }) {
	return (
		<div className="flex items-start gap-2.5">
			<Icon className="mt-0.5 size-4 shrink-0 text-[#07808E]" />
			<div className="min-w-0">
				<dt className="text-xs text-slate-500">{label}</dt>
				<dd className="text-sm font-medium text-slate-900">{value || "—"}</dd>
			</div>
		</div>
	);
}

function MasOpciones() {
	const [open, setOpen] = useState(false);
	const ref = useAfuera<HTMLDivElement>(open, () => setOpen(false));
	return (
		<div ref={ref} className="relative">
			<button type="button" aria-label="Más opciones" aria-expanded={open} className={cn(btn.secondary, "w-11 px-0")} onClick={() => setOpen((o) => !o)}>
				<Globe className="size-4" />
			</button>
			<AnimatePresence>
				{open && (
					<motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }} style={{ originX: 1, originY: 0 }} className="absolute right-0 top-full z-40 mt-1 w-48 rounded-xl border border-slate-200 bg-white p-1 shadow-xl">
						<button type="button" className="flex h-10 w-full items-center gap-2 rounded-lg px-3 text-sm hover:bg-slate-50" onClick={() => (setOpen(false), toast.success("Email reenviado al cliente"))}>
							<Mail className="size-4" /> Reenviar email
						</button>
						<a href="#tramite" className="flex h-10 w-full items-center gap-2 rounded-lg px-3 text-sm hover:bg-slate-50" onClick={() => setOpen(false)}>
							<ExternalLink className="size-4" /> Web de trámite
						</a>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}

export function DetalleLead({
	lead,
	onClose,
	actualizar,
	onMove,
	onEdit,
	onAgendar,
}: {
	lead: Lead;
	onClose: () => void;
	actualizar: (fn: (l: Lead) => Lead) => void;
	onMove: (col: number) => void;
	onEdit: () => void;
	onAgendar: () => void;
}) {
	const [tab, setTab] = useState<TabId>("notas");
	const [nota, setNota] = useState("");
	const [ia, setIa] = useState("");
	const [iaRes, setIaRes] = useState<string | null>(null);
	const [iaCargando, setIaCargando] = useState(false);
	const st = STATUS[lead.status];
	const est = COL_ESTILO[lead.columnId];

	const TABS: { id: TabId; label: string; icon: LucideIcon; count?: number }[] = [
		{ id: "notas", label: "Notas", icon: StickyNote },
		{ id: "actividades", label: "Actividades", icon: CalendarCheck, count: lead.reuniones.length || undefined },
		{ id: "documentos", label: "Documentos", icon: FileText },
		{ id: "timeline", label: "Línea de tiempo", icon: History },
		{ id: "ia", label: "Analizar con IA", icon: Sparkles },
	];

	const guardarNota = (texto: string) => {
		if (!texto.trim()) return;
		actualizar((l) => ({ ...l, notas: [{ id: Date.now(), texto: texto.trim(), autor: "Vos", fecha: AHORA }, ...l.notas], logs: [{ id: Date.now(), tipo: "NOTE", titulo: "Nota agregada", autor: "Vos", fecha: AHORA }, ...l.logs] }));
	};
	const agregarDoc = (nombre: string, categoria: string) => {
		actualizar((l) => ({ ...l, documentos: [{ id: Date.now(), nombre, categoria, peso: "96 KB", fecha: AHORA }, ...l.documentos] }));
		toast.success(`${nombre} agregado`);
	};
	const analizar = () => {
		setIaCargando(true);
		setIaRes(null);
		setTimeout(() => {
			setIaCargando(false);
			setIaRes(
				`Servicio sugerido: ${servicio(lead.servicioId)}.\nFactibilidad: alta, hay ${lead.lesion ? `lesión acreditable (${lead.lesion.toLowerCase()})` : "relación laboral acreditable"}.\nPróximo paso: pedir DNI, denuncia y certificado médico; coordinar videollamada con ${persona(lead.abogRespId ?? 21)}.`,
			);
		}, 1300);
	};

	return (
		<div className="flex flex-col gap-5">
			{/* Encabezado */}
			<div className="flex items-start gap-3">
				<button type="button" aria-label="Volver" className={cn(btn.secondary, "w-11 shrink-0 px-0")} onClick={onClose}>
					<ArrowLeft className="size-4" />
				</button>
				<div className="min-w-0 flex-1">
					<div className="flex items-center gap-1">
						<h2 className="truncate text-xl font-bold tracking-tight text-slate-900 md:text-2xl">{lead.nombre}</h2>
						<motion.button
							type="button"
							whileTap={{ scale: 0.8, rotate: -15 }}
							aria-pressed={lead.favorito}
							aria-label="Favorito"
							onClick={() => actualizar((l) => ({ ...l, favorito: !l.favorito }))}
							className={cn(btn.icon, lead.favorito && "text-amber-500 hover:text-amber-600")}
						>
							<Star className={cn("size-5", lead.favorito && "fill-current")} />
						</motion.button>
					</div>
					<p className="flex items-center gap-1.5 text-sm text-slate-600">
						<MapPin className="size-4 text-[#07808E]" />
						{lead.provincia} - {lead.ciudad} · Lead #{lead.id}
					</p>
				</div>
			</div>

			<div className="flex flex-wrap items-center gap-2">
				<motion.span key={lead.status} initial={{ scale: 0.8 }} animate={{ scale: 1 }} className={cn("inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-bold ring-1 ring-inset", TONES[st.tone].chip)}>
					<st.icon className="size-4" />
					{st.label}
				</motion.span>
				<label className="min-w-0 flex-1 sm:flex-none">
					<span className="sr-only">Cambiar etapa</span>
					<select value={lead.columnId} onChange={(e) => onMove(Number(e.target.value))} className={cn(selectCls, "sm:w-60")}>
						{COLUMNAS.map((c) => (
							<option key={c.id} value={c.id}>
								{c.titulo}
							</option>
						))}
					</select>
				</label>
				<button type="button" aria-label="Programar reunión" title="Programar reunión" className={cn(btn.secondary, "w-11 px-0")} onClick={onAgendar}>
					<Calendar className="size-4" />
				</button>
				<button type="button" aria-label="Editar" title="Editar" className={cn(btn.secondary, "w-11 px-0")} onClick={onEdit}>
					<Pencil className="size-4" />
				</button>
				<MasOpciones />
				<a href="#whatsapp" aria-label="Escribir por WhatsApp" className={cn(btn.secondary, "w-11 px-0 text-emerald-700")}>
					<WhatsAppIcon className="size-4" />
				</a>
				<a href={`tel:${lead.telefono.replace(/\s|-/g, "")}`} aria-label="Llamar" className={cn(btn.secondary, "w-11 px-0")}>
					<Phone className="size-4" />
				</a>
			</div>

			<div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
				{/* Resumen y equipo */}
				<aside className="flex flex-col gap-4 lg:order-last">
					<section className="rounded-2xl border border-slate-200 p-4">
						<h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">Resumen del lead</h3>
						<div className="mb-3 flex items-center gap-3">
							<Avatar name={lead.nombre} />
							<div className="min-w-0 text-sm">
								<p className="font-semibold text-slate-900">{lead.nombre}</p>
								<p className="truncate text-slate-600">{lead.email}</p>
								<p className="text-slate-600">{lead.telefono}</p>
							</div>
						</div>
						<motion.button
							type="button"
							layout
							whileTap={{ scale: 0.97 }}
							aria-pressed={lead.docCompleta}
							onClick={() => actualizar((l) => ({ ...l, docCompleta: !l.docCompleta }))}
							className={cn("mb-3 flex w-full items-start gap-2.5 rounded-xl border p-3 text-left transition", lead.docCompleta ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50")}
						>
							{lead.docCompleta ? <CheckCircle2 className="size-5 shrink-0 text-emerald-600" /> : <XCircle className="size-5 shrink-0 text-amber-600" />}
							<span>
								<span className={cn("block text-sm font-semibold", lead.docCompleta ? "text-emerald-800" : "text-amber-900")}>Documentación completa</span>
								<span className={cn("block text-xs", lead.docCompleta ? "text-emerald-700" : "text-amber-800")}>
									{lead.docCompleta ? "Listo para avanzar" : "No puede moverse a Ganado hasta completar la documentación"}
								</span>
							</span>
						</motion.button>
						<dl className="grid gap-3">
							<Info icon={Tag} label="Etapa" value={<Chip tone={est.tone}>{tituloColumna(lead.columnId)}</Chip>} />
							<Info icon={CalendarClock} label="Fecha de accidente" value={fecha(lead.accidente)} />
							<Info icon={Briefcase} label="Servicio" value={servicio(lead.servicioId)} />
							{lead.art && <Info icon={ShieldCheck} label="ART" value={lead.art} />}
							{lead.seguro && <Info icon={ShieldCheck} label="Seguro" value={lead.seguro} />}
							{lead.lesion && <Info icon={Stethoscope} label="Lesión" value={lead.lesion} />}
							<Info icon={Megaphone} label="Canal de origen" value={canal(lead.canalId)} />
							<Info icon={CalendarPlus} label="Fecha de creación" value={fecha(lead.creado)} />
						</dl>
					</section>
					<section className="rounded-2xl border border-slate-200 p-4">
						<h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">Equipo asignado</h3>
						<ul className="grid gap-3">
							{[
								{ rol: "Vendedor", id: lead.vendedorId },
								{ rol: "Abogado interno", id: lead.abogInternoId },
								{ rol: "Abogado responsable", id: lead.abogRespId },
							].map((p) => (
								<li key={p.rol} className="flex items-center gap-2.5">
									{p.id ? <Avatar name={persona(p.id)} size="sm" /> : <UserRound className="size-7 rounded-xl bg-slate-100 p-1.5 text-slate-400" />}
									<div className="min-w-0 text-sm">
										<p className="text-xs text-slate-500">{p.rol}</p>
										<p className="truncate font-medium text-slate-900">{p.id ? persona(p.id) : "Sin asignar"}</p>
									</div>
								</li>
							))}
						</ul>
					</section>
					<button type="button" className={cn(btn.secondary, "text-indigo-700")} onClick={() => toast.success("Acceso al portal enviado al cliente")}>
						<Globe className="size-4" />
						Portal de Cliente
					</button>
				</aside>

				{/* Pestañas */}
				<div className="min-w-0">
					<div role="tablist" className="flex gap-1 overflow-x-auto rounded-2xl bg-slate-100/80 p-1">
						{TABS.map((t) => {
							const on = tab === t.id;
							return (
								<button key={t.id} type="button" role="tab" aria-selected={on} onClick={() => setTab(t.id)} className={cn("relative flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold", on ? "text-[#065F69]" : "text-slate-600 hover:text-slate-900")}>
									{on && <motion.span layoutId="tab-detalle" className="absolute inset-0 rounded-xl bg-white shadow-sm" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
									<t.icon className="relative size-4" />
									<span className="relative">{t.label}</span>
									{t.count && <span className="relative rounded-full bg-slate-200 px-1.5 text-xs">{t.count}</span>}
								</button>
							);
						})}
					</div>

					<AnimatePresence mode="wait">
						<motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }} className="mt-4">
							{tab === "notas" && (
								<div className="flex flex-col gap-3">
									<label>
										<span className="sr-only">Nueva nota</span>
										<textarea value={nota} onChange={(e) => setNota(e.target.value)} rows={3} placeholder="Escribí tu nota… Usá @ para mencionar" className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-[#09A4B5] focus:ring-4 focus:ring-[#09A4B5]/15" />
									</label>
									<button type="button" disabled={!nota.trim()} className={cn(btn.primary, "self-end disabled:opacity-50")} onClick={() => (guardarNota(nota), setNota(""))}>
										Guardar nota
									</button>
									<ul className="flex flex-col gap-2">
										<AnimatePresence initial={false}>
											{lead.notas.map((n) => (
												<motion.li key={n.id} layout initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: 30 }} className="flex gap-3 rounded-2xl bg-amber-50/60 p-3 ring-1 ring-amber-100">
													<Avatar name={n.autor} size="sm" />
													<div className="min-w-0 flex-1">
														<p className="text-xs text-slate-500">
															<strong className="text-slate-800">{n.autor}</strong> · {fechaCorta(n.fecha)} {hora(n.fecha)}
														</p>
														<p className="mt-0.5 text-sm text-slate-800">{n.texto}</p>
													</div>
													<button type="button" aria-label="Eliminar nota" className={cn(btn.icon, "hover:bg-rose-50 hover:text-rose-700")} onClick={() => actualizar((l) => ({ ...l, notas: l.notas.filter((x) => x.id !== n.id) }))}>
														<Trash2 className="size-4" />
													</button>
												</motion.li>
											))}
										</AnimatePresence>
									</ul>
									{lead.notas.length === 0 && <EmptyState icon={StickyNote} text="Todavía no hay notas." />}
								</div>
							)}

							{tab === "actividades" && (
								<div className="flex flex-col gap-3">
									<button type="button" className={cn(btn.secondary, "self-start")} onClick={onAgendar}>
										<CalendarPlus className="size-4" /> Programar reunión
									</button>
									{lead.reuniones.length === 0 ? (
										<EmptyState icon={CalendarCheck} text="No hay reuniones programadas." />
									) : (
										<div className="overflow-x-auto">
											<table className="w-full min-w-[640px] text-left text-sm">
												<thead>
													<tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wide text-slate-500">
														{["Fecha", "Hora", "Nota", "Tipo", "Abog. Responsable", "Miembro", "Acción"].map((h) => (
															<th key={h} className="px-2 py-2">
																{h}
															</th>
														))}
													</tr>
												</thead>
												<tbody>
													{lead.reuniones.map((r) => (
														<tr key={r.id} className="border-b border-slate-100">
															<td className="px-2 py-2 tabular-nums">{fechaCorta(r.fecha)}</td>
															<td className="px-2 py-2 tabular-nums">{hora(r.fecha)}</td>
															<td className="px-2 py-2">{r.nota}</td>
															<td className="px-2 py-2">
																<Chip tone={r.tipo === "POWER_MEETING" ? "violet" : r.tipo === "VIDEO_CALL" ? "blue" : "amber"}>{TIPOS_REUNION.find((t) => t.id === r.tipo)?.nombre}</Chip>
															</td>
															<td className="px-2 py-2">{persona(r.abogadoId)}</td>
															<td className="px-2 py-2">{r.miembro}</td>
															<td className="px-1 py-1">
																<div className="flex">
																	<motion.button
																		type="button"
																		whileTap={{ scale: 0.85 }}
																		aria-pressed={r.realizada}
																		aria-label={r.realizada ? "Reunión realizada" : "Marcar como realizada"}
																		title={r.realizada ? "Reunión ya marcada como realizada — cuenta en el KPI" : "Marcar como realizada (cuenta en KPI de videollamadas)"}
																		className={cn(btn.icon, r.realizada && "text-emerald-600")}
																		onClick={() => actualizar((l) => ({ ...l, reuniones: l.reuniones.map((x) => (x.id === r.id ? { ...x, realizada: !x.realizada } : x)) }))}
																	>
																		<CheckCircle2 className={cn("size-4", r.realizada && "fill-emerald-100")} />
																	</motion.button>
																	<a href="#whatsapp" aria-label="Enviar WhatsApp" className={cn(btn.icon, "text-emerald-700")}>
																		<WhatsAppIcon className="size-4" />
																	</a>
																	<button type="button" aria-label="Editar reunión" className={btn.icon} onClick={onAgendar}>
																		<Pencil className="size-4" />
																	</button>
																</div>
															</td>
														</tr>
													))}
												</tbody>
											</table>
										</div>
									)}
								</div>
							)}

							{tab === "documentos" && (
								<div className="flex flex-col gap-3">
									<div className="flex flex-wrap gap-2">
										<button type="button" className={btn.secondary} onClick={() => agregarDoc("Certificado_medico.pdf", "Médico")}>
											<FilePlus2 className="size-4" /> Agregar documento
										</button>
										<button type="button" className={btn.secondary} onClick={() => agregarDoc("Carta_Poder_SRT.pdf", "SRT")}>
											<FileText className="size-4" /> Carta Poder SRT
										</button>
										<button type="button" className={btn.secondary} onClick={() => agregarDoc("Acepta_Patrocinio.pdf", "SRT")}>
											<FileText className="size-4" /> Acepta Patrocinio
										</button>
									</div>
									<ul className="flex flex-col gap-2">
										<AnimatePresence initial={false}>
											{lead.documentos.map((d) => (
												<motion.li key={d.id} layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, x: 30 }} className="flex items-center gap-3 rounded-2xl border border-slate-200 p-2.5">
													<span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
														<FileText className="size-5" />
													</span>
													<div className="min-w-0 flex-1">
														<p className="truncate text-sm font-semibold text-slate-900">{d.nombre}</p>
														<p className="text-xs text-slate-500">
															{d.categoria} · {d.peso} · {fechaCorta(d.fecha)}
														</p>
													</div>
													<button type="button" aria-label={`Descargar ${d.nombre}`} className={btn.icon}>
														<Download className="size-4" />
													</button>
													<button type="button" aria-label={`Eliminar ${d.nombre}`} className={cn(btn.icon, "hover:bg-rose-50 hover:text-rose-700")} onClick={() => actualizar((l) => ({ ...l, documentos: l.documentos.filter((x) => x.id !== d.id) }))}>
														<Trash2 className="size-4" />
													</button>
												</motion.li>
											))}
										</AnimatePresence>
									</ul>
									{lead.documentos.length === 0 && <EmptyState icon={FileText} text="Sin documentos cargados." />}
								</div>
							)}

							{tab === "timeline" && (
								<ol className="relative flex flex-col gap-4 before:absolute before:bottom-2 before:left-[17px] before:top-2 before:w-0.5 before:bg-slate-200">
									{lead.logs.map((g, i) => {
										const c = LOG[g.tipo];
										return (
											<motion.li key={`${g.id}-${i}`} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="relative flex gap-3">
												<span className={cn("relative z-10 flex size-9 shrink-0 items-center justify-center rounded-xl ring-4 ring-white", TONES[c.tone].soft)}>
													<c.icon className="size-4" />
												</span>
												<div className="min-w-0 pt-0.5">
													<p className="text-sm font-semibold text-slate-900">
														{g.titulo} <span className="font-normal text-slate-500">· {c.label}</span>
													</p>
													{g.descripcion && <p className="text-sm text-slate-700">{g.descripcion}</p>}
													<p className="mt-0.5 text-xs text-slate-500">
														{fechaCorta(g.fecha)} {hora(g.fecha)} — {g.autor}
													</p>
												</div>
											</motion.li>
										);
									})}
								</ol>
							)}

							{tab === "ia" && (
								<div className="flex flex-col gap-3">
									<label>
										<span className="mb-1.5 block text-sm font-medium text-slate-700">Pegá lo que contó el cliente</span>
										<textarea value={ia} onChange={(e) => setIa(e.target.value)} rows={4} placeholder="Ej: No se asesoró con un abogado, escribió pero no recibió respuesta. Se le acalambraba la pierna…" className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-[#09A4B5] focus:ring-4 focus:ring-[#09A4B5]/15" />
									</label>
									<button type="button" className={cn(btn.primary, "self-start")} onClick={analizar} disabled={iaCargando}>
										{iaCargando ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
										Analizar
									</button>
									<AnimatePresence>
										{iaRes && (
											<motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-2xl bg-gradient-to-br from-violet-50 to-white p-4 ring-1 ring-violet-200">
												<p className="whitespace-pre-line text-sm text-slate-800">{iaRes}</p>
												<button type="button" className={cn(btn.secondary, "mt-3")} onClick={() => (guardarNota(iaRes), toast.success("Guardado en Notas"))}>
													<StickyNote className="size-4" /> Guardar en Notas
												</button>
											</motion.div>
										)}
									</AnimatePresence>
								</div>
							)}
						</motion.div>
					</AnimatePresence>
				</div>
			</div>
		</div>
	);
}

/** Panel lateral ancho para el detalle (el Drawer del kit es angosto para tantas secciones). */
export function PanelDetalle({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
	return (
		<AnimatePresence>
			{open && (
				<div className="fixed inset-0 z-50">
					<motion.button type="button" aria-label="Cerrar" className="absolute inset-0 bg-slate-900/30 backdrop-blur-[2px]" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
					<motion.aside
						role="dialog"
						aria-label={title}
						className="absolute inset-y-0 right-0 w-full max-w-4xl overflow-y-auto bg-white p-5 shadow-2xl md:p-6"
						initial={{ x: "100%" }}
						animate={{ x: 0 }}
						exit={{ x: "100%" }}
						transition={{ type: "spring", stiffness: 320, damping: 34 }}
					>
						{children}
					</motion.aside>
				</div>
			)}
		</AnimatePresence>
	);
}
