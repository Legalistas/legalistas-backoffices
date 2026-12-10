"use client";

// Pestañas Liquidación, Información (Partes / SRT / Asistencia) y Línea de tiempo (demo).
import { AnimatePresence, motion } from "framer-motion";
import {
	Briefcase,
	Calculator,
	CalendarCheck2,
	CalendarClock,
	CalendarDays,
	CheckCircle2,
	ExternalLink,
	FileBadge,
	FileSignature,
	FileText,
	FolderOpen,
	Handshake,
	History,
	Mail,
	Newspaper,
	Pencil,
	Plus,
	RefreshCw,
	Send,
	StickyNote,
	Trash2,
	Users,
} from "lucide-react";
import type React from "react";
import { useState } from "react";
import { toast } from "sonner";
import { Avatar, btn, Chip, TONES, type Tone, WhatsAppIcon } from "@/components/nuevo/ui";
import { BotonFiltros, FiltrosActivos } from "@/components/nuevo/TablaDatos";
import { cn } from "@/lib/utils";
import { type Hito, type Parte, SERVICIOS_ART, TIPOS_PARTE } from "../detalle";
import { Field, fechaHora, IconBtn, inputCls, itemAnim, Modal, TabHeader, type TabProps, tarjeta, Vacio } from "../piezas";
import { expLabel } from "./ExpedientesTabs";

// ── Liquidación ────────────────────────────────────────────────────

export function LiquidacionTab({ d }: TabProps) {
	const [exp, setExp] = useState(d.expedientes[0]?.id ?? 0);
	const [girando, setGirando] = useState(false);
	return (
		<div className={tarjeta}>
			<TabHeader icon={Calculator} tone="emerald" title="Liquidación" sub="Accidente de trabajo (LRT)" />
			<div className="rounded-2xl bg-gradient-to-br from-emerald-50 to-white p-4 ring-1 ring-emerald-100">
				<p className="text-sm text-slate-700">Elegí el expediente: la calculadora trae la fecha del accidente, la incapacidad y la edad del cliente a esa fecha. Al guardar, el PDF queda en la carpeta Liquidaciones del caso.</p>
				<div className="mt-3 flex flex-wrap items-end gap-2">
					<Field label="Expediente" className="min-w-0 flex-1 basis-60">
						{(id) => (
							<select id={id} className={inputCls} value={exp} onChange={(e) => setExp(Number(e.target.value))}>
								{d.expedientes.map((e) => (
									<option key={e.id} value={e.id}>
										{expLabel(e)}
									</option>
								))}
							</select>
						)}
					</Field>
					<button type="button" className={btn.primary} onClick={() => toast.info("En el backoffice se abre la calculadora con los datos del expediente")}>
						<Calculator className="size-4" />
						Calcular liquidación
					</button>
				</div>
			</div>
			<div className="mt-5 flex items-center justify-between">
				<h3 className="text-sm font-semibold text-slate-900">Liquidaciones guardadas</h3>
				<IconBtn label="Actualizar" onClick={() => (setGirando(true), setTimeout(() => setGirando(false), 700))}>
					<RefreshCw className={cn("size-4", girando && "animate-spin")} />
				</IconBtn>
			</div>
			{d.liquidaciones.length === 0 ? (
				<p className="mt-2 text-sm text-slate-600">Todavía no hay liquidaciones guardadas. Cada vez que guardes desde la calculadora queda una versión nueva acá; las anteriores no se pisan.</p>
			) : (
				<ul className="mt-2 flex flex-col gap-2">
					{d.liquidaciones.map((l) => (
						<li key={l.nombre} className="flex items-center gap-3 rounded-2xl border border-slate-100 p-3 hover:bg-slate-50">
							<span className="flex size-10 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
								<FileText className="size-5" />
							</span>
							<div className="min-w-0 flex-1">
								<p className="truncate text-sm font-semibold text-slate-900">{l.nombre}</p>
								<p className="text-xs text-slate-500">
									{fechaHora(l.fecha)} · {l.peso}
								</p>
							</div>
							<button type="button" className={btn.secondary} onClick={() => toast.info("Abriendo PDF…")}>
								<ExternalLink className="size-4" />
								Ver
							</button>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}

// ── Información ────────────────────────────────────────────────────

type Sub = "partes" | "srt" | "asistencia";

export function InformacionTab(props: TabProps) {
	const { d } = props;
	const muestraSrt = SERVICIOS_ART.includes(d.servicioId) && d.stageId === 2;
	const subs = [
		{ key: "partes" as Sub, label: "Partes", icon: Users },
		...(muestraSrt ? [{ key: "srt" as Sub, label: "SRT", icon: FileBadge }] : []),
		{ key: "asistencia" as Sub, label: "Asistencia a la entrada", icon: CalendarCheck2 },
	];
	const [sub, setSub] = useState<Sub>("partes");
	const actual = subs.some((s) => s.key === sub) ? sub : "partes";
	return (
		<div className="grid gap-4 md:grid-cols-[220px_minmax(0,1fr)]">
			<nav aria-label="Información de la causa" className="flex gap-1 overflow-x-auto rounded-3xl bg-white p-2 shadow-sm ring-1 ring-slate-200/80 md:flex-col md:self-start">
				{subs.map((s) => (
					<button key={s.key} type="button" aria-current={actual === s.key ? "page" : undefined} onClick={() => setSub(s.key)} className={cn("relative flex min-h-11 shrink-0 items-center gap-2 rounded-2xl px-3 text-left text-sm font-semibold", actual === s.key ? "text-[#065F69]" : "text-slate-600 hover:text-slate-900")}>
						{actual === s.key && <motion.span layoutId="sub-info" className="absolute inset-0 rounded-2xl bg-[#E6F5F7]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
						<s.icon className="relative size-4" />
						<span className="relative">{s.label}</span>
					</button>
				))}
				{!muestraSrt && <p className="hidden px-3 pt-2 text-xs text-slate-500 md:block">SRT aparece en causas de Accidente de Trabajo en etapa Administrativa.</p>}
			</nav>
			<AnimatePresence mode="wait">
				<motion.div key={actual} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }} className="min-w-0">
					{actual === "partes" && <PartesView {...props} />}
					{actual === "srt" && <SrtView {...props} />}
					{actual === "asistencia" && <AsistenciaView {...props} />}
				</motion.div>
			</AnimatePresence>
		</div>
	);
}

const TONO_PARTE: Record<Parte["tipo"], Tone> = { Actor: "teal", Demandado: "rose", "Tercero citado en garantía": "amber", Testigo: "blue", Perito: "violet" };

function PartesView({ d, set }: TabProps) {
	const [edit, setEdit] = useState<Parte | null>(null);
	const vacia: Parte = { id: 0, tipo: "Testigo", nombre: "", documento: "", provincia: "Santa Fe", ciudad: "", cp: "", direccion: "", telefono: "", expedienteId: null, catalogo: false };
	const guardar = () => {
		if (!edit?.nombre.trim()) return void toast.error("Cargá el nombre o la razón social");
		const nueva = edit.id === 0;
		set((x) => ({ ...x, partes: nueva ? [...x.partes, { ...edit, id: Date.now() }] : x.partes.map((p) => (p.id === edit.id ? edit : p)) }));
		toast.success(nueva ? "Parte agregada" : "Parte actualizada");
		setEdit(null);
	};
	return (
		<div className={tarjeta}>
			<TabHeader icon={Users} tone="violet" title="Partes del caso" sub={`${d.partes.length} partes`}>
				<button type="button" className={btn.primary} onClick={() => setEdit(vacia)}>
					<Plus className="size-4" />
					Agregar parte
				</button>
			</TabHeader>
			{d.partes.length === 0 ? (
				<Vacio icon={Users} titulo="No hay partes registradas" texto="Agregá las partes involucradas en el caso." />
			) : (
				<ul className="grid gap-3 lg:grid-cols-2">
					<AnimatePresence initial={false}>
						{d.partes.map((p) => {
							const exp = d.expedientes.find((e) => e.id === p.expedienteId);
							return (
								<motion.li key={p.id} {...itemAnim} whileHover={{ y: -3 }} className="flex gap-3 rounded-2xl border border-slate-100 bg-slate-50/50 p-4 hover:bg-white hover:shadow-md">
									<Avatar name={p.nombre} />
									<div className="min-w-0 flex-1">
										<div className="flex flex-wrap gap-1.5">
											<Chip tone={TONO_PARTE[p.tipo]}>{p.tipo}</Chip>
											{!p.catalogo && <Chip tone="slate">Carga suelta</Chip>}
										</div>
										<p className="mt-1 font-semibold text-slate-900">{p.nombre}</p>
										<p className="text-xs text-slate-600">Doc. {p.documento || "—"}</p>
										<p className="text-xs text-slate-600">
											{p.direccion}, {p.ciudad} ({p.cp}), {p.provincia}
										</p>
										<p className="text-xs text-slate-600">{p.telefono}</p>
										<p className="mt-1 text-xs font-medium text-slate-500">{exp ? expLabel(exp) : "Sin vincular (general del caso)"}</p>
									</div>
									<div className="flex flex-col">
										<IconBtn label="Editar parte" onClick={() => setEdit(p)}>
											<Pencil className="size-4" />
										</IconBtn>
										<IconBtn label="Eliminar parte" tone="danger" onClick={() => (set((x) => ({ ...x, partes: x.partes.filter((y) => y.id !== p.id) })), toast.success("Parte eliminada"))}>
											<Trash2 className="size-4" />
										</IconBtn>
									</div>
								</motion.li>
							);
						})}
					</AnimatePresence>
				</ul>
			)}
			<Modal
				open={!!edit}
				onClose={() => setEdit(null)}
				wide
				title={edit?.id ? "Editar parte" : "Nueva parte"}
				description="Parte involucrada en el caso"
				footer={
					<>
						<button type="button" className={btn.secondary} onClick={() => setEdit(null)}>
							Cancelar
						</button>
						<button type="button" className={btn.primary} onClick={guardar}>
							{edit?.id ? "Guardar cambios" : "Agregar parte"}
						</button>
					</>
				}
			>
				{edit && (
					<>
						<p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Vinculación</p>
						<Field label="Expediente vinculado">
							{(id) => (
								<select id={id} className={inputCls} value={edit.expedienteId ?? ""} onChange={(e) => setEdit({ ...edit, expedienteId: e.target.value ? Number(e.target.value) : null })}>
									<option value="">Sin vincular (general del caso)</option>
									{d.expedientes.map((e) => (
										<option key={e.id} value={e.id}>
											{expLabel(e)}
										</option>
									))}
								</select>
							)}
						</Field>
						<p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Identificación</p>
						<div className="grid gap-4 sm:grid-cols-2">
							<Field label="Nombre" className="sm:col-span-2">
								{(id) => <input id={id} className={inputCls} placeholder="Nombre completo o razón social" value={edit.nombre} onChange={(e) => setEdit({ ...edit, nombre: e.target.value })} />}
							</Field>
							<Field label="Tipo de parte">
								{(id) => (
									<select id={id} className={inputCls} value={edit.tipo} onChange={(e) => setEdit({ ...edit, tipo: e.target.value as Parte["tipo"] })}>
										{TIPOS_PARTE.map((t) => (
											<option key={t}>{t}</option>
										))}
									</select>
								)}
							</Field>
							<Field label="Nro. de documento">{(id) => <input id={id} className={inputCls} placeholder="Ej: 30-12345678-9" value={edit.documento} onChange={(e) => setEdit({ ...edit, documento: e.target.value })} />}</Field>
						</div>
						<p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Domicilio</p>
						<div className="grid gap-4 sm:grid-cols-3">
							<Field label="Provincia">{(id) => <input id={id} className={inputCls} value={edit.provincia} onChange={(e) => setEdit({ ...edit, provincia: e.target.value })} />}</Field>
							<Field label="Ciudad">{(id) => <input id={id} className={inputCls} placeholder="Ciudad" value={edit.ciudad} onChange={(e) => setEdit({ ...edit, ciudad: e.target.value })} />}</Field>
							<Field label="Código Postal">{(id) => <input id={id} className={inputCls} placeholder="Ej: 2300" value={edit.cp} onChange={(e) => setEdit({ ...edit, cp: e.target.value })} />}</Field>
							<Field label="Dirección" className="sm:col-span-3">
								{(id) => <input id={id} className={inputCls} placeholder="Calle, número, piso, depto" value={edit.direccion} onChange={(e) => setEdit({ ...edit, direccion: e.target.value })} />}
							</Field>
						</div>
						<p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Contacto</p>
						<Field label="Teléfono">{(id) => <input id={id} className={inputCls} placeholder="+54 9 3492 ..." value={edit.telefono} onChange={(e) => setEdit({ ...edit, telefono: e.target.value })} />}</Field>
					</>
				)}
			</Modal>
		</div>
	);
}

function SrtView({ d, cliente }: TabProps) {
	const actor = d.partes.find((p) => p.tipo === "Actor");
	const bloques: { titulo: string; campos: [string, string][] }[] = [
		{ titulo: "A — Trabajador", campos: [["Nombre y apellido", cliente], ["CUIL", "20-28456123-4"], ["DNI", actor?.documento ?? ""], ["Teléfono", actor?.telefono ?? ""], ["Domicilio (calle y número)", actor?.direccion ?? ""], ["Localidad", "Rafaela"], ["Provincia", "Santa Fe"], ["Código postal", "2300"]] },
		{ titulo: "B — Abogado", campos: [["Abogado del maestro SRT", "Dra. Ríos — T° IV F° 120"]] },
		{ titulo: "C — Empleador", campos: [["Razón social", "Metalúrgica del Oeste S.R.L."], ["CUIT", "30-70998877-1"], ["Establecimiento / lugar de prestación", "Planta Ruta 34 km 228"], ["Localidad", "Rafaela"], ["Provincia", "Santa Fe"]] },
		{ titulo: "D — ART / Empleador autoasegurado", campos: [["Denominación / razón social", "ART del Litoral S.A."], ["CUIT (opcional)", "30-68000111-2"]] },
		{ titulo: "E — Comisión Médica", campos: [["N° de Comisión Médica", "21"], ["Delegación / jurisdicción", "Rafaela"], ["Fundamento de competencia", "Domicilio del trabajador"], ["Domicilio ejercido", "Bv. Santa Fe 450, Rafaela"]] },
	];
	return (
		<div className={tarjeta}>
			<TabHeader icon={FileBadge} tone="blue" title="Info del caso — SRT" sub="Datos comunes a todos los formularios SRT. Se autocompletan cuando se generan." >
				<button type="button" className={btn.primary} onClick={() => toast.success("Datos SRT guardados")}>
					Guardar
				</button>
			</TabHeader>
			<div className="flex flex-col gap-4">
				{bloques.map((b) => (
					<fieldset key={b.titulo} className="rounded-2xl border border-slate-100 p-4">
						<legend className="px-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{b.titulo}</legend>
						<div className="grid gap-3 sm:grid-cols-2">
							{b.campos.map(([l, v]) => (
								<Field key={l} label={l}>
									{(id) => <input id={id} className={inputCls} defaultValue={v} />}
								</Field>
							))}
						</div>
					</fieldset>
				))}
			</div>
		</div>
	);
}

function AsistenciaView({ d }: TabProps) {
	return (
		<div className={tarjeta}>
			<TabHeader icon={CalendarCheck2} tone="emerald" title="Asistencia a la entrada" sub="Reunión de entrada registrada en el CRM" />
			{d.asistencias.length === 0 ? (
				<Vacio icon={CalendarCheck2} titulo="Sin reuniones" texto="No hay reuniones de entrada registradas en el CRM." />
			) : (
				<ul className="flex flex-col gap-3">
					{d.asistencias.map((m) => (
						<li key={m.fecha} className="rounded-2xl border border-slate-100 bg-gradient-to-br from-emerald-50 to-white p-4">
							<p className="flex items-center gap-2 font-semibold text-slate-900">
								<CalendarCheck2 className="size-4 text-emerald-700" />
								{m.tipo} · {fechaHora(m.fecha)}
							</p>
							<p className="mt-1 text-sm text-slate-600">{m.confirmacion}</p>
							<p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-emerald-800">
								<CheckCircle2 className="size-4" />
								{m.realizada ? "Asistió" : "Pendiente"}
							</p>
							<p className="mt-1 text-xs text-slate-500">
								Abogado: {m.abogado} · Agendó: {m.agendo}
							</p>
							{m.nota && <p className="mt-2 rounded-xl bg-white px-3 py-2 text-sm text-slate-700">{m.nota}</p>}
						</li>
					))}
				</ul>
			)}
		</div>
	);
}

// ── Línea de tiempo ────────────────────────────────────────────────

const HITO: Record<Hito["tipo"], { label: string; tone: Tone; icon: React.ComponentType<{ className?: string }> }> = {
	caso: { label: "Causa", tone: "slate", icon: Briefcase },
	nota: { label: "Notas", tone: "amber", icon: StickyNote },
	plazo: { label: "Plazos", tone: "rose", icon: CalendarClock },
	evento: { label: "Eventos", tone: "blue", icon: CalendarDays },
	informe: { label: "Informes", tone: "teal", icon: Newspaper },
	escrito: { label: "Escritos", tone: "violet", icon: FileSignature },
	cedula: { label: "Cédulas", tone: "violet", icon: Send },
	documento: { label: "Documentos", tone: "slate", icon: FileText },
	expediente: { label: "Expedientes", tone: "emerald", icon: FolderOpen },
	email: { label: "Emails", tone: "blue", icon: Mail },
	whatsapp: { label: "WhatsApp", tone: "emerald", icon: WhatsAppIcon },
	crm: { label: "CRM", tone: "amber", icon: Handshake },
};

export function TimelineTab({ d }: TabProps) {
	const [filtro, setFiltro] = useState<string[]>([]);
	const tipos = [...new Set(d.hitos.map((h) => h.tipo))];
	const lista = d.hitos.filter((h) => !filtro.length || filtro.includes(h.tipo)).sort((a, b) => b.fecha.localeCompare(a.fecha));
	return (
		<div className={tarjeta}>
			<TabHeader icon={History} title="Línea de tiempo" sub={filtro.length ? `${lista.length} de ${d.hitos.length} movimientos · lo más nuevo primero` : "Toda la actividad de la causa, lo más nuevo primero"}>
				<BotonFiltros
					grupos={[
						{
							id: "tipo",
							label: "Tipo de actividad",
							opciones: tipos.map((t) => ({ value: t, label: HITO[t].label, dot: TONES[HITO[t].tone].dot, hint: d.hitos.filter((h) => h.tipo === t).length })),
							valor: filtro,
							onChange: setFiltro,
						},
					]}
					onLimpiar={() => setFiltro([])}
				/>
			</TabHeader>
			{filtro.length > 0 && (
				<div className="mb-4">
					<FiltrosActivos chips={filtro.map((t) => ({ id: t, label: HITO[t as Hito["tipo"]].label, quitar: () => setFiltro(filtro.filter((x) => x !== t)) }))} onLimpiar={() => setFiltro([])} />
				</div>
			)}
			{lista.length === 0 ? (
				<Vacio icon={History} titulo={d.hitos.length ? "No hay actividad con estos filtros." : "Todavía no hay actividad registrada."} />
			) : (
				<ol className="relative flex flex-col gap-4 before:absolute before:bottom-2 before:left-[19px] before:top-2 before:w-0.5 before:bg-slate-200">
					<AnimatePresence initial={false}>
						{lista.map((h) => {
							const c = HITO[h.tipo];
							return (
								<motion.li key={h.id} {...itemAnim} className="relative flex gap-4">
									<span className={cn("relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full ring-4 ring-white", TONES[c.tone].tile)}>
										<c.icon className="size-[18px]" />
									</span>
									<div className="min-w-0 flex-1 rounded-2xl bg-slate-50 px-4 py-3 transition hover:bg-slate-100">
										<div className="flex flex-wrap items-center gap-2">
											<Chip tone={c.tone}>{c.label}</Chip>
											<span className="text-xs font-medium text-slate-500">
												{fechaHora(h.fecha)} · {h.autor}
											</span>
										</div>
										<p className="mt-1.5 font-semibold text-slate-900">{h.titulo}</p>
										<p className="text-sm text-slate-600">{h.detalle}</p>
									</div>
								</motion.li>
							);
						})}
					</AnimatePresence>
				</ol>
			)}
		</div>
	);
}
