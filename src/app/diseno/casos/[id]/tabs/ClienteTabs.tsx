"use client";

// Pestañas Consultas (chat con el cliente) e Informe (informe periódico) del caso (demo).
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Bell, Check, Download, FileText, Loader2, Lock, Mail, MessagesSquare, Newspaper, Paperclip, Plus, Save, Send, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Avatar, btn, Chip, type Tone, WhatsAppIcon } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { type Consulta, ETAPAS_CASO } from "../detalle";
import { Field, fecha, fechaHora, hoyISO, IconBtn, inputCls, Modal, TabHeader, type TabProps, tarjeta, textareaCls, Vacio } from "../piezas";

// ── Consultas ──────────────────────────────────────────────────────

const ESTADO_CONSULTA: Record<Consulta["estado"], Tone> = { Pendiente: "amber", Abierta: "blue", Cerrada: "slate" };

export function ConsultasTab({ d, set, cliente }: TabProps) {
	const [sel, setSel] = useState<number | null>(d.consultas[0]?.id ?? null);
	const [texto, setTexto] = useState("");
	const [nueva, setNueva] = useState<string | null>(null);
	const fin = useRef<HTMLDivElement>(null);
	const c = d.consultas.find((x) => x.id === sel);
	const n = c?.mensajes.length ?? 0;
	useEffect(() => {
		if (n) fin.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
	}, [n]);
	const upd = (id: number, fn: (c: Consulta) => Consulta) => set((x) => ({ ...x, consultas: x.consultas.map((y) => (y.id === id ? fn(y) : y)) }));
	const enviar = (archivo?: string) => {
		if (!c || (!texto.trim() && !archivo)) return;
		upd(c.id, (y) => ({ ...y, estado: "Abierta", mensajes: [...y.mensajes, { id: Date.now(), de: "estudio", texto: texto.trim(), fecha: hoyISO(), archivo }] }));
		setTexto("");
	};

	return (
		<div className={cn(tarjeta, "p-0")}>
			<div className="grid min-h-[480px] md:grid-cols-[280px_minmax(0,1fr)]">
				{/* Lista */}
				<div className={cn("border-slate-100 p-4 md:border-r", c && "hidden md:block")}>
					<TabHeader icon={MessagesSquare} tone="blue" title="Consultas">
						<button type="button" className={cn(btn.primary, "h-10")} onClick={() => setNueva("")}>
							<Plus className="size-4" />
							Nueva
						</button>
					</TabHeader>
					{d.consultas.length === 0 ? (
						<Vacio icon={MessagesSquare} titulo="Sin consultas" texto="No hay consultas del cliente aún." />
					) : (
						<ul className="flex flex-col gap-1">
							{d.consultas.map((x) => {
								const ult = x.mensajes[x.mensajes.length - 1];
								return (
									<li key={x.id}>
										<button type="button" onClick={() => setSel(x.id)} className={cn("relative w-full rounded-2xl p-3 text-left transition", sel === x.id ? "" : "hover:bg-slate-50")}>
											{sel === x.id && <motion.span layoutId="consulta-sel" className="absolute inset-0 rounded-2xl bg-[#E6F5F7]" />}
											<span className="relative flex items-center justify-between gap-2">
												<span className="truncate text-sm font-semibold text-slate-900">{x.asunto}</span>
												<Chip tone={ESTADO_CONSULTA[x.estado]}>{x.estado}</Chip>
											</span>
											{ult && (
												<span className="relative mt-1 block truncate text-xs text-slate-600">
													{ult.de === "cliente" ? "Cliente: " : "Vos: "}
													{ult.texto || "Archivo adjunto"}
												</span>
											)}
										</button>
									</li>
								);
							})}
						</ul>
					)}
				</div>

				{/* Conversación */}
				{c ? (
					<div className="flex min-w-0 flex-col">
						<div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2">
							<IconBtn label="Volver a la lista" onClick={() => setSel(null)}>
								<ArrowLeft className="size-4 md:hidden" />
								<X className="hidden size-4 md:block" />
							</IconBtn>
							<Avatar name={cliente} size="sm" />
							<div className="min-w-0 flex-1">
								<p className="truncate text-sm font-semibold text-slate-900">{c.asunto}</p>
								<p className="text-xs text-slate-500">{cliente}</p>
							</div>
							{c.estado !== "Cerrada" && (
								<button type="button" className={btn.ghost} onClick={() => (upd(c.id, (y) => ({ ...y, estado: "Cerrada" })), toast.success("Consulta cerrada"))}>
									<Lock className="size-4" />
									Cerrar consulta
								</button>
							)}
						</div>
						<div className="flex max-h-[420px] flex-1 flex-col gap-2 overflow-y-auto bg-slate-50/60 p-4">
							<AnimatePresence initial={false}>
								{c.mensajes.map((m) => (
									<motion.div key={m.id} initial={{ opacity: 0, y: 10, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={cn("max-w-[80%] rounded-2xl px-3.5 py-2 text-sm shadow-sm", m.de === "estudio" ? "self-end rounded-br-md bg-[#07808E] text-white" : "self-start rounded-bl-md bg-white text-slate-800")}>
										{m.texto && <p className="whitespace-pre-line">{m.texto}</p>}
										{m.archivo && (
											<button type="button" onClick={() => toast.success("Descargando…")} className={cn("mt-1 inline-flex min-h-10 items-center gap-1.5 rounded-xl px-2 text-xs font-semibold", m.de === "estudio" ? "bg-white/15" : "bg-slate-100")}>
												<FileText className="size-4" />
												{m.archivo}
											</button>
										)}
										<p className={cn("mt-0.5 text-right text-[11px]", m.de === "estudio" ? "text-white/80" : "text-slate-500")}>{fechaHora(m.fecha)}</p>
									</motion.div>
								))}
							</AnimatePresence>
							<div ref={fin} />
						</div>
						{c.estado === "Cerrada" ? (
							<p className="flex items-center justify-center gap-2 border-t border-slate-100 p-4 text-sm font-medium text-slate-600">
								<Lock className="size-4" />
								Esta consulta está cerrada
							</p>
						) : (
							<form
								onSubmit={(e) => {
									e.preventDefault();
									enviar();
								}}
								className="flex items-end gap-2 border-t border-slate-100 p-3"
							>
								<IconBtn label="Adjuntar archivo" onClick={() => enviar("documento.pdf")}>
									<Paperclip className="size-4" />
								</IconBtn>
								<label htmlFor="msg" className="sr-only">
									Mensaje
								</label>
								<textarea
									id="msg"
									rows={1}
									value={texto}
									onChange={(e) => setTexto(e.target.value)}
									onKeyDown={(e) => {
										if (e.key === "Enter" && !e.shiftKey) {
											e.preventDefault();
											enviar();
										}
									}}
									placeholder="Escribí tu mensaje..."
									className={cn(textareaCls, "min-h-11 flex-1")}
								/>
								<button type="submit" aria-label="Enviar mensaje" className={cn(btn.primary, "w-11 px-0")} disabled={!texto.trim()}>
									<Send className="size-4" />
								</button>
							</form>
						)}
					</div>
				) : (
					<div className="hidden flex-col items-center justify-center gap-2 p-8 text-center md:flex">
						<MessagesSquare className="size-10 text-slate-300" />
						<p className="font-semibold text-slate-800">Seleccioná una consulta</p>
						<p className="max-w-xs text-sm text-slate-600">Elegí una consulta de la lista para ver los mensajes y responder al cliente.</p>
					</div>
				)}
			</div>
			<Modal
				open={nueva !== null}
				onClose={() => setNueva(null)}
				title="Nueva consulta"
				footer={
					<>
						<button type="button" className={btn.secondary} onClick={() => setNueva(null)}>
							Cancelar
						</button>
						<button
							type="button"
							className={btn.primary}
							onClick={() => {
								if (!nueva?.trim()) return void toast.error("Escribí el asunto");
								const id = Date.now();
								set((x) => ({ ...x, consultas: [{ id, asunto: nueva.trim(), estado: "Abierta", mensajes: [] }, ...x.consultas] }));
								setSel(id);
								setNueva(null);
								toast.success("Consulta creada");
							}}
						>
							Crear consulta
						</button>
					</>
				}
			>
				<Field label="Asunto">{(id) => <input id={id} autoFocus className={inputCls} value={nueva ?? ""} onChange={(e) => setNueva(e.target.value)} />}</Field>
			</Modal>
		</div>
	);
}

// ── Informe ────────────────────────────────────────────────────────

export function InformeTab({ d, set, cliente }: TabProps) {
	const [exp, setExp] = useState(d.expedientes[0]?.id ?? 0);
	const [inc, setInc] = useState(d.incapacidad);
	const [guardando, setGuardando] = useState<"" | "guardando" | "guardado">("");
	const [envio, setEnvio] = useState<string | null>(null);
	const expediente = d.expedientes.find((e) => e.id === exp);
	const t = useRef<ReturnType<typeof setTimeout>>(undefined);

	const cambiarInc = (v: string) => {
		setInc(v);
		setGuardando("guardando");
		clearTimeout(t.current);
		t.current = setTimeout(() => {
			set((x) => ({ ...x, incapacidad: v }));
			setGuardando("guardado");
		}, 700);
	};
	const registrar = (enviado: boolean, canal: string) => set((x) => ({ ...x, informes: [{ id: Date.now(), fecha: hoyISO(), enviado, canal }, ...x.informes] }));

	return (
		<div className="grid gap-4 xl:grid-cols-2">
			<div className={tarjeta}>
				<TabHeader icon={Newspaper} title="Estado actual del caso" sub="Es el informe trimestral que recibe el cliente" />
				<div className="flex flex-col gap-4">
					<Field label="Seleccionar expediente" hint="El N° del informe (cabecera del PDF) se toma del CUIJ del expediente seleccionado.">
						{(id) => (
							<select id={id} className={inputCls} value={exp} onChange={(e) => setExp(Number(e.target.value))}>
								{d.expedientes.map((e) => (
									<option key={e.id} value={e.id}>
										{e.cuij?.trim() || e.titulo}
									</option>
								))}
							</select>
						)}
					</Field>
					<Field
						label="Porcentaje de incapacidad"
						hint={
							<span className="flex items-center gap-1.5">
								Dejalo vacío si aún no se determinó. Se guarda automáticamente.
								{guardando === "guardando" && <Loader2 className="size-3 animate-spin" />}
								{guardando === "guardado" && (
									<span className="inline-flex items-center gap-0.5 font-semibold text-emerald-700">
										<Check className="size-3" />
										Guardado
									</span>
								)}
							</span>
						}
					>
						{(id) => <input id={id} inputMode="decimal" className={inputCls} placeholder="Ej: 35" value={inc} onChange={(e) => cambiarInc(e.target.value)} />}
					</Field>
					<Field label="Estado actual">{(id) => <textarea id={id} rows={6} className={textareaCls} value={d.estadoActual} onChange={(e) => set((x) => ({ ...x, estadoActual: e.target.value }))} />}</Field>
					<div className="flex flex-wrap gap-2">
						<button type="button" className={btn.primary} onClick={() => setEnvio(d.expedientes.length ? `${cliente.split(" ")[0].toLowerCase()}@correo.com` : "")}>
							<Mail className="size-4" />
							{d.informes.length ? "Reenviar al cliente" : "Enviar al cliente"}
						</button>
						<button type="button" className={cn(btn.secondary, "text-emerald-700")} onClick={() => (registrar(true, "WhatsApp"), toast.success("Informe enviado por WhatsApp"))}>
							<WhatsAppIcon className="size-4" />
							WhatsApp
						</button>
						<button type="button" className={btn.secondary} onClick={() => (registrar(true, "Push"), toast.success("Notificación push enviada a la app"))}>
							<Bell className="size-4" />
							Push
						</button>
						<button type="button" title="Guarda esta versión en el historial sin mandarla" className={btn.secondary} onClick={() => (registrar(false, "—"), toast.success("Guardado en el historial"))}>
							<Save className="size-4" />
							Guardar
						</button>
						<button type="button" title="Descarga el PDF sin guardarlo" className={btn.secondary} onClick={() => toast.success("Descargando PDF…")}>
							<Download className="size-4" />
							Descargar
						</button>
					</div>
				</div>
			</div>

			<div className="flex flex-col gap-4">
				{/* Vista previa */}
				<div className={cn(tarjeta, "overflow-hidden p-0")}>
					<div className="bg-[#0B6E7A] px-5 py-4 text-white">
						<p className="text-xs font-semibold uppercase tracking-wide text-[#BDEFF4]">Vista previa · Informe periódico</p>
						<p className="mt-1 text-lg font-bold">N° {expediente?.cuij ?? d.numero}</p>
					</div>
					<dl className="grid grid-cols-2 gap-3 p-5 text-sm">
						<div>
							<dt className="text-xs text-slate-500">Cliente</dt>
							<dd className="font-semibold text-slate-900">{cliente}</dd>
						</div>
						<div>
							<dt className="text-xs text-slate-500">Etapa</dt>
							<dd className="font-semibold text-slate-900">{ETAPAS_CASO[d.stageId - 1]}</dd>
						</div>
						<div>
							<dt className="text-xs text-slate-500">Incapacidad</dt>
							<dd className="font-semibold text-slate-900">{inc ? `${inc} %` : "A determinar"}</dd>
						</div>
						<div>
							<dt className="text-xs text-slate-500">Fecha</dt>
							<dd className="font-semibold text-slate-900">{fecha(hoyISO())}</dd>
						</div>
						<div className="col-span-2">
							<dt className="text-xs text-slate-500">Estado actual</dt>
							<dd className="mt-1 whitespace-pre-line leading-relaxed text-slate-800">{d.estadoActual}</dd>
						</div>
					</dl>
				</div>
				{/* Historial */}
				<div className={tarjeta}>
					<TabHeader icon={FileText} tone="slate" title="Historial de informes" />
					{d.informes.length === 0 ? (
						<p className="text-sm text-slate-600">Todavía no se generó ningún informe para este caso.</p>
					) : (
						<ul className="flex flex-col gap-2">
							<AnimatePresence initial={false}>
								{d.informes.map((i, k) => (
									<motion.li key={i.id} layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-100 p-3">
										<span className="min-w-0 flex-1 text-sm">
											<span className="font-semibold text-slate-900">{fechaHora(i.fecha)}</span>
											<span className="block text-xs text-slate-500">{i.enviado ? `Enviado · ${i.canal}` : "Sin enviar"}</span>
										</span>
										{k === 0 && <Chip tone="teal">Último</Chip>}
										<button type="button" className={btn.ghost} onClick={() => toast.info("Abriendo PDF…")}>
											Ver PDF
										</button>
										<button type="button" className={btn.ghost} onClick={() => (registrar(true, "Email"), toast.success("Informe reenviado"))}>
											Reenviar
										</button>
									</motion.li>
								))}
							</AnimatePresence>
						</ul>
					)}
				</div>
			</div>

			<Modal
				open={envio !== null}
				onClose={() => setEnvio(null)}
				title={d.informes.length ? "Reenviar informe al cliente" : "Enviar informe al cliente"}
				description="Se guarda el informe como se ve en la vista previa y queda en el historial. El cliente recibe el email “Te hemos enviado tu informe periódico” con el link."
				footer={
					<>
						<button type="button" className={btn.secondary} onClick={() => setEnvio(null)}>
							Cancelar
						</button>
						<button type="button" className={btn.primary} disabled={!envio?.trim()} onClick={() => (registrar(true, "Email"), setEnvio(null), toast.success(`Informe enviado a ${envio}`))}>
							<Send className="size-4" />
							Enviar
						</button>
					</>
				}
			>
				<Field label="Email del destinatario">{(id) => <input id={id} type="email" className={inputCls} placeholder="cliente@ejemplo.com" value={envio ?? ""} onChange={(e) => setEnvio(e.target.value)} />}</Field>
			</Modal>
		</div>
	);
}
