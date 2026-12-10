"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
	Activity,
	ArrowLeft,
	Brain,
	CalendarClock,
	CalendarDays,
	Calculator,
	Check,
	Clock,
	DollarSign,
	FileDown,
	FileText,
	FolderOpen,
	Gavel,
	GitCommitHorizontal,
	Hash,
	Hourglass,
	Info,
	Landmark,
	Mail,
	MapPin,
	MessageSquare,
	MessagesSquare,
	NotebookPen,
	Pencil,
	Phone,
	Receipt,
	Scale,
	ScrollText,
	Send,
	Stethoscope,
	Trash2,
	UserRound,
} from "lucide-react";
import Link from "next/link";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import type React from "react";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import { Carpeta, type CarpetaGrupo } from "@/components/nuevo/Carpeta";
import { Segmentado } from "@/components/nuevo/controles";
import { Avatar, btn, Card, CardTitle, Chip, HeroDecor, type Tone, WhatsAppIcon } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { ABOGADOS, CASOS } from "../datos";
import { type DatosCaso, EditarCaso, PedirDocModal, SelectorAbogado } from "./EditarCaso";
import { type Detalle, detalleDe, EQUIPO_INTERNO, ETAPAS_CASO, MENSAJE_ETAPA, SERVICIOS, SUBETAPAS } from "./detalle";
import { type Actualizar, Modal, pesos, Switch, type TabProps, textareaCls } from "./piezas";
import { EventosTab, PlazosTab } from "./tabs/AgendaTabs";
import { ConsultasTab, InformeTab } from "./tabs/ClienteTabs";
import { DocumentosTab, GastosTab } from "./tabs/DocsTabs";
import { CedulasTab, EscritosTab, ExpedientesTab } from "./tabs/ExpedientesTabs";
import { InformacionTab, LiquidacionTab, TimelineTab } from "./tabs/InfoTabs";
import { NotasTab } from "./tabs/NotasTab";
import { AnalisisTab, PjTab } from "./tabs/PjTabs";

// Las 15 secciones del backoffice (CaseTabs), mismas claves de ?tab= y etiquetas.
const TABS = [
	{ value: "notes", label: "Notas", icon: NotebookPen },
	{ value: "files", label: "Expedientes", icon: FolderOpen },
	{ value: "cedulas", label: "Cédulas", icon: Send },
	{ value: "escritos", label: "Escritos", icon: ScrollText },
	{ value: "eventos", label: "Eventos", icon: CalendarDays },
	{ value: "liquidacion", label: "Liquidación", icon: Calculator },
	{ value: "informacion", label: "Información", icon: Info },
	{ value: "timeline", label: "Línea de tiempo", icon: GitCommitHorizontal },
	{ value: "documents", label: "Documentos", icon: FileText },
	{ value: "plazos", label: "Plazos", icon: Hourglass },
	{ value: "gastos", label: "Gastos", icon: Receipt },
	{ value: "consultations", label: "Consultas", icon: MessagesSquare },
	{ value: "informe", label: "Informe", icon: FileDown },
	{ value: "sisfe", label: "PJ", icon: Landmark },
	{ value: "ia", label: "Análisis", icon: Brain },
] as const;
type TabValue = (typeof TABS)[number]["value"];
const LEGACY: Record<string, TabValue> = { info: "informacion", partes: "informacion" };
const normalizar = (t: string | null): TabValue => (t && t in LEGACY ? LEGACY[t] : TABS.some((x) => x.value === t) ? (t as TabValue) : "notes");

// Se agrupan en 6 solapas de carpeta; cada una tiene sus secciones adentro.
type CarpetaKey = "resumen" | "expediente" | "agenda" | "documentos" | "dinero" | "cliente";
const CARPETAS: { key: CarpetaKey; label: string; icon: React.ComponentType<{ className?: string }>; tone: Tone; subs: TabValue[] }[] = [
	{ key: "resumen", label: "Resumen", icon: NotebookPen, tone: "teal", subs: ["notes", "timeline"] },
	{ key: "expediente", label: "Expediente", icon: Gavel, tone: "violet", subs: ["files", "cedulas", "escritos", "sisfe"] },
	{ key: "agenda", label: "Agenda", icon: CalendarDays, tone: "amber", subs: ["eventos", "plazos"] },
	{ key: "documentos", label: "Documentos", icon: FileText, tone: "blue", subs: ["documents"] },
	{ key: "dinero", label: "Dinero", icon: DollarSign, tone: "emerald", subs: ["liquidacion", "gastos"] },
	{ key: "cliente", label: "Cliente", icon: UserRound, tone: "rose", subs: ["informacion", "consultations", "informe", "ia"] },
];
const GRUPOS: Record<string, CarpetaGrupo> = Object.fromEntries(CARPETAS.map((c) => [c.key, { label: c.label, tone: c.tone }]));
const carpetaDe = (t: TabValue) => CARPETAS.find((c) => c.subs.includes(t)) ?? CARPETAS[0];

const VISTAS: Record<TabValue, (p: TabProps) => React.ReactNode> = {
	notes: NotasTab,
	files: ExpedientesTab,
	cedulas: CedulasTab,
	escritos: EscritosTab,
	eventos: EventosTab,
	liquidacion: LiquidacionTab,
	informacion: InformacionTab,
	timeline: TimelineTab,
	documents: DocumentosTab,
	plazos: PlazosTab,
	gastos: GastosTab,
	consultations: ConsultasTab,
	informe: InformeTab,
	sisfe: PjTab,
	ia: AnalisisTab,
};

const ETAPA_TONO: Tone[] = ["amber", "blue", "violet", "rose", "emerald", "teal", "slate"];

function contarArchivos(d: Detalle) {
	return d.documentos.reduce((n, c) => n + c.archivos.length + (c.sub ?? []).reduce((m, s) => m + s.archivos.length, 0), 0);
}

function Stepper({ actual }: { actual: number }) {
	return (
		<ol className="flex items-start overflow-x-auto pb-1" aria-label="Etapas del caso">
			{ETAPAS_CASO.map((p, i) => {
				const n = i + 1;
				const hecho = n < actual;
				const activo = n === actual;
				return (
					<li key={p} className="flex min-w-[84px] flex-1 flex-col items-center gap-2" aria-current={activo ? "step" : undefined}>
						<div className="relative flex w-full items-center justify-center">
							{i > 0 && (
								<span className="absolute right-1/2 top-1/2 h-1 w-full -translate-y-1/2 overflow-hidden rounded-full bg-slate-200">
									<motion.span className="block h-full bg-gradient-to-r from-[#09A4B5] to-emerald-500" initial={{ width: 0 }} animate={{ width: n <= actual ? "100%" : 0 }} transition={{ delay: 0.1 + i * 0.08, duration: 0.4 }} />
								</span>
							)}
							<motion.span
								initial={{ scale: 0 }}
								animate={{ scale: 1 }}
								transition={{ delay: 0.1 + i * 0.08, type: "spring", stiffness: 400, damping: 18 }}
								className={cn("relative z-10 flex size-10 items-center justify-center rounded-full text-sm font-bold ring-4 ring-white transition-colors", hecho && "bg-emerald-500 text-white", activo && "bg-[#07808E] text-white", !hecho && !activo && "bg-slate-100 text-slate-500")}
							>
								{activo && <span className="absolute inset-0 animate-ping rounded-full bg-[#09A4B5]/40" />}
								{hecho ? <Check className="size-5" strokeWidth={3} /> : n}
							</motion.span>
						</div>
						<span className={cn("text-center text-xs font-semibold", activo ? "text-[#065F69]" : hecho ? "text-slate-700" : "text-slate-500")}>{p}</span>
					</li>
				);
			})}
		</ol>
	);
}

function Fila({ icon: Icon, label, children }: { icon: React.ComponentType<{ className?: string }>; label: string; children: React.ReactNode }) {
	return (
		<div className="flex items-center justify-between gap-3 py-1.5 text-sm">
			<span className="flex items-center gap-2 text-slate-600">
				<Icon className="size-4 text-slate-500" />
				{label}
			</span>
			<span className="text-right font-semibold text-slate-900">{children}</span>
		</div>
	);
}

function DetalleCaso() {
	const params = useParams<{ id: string }>();
	const router = useRouter();
	const pathname = usePathname();
	const search = useSearchParams();
	const caso = CASOS.find((c) => String(c.id) === params?.id) ?? CASOS[0];

	const [d, setD] = useState<Detalle>(() => detalleDe(caso));
	const set: Actualizar = (fn) => setD((x) => ({ ...fn(x), actualizado: new Date().toISOString() }));
	const [titulo, setTitulo] = useState(caso.caratula);
	const [reclamado, setReclamado] = useState(caso.reclamado);
	const [responsable, setResponsable] = useState<string | null>(caso.responsable);
	const [tab, setTab] = useState<TabValue>(() => normalizar(search.get("tab")));
	// Última sección abierta de cada solapa (al volver a la solapa se abre esa).
	const [ultimaSub, setUltimaSub] = useState<Partial<Record<CarpetaKey, TabValue>>>(() => {
		const t = normalizar(search.get("tab"));
		return { [carpetaDe(t).key]: t };
	});
	const [dirSub, setDirSub] = useState(1);
	const [editando, setEditando] = useState(false);
	const [borrar, setBorrar] = useState(false);
	const [wa, setWa] = useState(false);
	const [pedirDoc, setPedirDoc] = useState(false);
	const mensajeBase = (stage: number) => (MENSAJE_ETAPA[stage] ?? "").replace(/\{\{nombre\}\}/g, caso.cliente.split(" ")[0]).replace(/\{\{numero\}\}/g, String(d.numero));
	const [mensaje, setMensaje] = useState(() => mensajeBase(d.stageId));

	// ?edit=true abre el modo edición (y se limpia de la URL), como el original.
	useEffect(() => {
		if (search.get("edit") === "true") {
			setEditando(true);
			const p = new URLSearchParams(search.toString());
			p.delete("edit");
			router.replace(`${pathname}${p.size ? `?${p}` : ""}`, { scroll: false });
		}
	}, [search, router, pathname]);

	const cambiarTab = (t: TabValue) => {
		const c = carpetaDe(t);
		if (c.key === carpetaDe(tab).key) setDirSub(c.subs.indexOf(t) >= c.subs.indexOf(tab) ? 1 : -1);
		setTab(t);
		setUltimaSub((u) => ({ ...u, [c.key]: t }));
		const p = new URLSearchParams(window.location.search);
		p.set("tab", t);
		p.delete("sub");
		router.replace(`${pathname}?${p}`, { scroll: false });
	};

	const cambiarEtapa = (stageId: number) => {
		set((x) => ({ ...x, stageId, subetapa: SUBETAPAS[stageId]?.opciones[0] ?? "" }));
		setMensaje(mensajeBase(stageId));
		toast.success("Etapa del caso actualizada exitosamente");
		if (d.mailsEtapa) toast.info(`Le mandamos el mail de la etapa ${ETAPAS_CASO[stageId - 1]} a ${caso.cliente}`);
	};

	const subetapa = d.stageId === 2 && ![1, 9, 10].includes(d.servicioId) ? null : SUBETAPAS[d.stageId];
	const servicio = SERVICIOS[d.servicioId - 1];
	const totalGastos = d.gastos.reduce((n, g) => n + g.monto, 0);
	const movimientos = Object.values(d.pj).reduce((n, p) => n + p.novedades.length, 0);
	const dias = Math.floor((Date.now() - new Date(d.creado).getTime()) / 86_400_000);
	const horas = Math.floor((Date.now() - new Date(d.actualizado).getTime()) / 3_600_000);
	const ultima = horas >= 24 ? `hace ${Math.floor(horas / 24)} días` : horas > 0 ? `hace ${horas} h` : "hace un momento";

	const counts: Partial<Record<TabValue, number>> = {
		notes: d.notas.length,
		files: d.expedientes.length,
		cedulas: d.cedulas.length,
		escritos: d.escritos.length,
		eventos: d.eventos.filter((e) => e.estado !== "completado").length,
		liquidacion: d.liquidaciones.length,
		informacion: d.partes.length,
		timeline: d.hitos.length,
		documents: contarArchivos(d),
		plazos: d.plazos.filter((p) => p.estado !== "cumplido").length,
		gastos: d.gastos.length,
		consultations: d.consultas.filter((c) => c.estado !== "Cerrada").length,
		informe: d.informes.length,
		sisfe: Object.values(d.pj).reduce((n, p) => n + p.novedades.filter((x) => x.reciente).length, 0),
		ia: d.analisis.length,
	};
	const Vista = VISTAS[tab];
	const carpeta = carpetaDe(tab);
	const datosEdit: DatosCaso = { titulo, numero: d.numero, creado: d.creado, lesion: d.lesion, incapacidad: d.incapacidad, reclamado, lugar: d.lugar, ingreso: d.ingreso, categoria: d.categoria, alta: d.alta, relato: d.relato, servicioId: d.servicioId, stageId: d.stageId, responsable, interno: d.interno };
	const accionHero = "inline-flex h-11 items-center gap-2 rounded-xl bg-white/15 px-3.5 text-sm font-semibold text-white backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/25";

	return (
		<div className="flex flex-col gap-6">
			{/* ── Encabezado ─────────────────────────────────────── */}
			<motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} className="relative overflow-hidden rounded-3xl bg-[#0B6E7A] p-6 text-white shadow-lg shadow-[#07808E]/20 md:p-8">
				<HeroDecor icon={Scale} />
				<span aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-1/3 size-64 rounded-full bg-[#09A4B5]/40 blur-3xl" />

				<div className="relative flex flex-col gap-5">
					<Link href="/diseno/casos" className="inline-flex h-10 w-fit items-center gap-2 rounded-xl bg-white/15 px-3 text-sm font-semibold transition hover:bg-white/25">
						<ArrowLeft className="size-4" />
						Volver
					</Link>
					<div className="flex flex-wrap items-end justify-between gap-6">
						<div className="max-w-2xl">
							<span className="inline-flex rounded-lg bg-white/15 px-2 py-0.5 text-xs font-bold tabular-nums">#{d.numero}</span>
							<h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">{titulo}</h1>
							<p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#DDF6F9]">
								<span className="inline-flex items-center gap-1.5">
									<Gavel className="size-4" />
									{caso.juzgado}
								</span>
								<span className="tabular-nums">Expte. {caso.expediente}</span>
							</p>
							<div className="mt-4 flex flex-wrap items-center gap-2">
								<Chip tone="blue">{servicio}</Chip>
								<motion.span key={d.stageId} initial={{ scale: 0.7 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 18 }}>
									<Chip tone={ETAPA_TONO[d.stageId - 1]}>{ETAPAS_CASO[d.stageId - 1]}</Chip>
								</motion.span>
								<span className="inline-flex items-center gap-2 rounded-full bg-white/15 py-1 pl-1 pr-3 text-sm font-medium backdrop-blur">
									<Avatar name={caso.cliente} size="sm" />
									{caso.cliente}
								</span>
							</div>
						</div>
						<div className="flex flex-wrap gap-2">
							<button type="button" onClick={() => setWa(true)} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#25D366] px-4 text-sm font-semibold text-[#073B1E] shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
								<WhatsAppIcon className="size-[18px]" />
								Estado del caso
							</button>
							<button type="button" className={accionHero} onClick={() => toast.success("Email reenviado correctamente")} title="Reenviar email de la etapa actual">
								<Mail className="size-[18px]" />
								Reenviar email
							</button>
							<button type="button" className={accionHero} onClick={() => setEditando(true)}>
								<Pencil className="size-[18px]" />
								Editar
							</button>
							<button
								type="button"
								className={accionHero}
								onClick={() => {
									toast.info("Generando PDF del resumen del caso...");
									setTimeout(() => toast.success("PDF descargado correctamente"), 1200);
								}}
							>
								<FileDown className="size-[18px]" />
								Descargar PDF
							</button>
							<button type="button" className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-3.5 text-sm font-semibold text-rose-700 transition hover:-translate-y-0.5 hover:bg-rose-50" onClick={() => setBorrar(true)}>
								<Trash2 className="size-[18px]" />
								Eliminar
							</button>
						</div>
					</div>
				</div>
			</motion.section>

			{/* ── Edición / controles del caso ───────────────────── */}
			<AnimatePresence mode="wait">
				{editando ? (
					<EditarCaso
						key="edit"
						inicial={datosEdit}
						onCancel={() => setEditando(false)}
						onSave={(f) => {
							setTitulo(f.titulo);
							setReclamado(f.reclamado);
							setResponsable(f.responsable);
							if (f.stageId !== d.stageId) setMensaje(mensajeBase(f.stageId));
							set((x) => ({ ...x, numero: f.numero, creado: f.creado, lesion: f.lesion, incapacidad: f.incapacidad, lugar: f.lugar, ingreso: f.ingreso, categoria: f.categoria, alta: f.alta, relato: f.relato, servicioId: f.servicioId, stageId: f.stageId, interno: f.interno }));
							setEditando(false);
						}}
					/>
				) : (
					<Card key="ctrl" index={1} className="flex flex-col gap-5">
						<div className="flex flex-wrap items-center gap-x-5 gap-y-3">
							<SelectorAbogado etiqueta="Responsable" valor={responsable} opciones={ABOGADOS} onChange={(v) => (setResponsable(v), toast.success("Abogado responsable actualizado"))} />
							<span className="hidden h-6 w-px bg-slate-200 sm:block" />
							<SelectorAbogado etiqueta="Interno" valor={d.interno} opciones={EQUIPO_INTERNO} onChange={(v) => (set((x) => ({ ...x, interno: v })), toast.success("Abogado interno actualizado"))} />
							<span className="hidden h-6 w-px bg-slate-200 sm:block" />
							<label className="flex items-center gap-2">
								<span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Etapa</span>
								<select value={d.stageId} onChange={(e) => cambiarEtapa(Number(e.target.value))} className="h-10 rounded-xl border border-slate-200 bg-white px-2 text-sm font-semibold text-slate-800 outline-none focus:border-[#09A4B5]">
									{ETAPAS_CASO.map((s, i) => (
										<option key={s} value={i + 1}>
											{s}
										</option>
									))}
								</select>
							</label>
							{subetapa && (
								<label className="flex items-center gap-2">
									<span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Subetapa</span>
									<select value={d.subetapa} onChange={(e) => (set((x) => ({ ...x, subetapa: e.target.value })), toast.success(d.stageId === 2 ? "Subetapa actualizada: la carpeta del caso se movió" : "Subetapa actualizada"))} className="h-10 rounded-xl border border-slate-200 bg-white px-2 text-sm font-semibold text-slate-800 outline-none focus:border-[#09A4B5]">
										{subetapa.opciones.map((o) => (
											<option key={o}>{o}</option>
										))}
									</select>
								</label>
							)}
							{d.stageId === 1 && d.subetapa !== "Completada" && (
								<button type="button" className={cn(btn.secondary, "h-10")} onClick={() => setPedirDoc(true)}>
									<FileText className="size-4" />
									Pedir documentación
								</button>
							)}
							<span className="hidden h-6 w-px bg-slate-200 sm:block" />
							<div className="flex items-center gap-2" title="Si está apagado, al cambiar de etapa no se le manda mail al cliente. El botón Reenviar email sigue funcionando.">
								<Switch label="Mail al cliente por etapa" checked={d.mailsEtapa} onChange={(v) => (set((x) => ({ ...x, mailsEtapa: v })), toast.success(v ? "Se le va a mandar mail al cliente en cada cambio de etapa" : "No se le van a mandar mails al cliente al cambiar de etapa"))} />
								<span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Mail al cliente por etapa</span>
							</div>
							{d.stageId === 6 && (
								<label className="flex min-h-10 cursor-pointer items-center gap-2">
									<input type="checkbox" checked={d.resenaGoogle} onChange={(e) => set((x) => ({ ...x, resenaGoogle: e.target.checked }))} className="size-5 rounded accent-[#07808E]" />
									<span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Reseña en Google</span>
								</label>
							)}
						</div>
						<Stepper actual={d.stageId} />
					</Card>
				)}
			</AnimatePresence>

			<div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
				{/* ── Pestañas ───────────────────────────────────── */}
				<div className="flex min-w-0 flex-col gap-4">
					<Carpeta
						ariaLabel="Secciones del caso"
						leyenda={false}
						maxFilas={1}
						items={CARPETAS.map((c) => ({ key: c.key, label: c.label, icon: c.icon, grupo: c.key, count: c.subs.reduce((n, t) => n + (counts[t] ?? 0), 0) || undefined }))}
						grupos={GRUPOS}
						value={carpeta.key}
						onChange={(k) => {
							const c = CARPETAS.find((x) => x.key === k) ?? CARPETAS[0];
							cambiarTab(ultimaSub[c.key] ?? c.subs[0]);
						}}
					>
						{carpeta.subs.length > 1 && (
							<div className="-mx-1 mb-4 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
								<Segmentado
									label={`Secciones de ${carpeta.label}`}
									value={tab}
									onChange={cambiarTab}
									options={carpeta.subs.map((t) => {
										const x = TABS.find((y) => y.value === t) ?? TABS[0];
										return { value: t, label: x.label, icon: x.icon, count: counts[t] || undefined };
									})}
								/>
							</div>
						)}
						<AnimatePresence mode="wait" custom={dirSub} initial={false}>
							<motion.div
								key={tab}
								custom={dirSub}
								variants={{
									enter: (d: number) => ({ opacity: 0, x: d * 24 }),
									center: { opacity: 1, x: 0, transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] } },
									exit: (d: number) => ({ opacity: 0, x: d * -16, transition: { duration: 0.14 } }),
								}}
								initial="enter"
								animate="center"
								exit="exit"
							>
								<Vista d={d} set={set} cliente={caso.cliente} />
							</motion.div>
						</AnimatePresence>
					</Carpeta>
				</div>

				{/* ── Barra lateral ──────────────────────────────── */}
				<div className="flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
					<Card index={2}>
						<CardTitle icon={Info}>Estadísticas del caso</CardTitle>
						<div className="flex flex-col gap-1">
							<span className="flex items-center gap-2 text-sm text-slate-600">
								<Stethoscope className="size-4 text-slate-500" />
								Lesión
							</span>
							{d.expedientes.length > 1 ? (
								<ul className="flex flex-col gap-1.5 pl-6">
									{d.expedientes.map((e) => (
										<li key={e.id} className="text-sm">
											<span className="font-semibold text-slate-900">{e.lesion || "Sin lesión cargada"}</span>
											<span className="block truncate text-xs text-slate-500">{e.cuij ?? e.titulo}</span>
										</li>
									))}
								</ul>
							) : (
								<span className="pl-6 text-sm font-semibold text-slate-900">{d.expedientes[0]?.lesion ?? d.lesion}</span>
							)}
						</div>
						<Fila icon={Clock} label="Duración">
							{dias} días
						</Fila>
						<Fila icon={CalendarClock} label="Última actualización">
							{ultima}
						</Fila>
						<p className="mt-3 border-t border-slate-100 pt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Actividad</p>
						<Fila icon={FileText} label="Documentos">
							{contarArchivos(d)}
						</Fila>
						<Fila icon={MessageSquare} label="Comentarios">
							{d.notas.length}
						</Fila>
						<Fila icon={Activity} label="Movimientos">
							{movimientos}
						</Fila>
						<p className="mt-3 border-t border-slate-100 pt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Finanzas</p>
						<Fila icon={DollarSign} label="Liquidación pretendida">
							{pesos(reclamado)}
						</Fila>
						<Fila icon={Hash} label="Gastos del caso">
							<span className="text-blue-700">{pesos(totalGastos)}</span>
						</Fila>
						<div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
							<span className="text-slate-600">Estado actual</span>
							<Chip tone={d.estado === "Ganado" ? "emerald" : d.estado === "Perdido" ? "rose" : "slate"}>{d.estado}</Chip>
						</div>
					</Card>
					<Card index={3}>
						<CardTitle icon={Phone}>Cliente</CardTitle>
						<div className="flex items-center gap-3">
							<Avatar name={caso.cliente} size="lg" />
							<p className="font-semibold text-slate-900">{caso.cliente}</p>
						</div>
						<ul className="mt-3 flex flex-col gap-1 text-sm">
							<li>
								<a href={`tel:${caso.telefono.replace(/\s|-/g, "")}`} className="flex min-h-10 items-center gap-2 rounded-xl px-2 text-slate-700 hover:bg-slate-100">
									<Phone className="size-4 text-slate-500" />
									{caso.telefono}
								</a>
							</li>
							<li>
								<a href={`mailto:${caso.email}`} className="flex min-h-10 items-center gap-2 rounded-xl px-2 text-slate-700 hover:bg-slate-100">
									<Mail className="size-4 text-slate-500" />
									<span className="truncate">{caso.email}</span>
								</a>
							</li>
							<li className="flex min-h-10 items-center gap-2 px-2 text-slate-700">
								<MapPin className="size-4 text-slate-500" />
								Rafaela, Santa Fe
							</li>
						</ul>
					</Card>
				</div>
			</div>

			{/* ── Modales ────────────────────────────────────────── */}
			<Modal
				open={borrar}
				onClose={() => setBorrar(false)}
				title="Confirmar eliminación"
				description="¿Seguro que querés eliminar este caso? Esta acción no se puede deshacer."
				footer={
					<>
						<button type="button" className={btn.secondary} onClick={() => setBorrar(false)}>
							Cancelar
						</button>
						<button
							type="button"
							className={cn(btn.primary, "from-rose-600 to-rose-700 shadow-rose-600/25")}
							onClick={() => {
								setBorrar(false);
								toast.success("Caso eliminado correctamente (demo)");
								router.push("/diseno/casos");
							}}
						>
							Borrar
						</button>
					</>
				}
			/>
			<Modal
				open={wa}
				onClose={() => setWa(false)}
				title="Estado del caso"
				description={
					<>
						Caso #{d.numero} · Etapa: <span className="font-semibold text-[#07707C]">{ETAPAS_CASO[d.stageId - 1]}</span>
					</>
				}
				footer={
					<>
						<button type="button" className={btn.secondary} onClick={() => setMensaje(mensajeBase(d.stageId))}>
							Restablecer mensaje
						</button>
						<button
							type="button"
							className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#25D366] px-4 text-sm font-semibold text-[#073B1E] shadow-sm transition hover:-translate-y-0.5"
							onClick={() => {
								if (!mensaje.trim()) return void toast.error("Escribí un mensaje antes de enviar");
								setWa(false);
								toast.success(`Mensaje enviado por WhatsApp a ${caso.cliente}`);
							}}
						>
							<WhatsAppIcon className="size-4" />
							Enviar por WhatsApp
						</button>
					</>
				}
			>
				<div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
					<Avatar name={caso.cliente} />
					<div className="min-w-0">
						<p className="truncate text-sm font-semibold text-slate-900">{caso.cliente}</p>
						<p className="text-xs text-slate-500">{caso.telefono}</p>
					</div>
				</div>
				<div className="flex flex-col gap-1.5">
					<label htmlFor="msg-wa" className="text-xs font-semibold uppercase tracking-wide text-slate-500">
						Mensaje para el cliente
					</label>
					<textarea id="msg-wa" rows={7} value={mensaje} onChange={(e) => setMensaje(e.target.value)} placeholder="Escribí el mensaje..." className={textareaCls} />
					<p className="text-xs text-slate-500">El mensaje se genera automáticamente según la etapa. Podés editarlo antes de enviar.</p>
				</div>
			</Modal>
			<PedirDocModal open={pedirDoc} onClose={() => setPedirDoc(false)} cliente={caso.cliente} />
		</div>
	);
}

export default function CasoDetallePage() {
	return (
		<Suspense fallback={null}>
			<DetalleCaso />
		</Suspense>
	);
}
