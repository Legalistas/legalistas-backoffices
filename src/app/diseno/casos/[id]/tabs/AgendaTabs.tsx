"use client";

// Pestañas Eventos y Plazos del detalle del caso (demo).
import { AnimatePresence, motion } from "framer-motion";
import { CalendarClock, CalendarDays, Check, ChevronDown, Clock, FileText, MapPin, Pencil, Plus, Trash2, Users, Wrench, X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { toast } from "sonner";
import { BotonFiltros, FiltrosActivos } from "@/components/nuevo/TablaDatos";
import { Avatar, btn, Chip, TONES, type Tone } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { ABOGADOS } from "../../datos";
import { type Evento, JURISDICCIONES, type Plazo, TIPOS_EVENTO, type TipoEvento } from "../detalle";
import { diasHasta, Field, fecha, IconBtn, inputCls, itemAnim, Modal, Switch, TabHeader, type TabProps, tarjeta, textareaCls, Vacio } from "../piezas";
import { expLabel } from "./ExpedientesTabs";

const TIPO_EV: Record<TipoEvento, { tone: Tone; icon: React.ComponentType<{ className?: string }> }> = {
	Audiencia: { tone: "blue", icon: Users },
	Pericia: { tone: "violet", icon: FileText },
	Reunión: { tone: "teal", icon: CalendarDays },
};
const ESTADO_EV: Record<Evento["estado"], Tone> = { pendiente: "amber", reprogramado: "violet", completado: "emerald" };

// ── Eventos ────────────────────────────────────────────────────────

export function EventosTab({ d, set }: TabProps) {
	const [tipos, setTipos] = useState<string[]>([]);
	const [subs, setSubs] = useState<string[]>([]);
	const [estados, setEstados] = useState<string[]>([]);
	const [edit, setEdit] = useState<Evento | "nuevo" | null>(null);
	const lista = d.eventos.filter((e) => (!tipos.length || tipos.includes(e.tipo)) && (!subs.length || subs.includes(e.subtipo)) && (!estados.length || estados.includes(e.estado))).sort((a, b) => a.fecha.localeCompare(b.fecha));
	const tiposVisibles = (tipos.length ? tipos : Object.keys(TIPOS_EVENTO)) as TipoEvento[];
	const limpiar = () => (setTipos([]), setSubs([]), setEstados([]));
	const chips = [
		...tipos.map((t) => ({ id: `t-${t}`, label: `Tipo: ${t}`, quitar: () => (setTipos(tipos.filter((x) => x !== t)), setSubs(subs.filter((s) => !(TIPOS_EVENTO[t as TipoEvento] as readonly string[]).includes(s)))) })),
		...subs.map((s) => ({ id: `s-${s}`, label: `Subtipo: ${s}`, quitar: () => setSubs(subs.filter((x) => x !== s)) })),
		...estados.map((e) => ({ id: `e-${e}`, label: `Estado: ${e[0].toUpperCase()}${e.slice(1)}`, quitar: () => setEstados(estados.filter((x) => x !== e)) })),
	];
	const activos = d.eventos.filter((e) => e.estado !== "completado").length;

	return (
		<div className={tarjeta}>
			<TabHeader icon={CalendarDays} tone="blue" title="Eventos" sub={`${activos} activos, ${d.eventos.length - activos} completados`}>
				<BotonFiltros
					grupos={[
						{ id: "tipo", label: "Tipo", opciones: Object.keys(TIPOS_EVENTO).map((t) => ({ value: t, label: t, dot: TONES[TIPO_EV[t as TipoEvento].tone].dot })), valor: tipos, onChange: (v) => (setTipos(v), setSubs(subs.filter((s) => (v.length ? v : Object.keys(TIPOS_EVENTO)).some((t) => (TIPOS_EVENTO[t as TipoEvento] as readonly string[]).includes(s))))) },
						{ id: "subtipo", label: "Subtipo", opciones: [...new Set(tiposVisibles.flatMap((t) => TIPOS_EVENTO[t]))].map((x) => ({ value: x, label: x })), valor: subs, onChange: setSubs },
						{ id: "estado", label: "Estado", opciones: (["pendiente", "reprogramado", "completado"] as const).map((x) => ({ value: x, label: `${x[0].toUpperCase()}${x.slice(1)}`, dot: TONES[ESTADO_EV[x]].dot })), valor: estados, onChange: setEstados },
					]}
					onLimpiar={limpiar}
				/>
				<button type="button" className={btn.primary} onClick={() => setEdit("nuevo")} disabled={!d.expedientes.length} title={d.expedientes.length ? undefined : "Creá primero un expediente en la pestaña Expedientes"}>
					<Plus className="size-4" />
					Nuevo evento
				</button>
			</TabHeader>
			{chips.length > 0 && (
				<div className="mb-4">
					<FiltrosActivos chips={chips} onLimpiar={limpiar} />
				</div>
			)}
			{lista.length === 0 ? (
				<Vacio icon={CalendarDays} titulo={d.eventos.length ? "Sin resultados" : "No hay eventos registrados"} texto={d.eventos.length ? "No hay eventos del tipo seleccionado." : "Creá un evento para gestionar pericias y audiencias."} />
			) : (
				<ul className="grid gap-3 md:grid-cols-2">
					<AnimatePresence initial={false}>
						{lista.map((e) => {
							const t = TIPO_EV[e.tipo];
							const exp = d.expedientes.find((x) => x.id === e.expedienteId);
							const f = new Date(`${e.fecha}T12:00:00`);
							return (
								<motion.li key={e.id} {...itemAnim} whileHover={{ y: -3 }} className={cn("flex flex-col gap-3 rounded-2xl border bg-gradient-to-br p-4", TONES[t.tone].card, e.estado === "completado" ? "border-slate-100 opacity-75" : "border-slate-200")}>
									<div className="flex items-start gap-3">
										<div className={cn("flex w-14 shrink-0 flex-col items-center rounded-xl py-1.5", TONES[t.tone].tile)}>
											<span className="text-[11px] font-semibold uppercase">{f.toLocaleDateString("es-AR", { month: "short" })}</span>
											<span className="text-xl font-bold leading-none">{f.getDate()}</span>
										</div>
										<div className="min-w-0 flex-1">
											<div className="flex flex-wrap gap-1.5">
												<Chip tone={t.tone}>
													<t.icon className="size-3" />
													{e.tipo} · {e.subtipo}
												</Chip>
												<Chip tone={ESTADO_EV[e.estado]}>{e.estado}</Chip>
											</div>
											<p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
												<Clock className="size-4 text-slate-500" />
												{e.hora} h
											</p>
											<p className="flex items-center gap-1.5 text-sm text-slate-600">
												<MapPin className="size-4 text-slate-500" />
												{e.lugar}
											</p>
										</div>
									</div>
									<div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
										<span className="inline-flex items-center gap-1.5">
											<Avatar name={e.responsable} size="sm" />
											{e.responsable}
										</span>
										<span>Cliente: {e.asistencia}</span>
										{exp && <span className="truncate">{expLabel(exp)}</span>}
										{e.agendado && <span className="font-medium text-[#07707C]">En el calendario</span>}
									</div>
									{e.observaciones && <p className="rounded-xl bg-white/70 px-3 py-2 text-sm text-slate-700">{e.observaciones}</p>}
									<div className="flex justify-end gap-1">
										{e.estado !== "completado" && (
											<button type="button" className={btn.ghost} onClick={() => (set((x) => ({ ...x, eventos: x.eventos.map((y) => (y.id === e.id ? { ...y, estado: "completado" } : y)) })), toast.success("Evento completado"))}>
												<Check className="size-4" />
												Completar
											</button>
										)}
										<IconBtn label="Editar evento" onClick={() => setEdit(e)}>
											<Pencil className="size-4" />
										</IconBtn>
										<IconBtn label="Eliminar evento" tone="danger" onClick={() => (set((x) => ({ ...x, eventos: x.eventos.filter((y) => y.id !== e.id) })), toast.success("Evento eliminado"))}>
											<Trash2 className="size-4" />
										</IconBtn>
									</div>
								</motion.li>
							);
						})}
					</AnimatePresence>
				</ul>
			)}
			{edit && (
				<EventoModal
					d={d}
					ev={edit === "nuevo" ? null : edit}
					onClose={() => setEdit(null)}
					onSave={(e) => {
						set((x) => ({ ...x, eventos: x.eventos.some((y) => y.id === e.id) ? x.eventos.map((y) => (y.id === e.id ? e : y)) : [...x.eventos, e] }));
						toast.success(edit === "nuevo" ? (e.agendado ? "Evento creado y agendado en el calendario" : "Evento creado") : "Evento actualizado");
						setEdit(null);
					}}
				/>
			)}
		</div>
	);
}

function EventoModal({ d, ev, onClose, onSave }: { d: TabProps["d"]; ev: Evento | null; onClose: () => void; onSave: (e: Evento) => void }) {
	const [f, setF] = useState<Evento>(
		ev ?? { id: Date.now(), expedienteId: d.expedientes[0]?.id ?? 0, tipo: "Audiencia", subtipo: "", fecha: "", hora: "09:00", lugar: "", responsable: ABOGADOS[0], estado: "pendiente", asistencia: "Sin confirmar", observaciones: "", agendado: true },
	);
	const guardar = () => {
		if (!f.subtipo) return void toast.error("Seleccioná un subtipo");
		if (!f.fecha) return void toast.error("Elegí la fecha del evento");
		onSave(f);
	};
	return (
		<Modal
			open
			onClose={onClose}
			wide
			title={ev ? "Editar evento" : "Nuevo evento"}
			description="Audiencia o pericia vinculada a un expediente"
			footer={
				<>
					<button type="button" className={btn.secondary} onClick={onClose}>
						Cancelar
					</button>
					<button type="button" className={btn.primary} onClick={guardar}>
						{ev ? "Actualizar evento" : "Guardar evento"}
					</button>
				</>
			}
		>
			<p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Información del evento</p>
			<div className="grid gap-4 sm:grid-cols-3">
				<Field label="Expediente" className="sm:col-span-3">
					{(id) => (
						<select id={id} className={inputCls} value={f.expedienteId} onChange={(e) => setF({ ...f, expedienteId: Number(e.target.value) })}>
							{d.expedientes.map((x) => (
								<option key={x.id} value={x.id}>
									{expLabel(x)}
								</option>
							))}
						</select>
					)}
				</Field>
				<Field label="Tipo" required>
					{(id) => (
						<select id={id} className={inputCls} value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value as TipoEvento, subtipo: "" })}>
							{Object.keys(TIPOS_EVENTO).map((t) => (
								<option key={t}>{t}</option>
							))}
						</select>
					)}
				</Field>
				<Field label="Subtipo" required className="sm:col-span-2">
					{(id) => (
						<select id={id} className={inputCls} value={f.subtipo} onChange={(e) => setF({ ...f, subtipo: e.target.value })}>
							<option value="">Seleccionar subtipo</option>
							{TIPOS_EVENTO[f.tipo].map((s) => (
								<option key={s}>{s}</option>
							))}
						</select>
					)}
				</Field>
			</div>
			<p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Fecha y configuración</p>
			<div className="grid gap-4 sm:grid-cols-2">
				<Field label="Fecha">{(id) => <input id={id} type="date" className={inputCls} value={f.fecha} onChange={(e) => setF({ ...f, fecha: e.target.value })} />}</Field>
				<Field label="Hora">{(id) => <input id={id} type="time" className={inputCls} value={f.hora} onChange={(e) => setF({ ...f, hora: e.target.value })} />}</Field>
				<Field label="Lugar" hint={f.tipo === "Audiencia" ? "Dirección del juzgado: se le avisa al cliente" : "Consultorio, link de la videollamada, etc."}>
					{(id) => <input id={id} className={inputCls} value={f.lugar} onChange={(e) => setF({ ...f, lugar: e.target.value })} />}
				</Field>
				<Field label="Responsable" hint="El cliente recibe el aviso en la app para confirmar asistencia.">
					{(id) => (
						<select id={id} className={inputCls} value={f.responsable} onChange={(e) => setF({ ...f, responsable: e.target.value })}>
							{ABOGADOS.map((a) => (
								<option key={a}>{a}</option>
							))}
						</select>
					)}
				</Field>
			</div>
			<Field label="Observaciones">{(id) => <textarea id={id} rows={2} className={textareaCls} placeholder="Notas adicionales..." value={f.observaciones} onChange={(e) => setF({ ...f, observaciones: e.target.value })} />}</Field>
			<div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-2">
				<div>
					<p className="text-sm font-semibold text-slate-800">Agendar al Calendario</p>
					<p className="text-xs text-slate-500">Crear evento en el calendario del responsable</p>
				</div>
				<Switch label="Agendar al Calendario" checked={f.agendado} onChange={(v) => setF({ ...f, agendado: v })} />
			</div>
		</Modal>
	);
}

// ── Plazos ─────────────────────────────────────────────────────────

const ESTADO_PL: Record<Plazo["estado"], Tone> = { pendiente: "amber", cumplido: "emerald", vencido: "rose" };
const TIPOS_PLAZO = [
	{ label: "Traslado (5 días)", dias: 5 },
	{ label: "Ofrecimiento de prueba (10 días)", dias: 10 },
	{ label: "Contestación de demanda (15 días)", dias: 15 },
	{ label: "Expresión de agravios (10 días)", dias: 10 },
	{ label: "Revocatoria (3 días)", dias: 3 },
];

/** Suma días hábiles salteando fines de semana (demo: sin feriados). */
function sumarHabiles(desde: string, n: number) {
	const d = new Date(`${desde}T12:00:00`);
	let k = 0;
	while (k < n) {
		d.setDate(d.getDate() + 1);
		if (d.getDay() !== 0 && d.getDay() !== 6) k++;
	}
	return d.toISOString().slice(0, 10);
}

export function PlazosTab({ d, set }: TabProps) {
	const [estados, setEstados] = useState<string[]>([]);
	const [abierto, setAbierto] = useState<number | null>(null);
	const [nuevo, setNuevo] = useState(false);
	const [ajuste, setAjuste] = useState<Plazo | null>(null);
	const [aj, setAj] = useState({ fecha: "", motivo: "" });
	const lista = d.plazos.filter((p) => !estados.length || estados.includes(p.estado)).sort((a, b) => a.vence.localeCompare(b.vence));
	const activos = d.plazos.filter((p) => p.estado !== "cumplido").length;
	const upd = (id: number, cambios: Partial<Plazo>) => set((x) => ({ ...x, plazos: x.plazos.map((p) => (p.id === id ? { ...p, ...cambios } : p)) }));

	return (
		<div className={tarjeta}>
			<TabHeader icon={CalendarClock} tone="rose" title="Plazos" sub={`${activos} activos, ${d.plazos.length - activos} cumplidos`}>
				<BotonFiltros
					grupos={[{ id: "estado", label: "Estado", opciones: (["pendiente", "cumplido", "vencido"] as const).map((x) => ({ value: x, label: `${x[0].toUpperCase()}${x.slice(1)}`, dot: TONES[ESTADO_PL[x]].dot })), valor: estados, onChange: setEstados }]}
					onLimpiar={() => setEstados([])}
				/>
				<button type="button" className={btn.primary} onClick={() => setNuevo(true)} disabled={!d.expedientes.length}>
					<Plus className="size-4" />
					Nuevo plazo
				</button>
			</TabHeader>
			{estados.length > 0 && (
				<div className="mb-4">
					<FiltrosActivos chips={estados.map((e) => ({ id: e, label: `Estado: ${e[0].toUpperCase()}${e.slice(1)}`, quitar: () => setEstados(estados.filter((x) => x !== e)) }))} onLimpiar={() => setEstados([])} />
				</div>
			)}
			{lista.length === 0 ? (
				<Vacio icon={CalendarClock} titulo={d.plazos.length ? "Sin resultados" : "No hay plazos registrados"} texto={d.plazos.length ? "No hay plazos con los filtros aplicados." : "Creá un plazo para controlar vencimientos procesales."} />
			) : (
				<ul className="flex flex-col gap-2">
					<AnimatePresence initial={false}>
						{lista.map((p) => {
							const n = diasHasta(p.vence);
							const tono: Tone = p.estado === "cumplido" ? "emerald" : n < 0 ? "rose" : n <= 2 ? "rose" : n <= 5 ? "amber" : "teal";
							const exp = d.expedientes.find((e) => e.id === p.expedienteId);
							return (
								<motion.li key={p.id} {...itemAnim} className="overflow-hidden rounded-2xl border border-slate-100 bg-white">
									<div className="flex flex-wrap items-center gap-3 p-3">
										<div className={cn("flex w-16 shrink-0 flex-col items-center rounded-xl py-1.5 text-center", TONES[tono].soft)}>
											<span className="text-lg font-bold leading-none">{p.estado === "cumplido" ? "✓" : n}</span>
											<span className="text-[11px] font-semibold">{p.estado === "cumplido" ? "listo" : n === 1 || n === -1 ? "día" : "días"}</span>
										</div>
										<div className="min-w-0 flex-1">
											<p className="font-semibold text-slate-900">{p.titulo}</p>
											<p className="text-xs text-slate-500">
												Vence {fecha(p.vence)} · {p.tipoPlazo} · {exp ? expLabel(exp) : ""}
											</p>
											{p.ajuste && <p className="text-xs font-medium text-amber-800">Fecha ajustada a mano: {p.ajuste}</p>}
										</div>
										<label className="sr-only" htmlFor={`estado-${p.id}`}>
											Estado del plazo
										</label>
										<select id={`estado-${p.id}`} value={p.estado} onChange={(e) => (upd(p.id, { estado: e.target.value as Plazo["estado"] }), toast.success("Estado actualizado"))} className={cn("h-10 rounded-full px-3 text-xs font-semibold ring-1 ring-inset", TONES[ESTADO_PL[p.estado]].chip)}>
											<option value="pendiente">Pendiente</option>
											<option value="cumplido">Cumplido</option>
											<option value="vencido">Vencido</option>
										</select>
										<div className="flex">
											<IconBtn label="Ajustar fecha" onClick={() => (setAjuste(p), setAj({ fecha: p.vence, motivo: "" }))}>
												<Wrench className="size-4" />
											</IconBtn>
											<IconBtn label="Eliminar" tone="danger" onClick={() => (set((x) => ({ ...x, plazos: x.plazos.filter((y) => y.id !== p.id) })), toast.success("Plazo eliminado"))}>
												<Trash2 className="size-4" />
											</IconBtn>
											<IconBtn label={abierto === p.id ? "Ocultar cálculo" : "Ver cálculo"} onClick={() => setAbierto(abierto === p.id ? null : p.id)}>
												<motion.span animate={{ rotate: abierto === p.id ? 180 : 0 }}>
													<ChevronDown className="size-4" />
												</motion.span>
											</IconBtn>
										</div>
									</div>
									<AnimatePresence initial={false}>
										{abierto === p.id && (
											<motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
												<div className="border-t border-slate-100 bg-slate-50 px-4 py-3 text-sm text-slate-700">
													<p className="font-semibold text-slate-900">Detalle del cálculo automático</p>
													<p className="mt-1">
														Notificación: {fecha(p.notificacion)} · Inicio cómputo: día hábil siguiente · {p.dias} {p.tipoDias.toLowerCase()}
													</p>
													<p>Días excluidos del cómputo: {p.excluidos.join(", ")}</p>
													{p.prorroga && <p className="mt-1 font-medium text-amber-800">Prórroga por día inhábil: el último día caía en un día inhábil y se prorrogó al siguiente día hábil.</p>}
													<p className="mt-1 text-xs text-slate-500">Aviso {p.aviso === 0 ? "solo el día que vence" : `${p.aviso} día${p.aviso > 1 ? "s" : ""} antes`}, a las 8:00, a los dos abogados del caso.</p>
												</div>
											</motion.div>
										)}
									</AnimatePresence>
								</motion.li>
							);
						})}
					</AnimatePresence>
				</ul>
			)}
			{nuevo && <PlazoModal d={d} onClose={() => setNuevo(false)} onSave={(p) => (set((x) => ({ ...x, plazos: [...x.plazos, p] })), toast.success("Plazo creado y agendado en el calendario"), setNuevo(false))} />}
			<Modal
				open={!!ajuste}
				onClose={() => setAjuste(null)}
				title="Ajustar fecha de vencimiento"
				description="El ajuste manual sobreescribe el cálculo automático. Documentá bien el motivo."
				footer={
					<>
						<button type="button" className={btn.secondary} onClick={() => setAjuste(null)}>
							Cancelar
						</button>
						<button
							type="button"
							className={cn(btn.primary, "disabled:opacity-50")}
							disabled={aj.motivo.trim().length < 10}
							onClick={() => {
								if (ajuste) upd(ajuste.id, { vence: aj.fecha, ajuste: aj.motivo.trim() });
								setAjuste(null);
								toast.success("Fecha ajustada");
							}}
						>
							Guardar ajuste
						</button>
					</>
				}
			>
				<Field label="Nueva fecha de vencimiento">{(id) => <input id={id} type="date" className={inputCls} value={aj.fecha} onChange={(e) => setAj({ ...aj, fecha: e.target.value })} />}</Field>
				<Field label="Motivo" hint="Mínimo 10 caracteres. Este motivo quedará registrado para auditoría.">
					{(id) => <textarea id={id} rows={3} className={textareaCls} placeholder="Ej: Feriado extraordinario por..., Suspensión judicial por..." value={aj.motivo} onChange={(e) => setAj({ ...aj, motivo: e.target.value })} />}
				</Field>
			</Modal>
		</div>
	);
}

function PlazoModal({ d, onClose, onSave }: { d: TabProps["d"]; onClose: () => void; onSave: (p: Plazo) => void }) {
	const [f, setF] = useState({ expedienteId: d.expedientes[0]?.id ?? 0, circ: JURISDICCIONES[0], tipo: TIPOS_PLAZO[0].label, otro: false, titulo: "", modo: "calcular" as "calcular" | "cargar", dias: "5", tipoDias: "Días hábiles" as Plazo["tipoDias"], notif: new Date().toISOString().slice(0, 10), vence: "", aviso: 2 });
	const diasN = f.otro ? Number(f.dias) || 0 : (TIPOS_PLAZO.find((t) => t.label === f.tipo)?.dias ?? 5);
	const calculado = f.modo === "calcular" ? (f.tipoDias === "Días hábiles" ? sumarHabiles(f.notif, diasN) : new Date(new Date(`${f.notif}T12:00:00`).getTime() + diasN * 86_400_000).toISOString().slice(0, 10)) : f.vence;
	const guardar = () => {
		if (!f.titulo.trim()) return void toast.error("Poné un nombre al plazo");
		if (!calculado) return void toast.error("Falta la fecha de vencimiento");
		onSave({ id: Date.now(), expedienteId: f.expedienteId, titulo: f.titulo.trim(), tipoPlazo: f.otro ? `Otro (${diasN} días)` : f.tipo, notificacion: f.notif, dias: diasN, tipoDias: f.tipoDias, vence: calculado, estado: "pendiente", aviso: f.aviso, excluidos: ["Sábados y domingos"], prorroga: false });
	};
	return (
		<Modal
			open
			onClose={onClose}
			wide
			title="Nuevo plazo procesal"
			description="Cargá la notificación y el sistema calcula el vencimiento"
			footer={
				<>
					<button type="button" className={btn.secondary} onClick={onClose}>
						Cancelar
					</button>
					<button type="button" className={btn.primary} onClick={guardar}>
						Crear plazo
					</button>
				</>
			}
		>
			<div className="grid gap-4 sm:grid-cols-2">
				<Field label="Expediente">
					{(id) => (
						<select id={id} className={inputCls} value={f.expedienteId} onChange={(e) => setF({ ...f, expedienteId: Number(e.target.value) })}>
							{d.expedientes.map((x) => (
								<option key={x.id} value={x.id}>
									{expLabel(x)}
								</option>
							))}
						</select>
					)}
				</Field>
				<Field label="Circunscripción">
					{(id) => (
						<select id={id} className={inputCls} value={f.circ} onChange={(e) => setF({ ...f, circ: e.target.value })}>
							{JURISDICCIONES.map((j) => (
								<option key={j}>{j}</option>
							))}
						</select>
					)}
				</Field>
				<Field label="Tipo de plazo">
					{(id) => (
						<select id={id} className={inputCls} value={f.otro ? "otro" : f.tipo} onChange={(e) => setF({ ...f, otro: e.target.value === "otro", tipo: e.target.value === "otro" ? f.tipo : e.target.value })}>
							{TIPOS_PLAZO.map((t) => (
								<option key={t.label}>{t.label}</option>
							))}
							<option value="otro">Otro (cargo los días a mano)</option>
						</select>
					)}
				</Field>
				<Field label="Nombre del plazo">{(id) => <input id={id} className={inputCls} placeholder="Ej: Vencimiento contestación de agravios" value={f.titulo} onChange={(e) => setF({ ...f, titulo: e.target.value })} />}</Field>
			</div>
			<div role="radiogroup" aria-label="Modo" className="inline-flex w-fit rounded-2xl bg-slate-100 p-1">
				{(["calcular", "cargar"] as const).map((m) => (
					<button key={m} type="button" role="radio" aria-checked={f.modo === m} onClick={() => setF({ ...f, modo: m })} className={cn("relative h-10 rounded-xl px-4 text-sm font-semibold", f.modo === m ? "text-[#065F69]" : "text-slate-600")}>
						{f.modo === m && <motion.span layoutId="modo-plazo" className="absolute inset-0 rounded-xl bg-white shadow-sm" />}
						<span className="relative">{m === "calcular" ? "Calcular desde la notificación" : "Cargar el vencimiento"}</span>
					</button>
				))}
			</div>
			{f.modo === "calcular" ? (
				<div className="grid gap-4 sm:grid-cols-3">
					<Field label="Días">{(id) => <input id={id} type="number" min={1} className={inputCls} placeholder="Ej: 10" value={f.otro ? f.dias : diasN} disabled={!f.otro} onChange={(e) => setF({ ...f, dias: e.target.value })} />}</Field>
					<Field label="Cómputo">
						{(id) => (
							<select id={id} className={inputCls} value={f.tipoDias} onChange={(e) => setF({ ...f, tipoDias: e.target.value as Plazo["tipoDias"] })}>
								<option>Días hábiles</option>
								<option>Días corridos</option>
							</select>
						)}
					</Field>
					<Field label="Notificación">{(id) => <input id={id} type="date" className={inputCls} value={f.notif} onChange={(e) => setF({ ...f, notif: e.target.value })} />}</Field>
					<p className="text-xs text-slate-500 sm:col-span-3">Notificación: el día que llegó la cédula o la notificación electrónica. El plazo empieza a correr el día hábil siguiente y se saltean fines de semana, feriados y ferias judiciales.</p>
				</div>
			) : (
				<Field label="Último día del plazo" hint="Vencimiento: el último día para presentar. Se guarda tal cual, sin cálculo.">
					{(id) => <input id={id} type="date" className={inputCls} value={f.vence} onChange={(e) => setF({ ...f, vence: e.target.value })} />}
				</Field>
			)}
			{calculado && (
				<motion.p key={calculado} initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="rounded-2xl bg-[#E6F5F7] px-4 py-3 text-sm font-semibold text-[#065F69]">
					Vence el {fecha(calculado)}
				</motion.p>
			)}
			<Field label="Aviso" hint="El aviso llega a las 8:00 a los dos abogados del caso, y otra vez el día del vencimiento. El vencimiento se agenda solo en el calendario.">
				{(id) => (
					<select id={id} className={inputCls} value={f.aviso} onChange={(e) => setF({ ...f, aviso: Number(e.target.value) })}>
						{[0, 1, 2, 3, 5].map((n) => (
							<option key={n} value={n}>
								{n === 0 ? "Solo el día que vence" : `${n} día${n > 1 ? "s" : ""} antes`}
							</option>
						))}
					</select>
				)}
			</Field>
		</Modal>
	);
}
