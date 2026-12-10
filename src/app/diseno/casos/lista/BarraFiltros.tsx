"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
	Archive,
	CalendarRange,
	FileDown,
	FolderOpen,
	Gavel,
	Layers,
	Scale,
	ChevronRight,
	SlidersHorizontal,
	UserCheck,
	Users,
} from "lucide-react";
import type React from "react";
import { useState } from "react";
import { FiltrosActivos } from "@/components/nuevo/TablaDatos";
import { btn, SearchInput, TONES } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { ColumnasPopover, type ColumnasProps } from "./columnas";
import { inputCls, ListaOpciones, Popover, Segmentado, Switch } from "./controles";
import { DEMANDADOS_SUGERIDOS, ETAPAS_ACTIVAS, INTERNOS, RESPONSABLES, RESULTADOS, SERVICIOS } from "./datos-lista";
import { CONTRAPARTES_OPC, chipsActivos, FILTROS_VACIOS, type Filtros, type Pestana, SIN_ASIGNAR } from "./filtros";

interface Seccion {
	key: string;
	titulo: string;
	icon: React.ComponentType<{ className?: string }>;
	count: number;
	disabled?: boolean;
	contenido: React.ReactNode;
	ancho?: string;
}

const hoy = () => new Date().toISOString().slice(0, 10);
const haceDias = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString().slice(0, 10);

function secciones(f: Filtros, set: (f: Filtros) => void, pestana: Pestana, conteos: { resp: Record<string, number>; int: Record<string, number> }): Seccion[] {
	const abogOpc = (lista: string[], cnt: Record<string, number>) => [
		{ value: SIN_ASIGNAR, label: "Sin asignar", hint: cnt[SIN_ASIGNAR] ?? 0 },
		...lista.map((n) => ({ value: n, label: n, hint: cnt[n] ?? 0 })),
	];
	return [
		{
			key: "resp",
			titulo: "Abogado representante",
			icon: UserCheck,
			count: f.responsables.length,
			contenido: <ListaOpciones multiple label="Abogado representante" options={abogOpc(RESPONSABLES, conteos.resp)} value={f.responsables} onChange={(v) => set({ ...f, responsables: v })} />,
		},
		{
			key: "int",
			titulo: "Abogado interno",
			icon: Users,
			count: f.internos.length,
			contenido: <ListaOpciones multiple label="Abogado interno" options={abogOpc(INTERNOS, conteos.int)} value={f.internos} onChange={(v) => set({ ...f, internos: v })} />,
		},
		{
			key: "serv",
			titulo: "Tipo de servicio",
			icon: Scale,
			count: f.servicio !== null ? 1 : 0,
			contenido: (
				<ListaOpciones
					label="Tipo de servicio"
					todos="Todos los servicios"
					options={SERVICIOS.map((s) => ({ value: s.id, label: s.label, dot: TONES[s.tone].dot }))}
					value={f.servicio !== null ? [f.servicio] : []}
					onChange={(v) => set({ ...f, servicio: v[0] ?? null })}
				/>
			),
		},
		{
			key: "etapa",
			titulo: "Etapa del caso",
			icon: Layers,
			count: pestana === "activos" ? f.etapas.length : 0,
			disabled: pestana === "archivados",
			contenido: (
				<ListaOpciones
					multiple
					label="Etapa del caso"
					limpiar="Todas las etapas"
					options={ETAPAS_ACTIVAS.map((e) => ({ value: e.id, label: e.label, dot: TONES[e.tone].dot }))}
					value={f.etapas}
					onChange={(v) => set({ ...f, etapas: v })}
				/>
			),
		},
		{
			key: "exp",
			titulo: "Tipo de expediente",
			icon: Gavel,
			count: f.tipoExpediente ? 1 : 0,
			ancho: "w-80",
			contenido: (
				<div className="p-1">
					<Segmentado
						label="Tipo de expediente"
						className="flex w-full"
						value={f.tipoExpediente}
						onChange={(v) => set({ ...f, tipoExpediente: v })}
						options={[
							{ value: 0, label: "Todos" },
							{ value: 1, label: "Administrativo" },
							{ value: 2, label: "Judicial" },
						]}
					/>
					<p className="mt-2 px-1 text-xs text-slate-500">Encuentra el caso por su expediente, esté en la etapa que esté.</p>
				</div>
			),
		},
		{
			key: "fecha",
			titulo: "Fecha de creación",
			icon: CalendarRange,
			count: f.desde || f.hasta ? 1 : 0,
			ancho: "w-80",
			contenido: (
				<div className="flex flex-col gap-3 p-2">
					<div className="flex flex-wrap gap-1.5">
						{[
							{ l: "Últimos 7 días", d: 7 },
							{ l: "Últimos 30 días", d: 30 },
							{ l: "Este año", d: -1 },
						].map((p) => (
							<button
								key={p.l}
								type="button"
								onClick={() => set({ ...f, desde: p.d === -1 ? `${hoy().slice(0, 4)}-01-01` : haceDias(p.d), hasta: hoy() })}
								className="h-10 rounded-xl bg-slate-100 px-3 text-xs font-semibold text-slate-700 transition hover:bg-[#E6F5F7] hover:text-[#065F69]"
							>
								{p.l}
							</button>
						))}
					</div>
					<div className="grid grid-cols-2 gap-2">
						<label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
							Desde
							<input type="date" className={inputCls} value={f.desde} max={f.hasta || undefined} onChange={(e) => set({ ...f, desde: e.target.value })} />
						</label>
						<label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
							Hasta
							<input type="date" className={inputCls} value={f.hasta} min={f.desde || undefined} onChange={(e) => set({ ...f, hasta: e.target.value })} />
						</label>
					</div>
					{(f.desde || f.hasta) && (
						<button type="button" onClick={() => set({ ...f, desde: "", hasta: "" })} className="h-10 rounded-xl text-sm font-semibold text-rose-700 hover:bg-rose-50">
							Limpiar fechas
						</button>
					)}
				</div>
			),
		},
		{
			key: "mas",
			titulo: "Más filtros",
			icon: SlidersHorizontal,
			count: (f.sinEventos ? 1 : 0) + (f.demandado.trim() ? 1 : 0) + (f.contraparte ? 1 : 0) + f.resultados.length,
			ancho: "w-80",
			contenido: (
				<div className="flex flex-col gap-3 p-1">
					<Switch checked={f.sinEventos} onChange={(v) => set({ ...f, sinEventos: v })} label="Sin eventos cargados" description="Audiencias, pericias o reuniones" />
					<label className="flex flex-col gap-1 px-2 text-xs font-semibold text-slate-600">
						Demandado
						<input
							list="demandados-sugeridos"
							className={inputCls}
							value={f.demandado}
							placeholder="Ej.: Prevención ART, La Segunda…"
							autoComplete="off"
							onChange={(e) => set({ ...f, demandado: e.target.value })}
						/>
						<datalist id="demandados-sugeridos">
							{DEMANDADOS_SUGERIDOS.map((d) => (
								<option key={d.nombre} value={d.nombre}>{`${d.causas} ${d.causas === 1 ? "causa" : "causas"}`}</option>
							))}
						</datalist>
					</label>
					<label className="flex flex-col gap-1 px-2 text-xs font-semibold text-slate-600">
						Abogado de la contraparte
						<select className={inputCls} value={f.contraparte ?? ""} onChange={(e) => set({ ...f, contraparte: e.target.value || null })}>
							<option value="">Todos</option>
							{CONTRAPARTES_OPC.map((a) => (
								<option key={a} value={a}>
									{a}
								</option>
							))}
						</select>
					</label>
					<div className="px-1">
						<p className="mb-1 px-1 text-xs font-semibold text-slate-600">Resultado</p>
						<ListaOpciones
							multiple
							label="Resultado"
							options={RESULTADOS.map((r) => ({ value: r.value, label: r.label, dot: TONES[r.tone].dot }))}
							value={f.resultados}
							onChange={(v) => set({ ...f, resultados: v })}
						/>
					</div>
				</div>
			),
		},
	];
}

/** Una sección plegable dentro del botón "Filtros". */
function SeccionPlegable({ s }: { s: Seccion }) {
	const [abierta, setAbierta] = useState(s.count > 0);
	return (
		<div className={cn("rounded-xl", s.disabled && "opacity-50")}>
			<button
				type="button"
				aria-expanded={abierta}
				disabled={s.disabled}
				title={s.disabled ? "En Archivados no se filtra por etapa" : undefined}
				onClick={() => setAbierta((a) => !a)}
				className="flex h-10 w-full items-center gap-2 rounded-xl px-2.5 text-left transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:hover:bg-transparent"
			>
				<s.icon className="size-4 text-[#07808E]" />
				<span className="flex-1 text-xs font-bold uppercase tracking-wider text-slate-500">{s.titulo}</span>
				{!s.disabled && s.count > 0 && <span className="rounded-full bg-[#07808E] px-1.5 text-xs font-semibold text-white">{s.count}</span>}
				<ChevronRight className={cn("size-4 text-slate-400 transition-transform", abierta && !s.disabled && "rotate-90")} />
			</button>
			<AnimatePresence initial={false}>
				{abierta && !s.disabled && (
					<motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
						<div className="pb-2">{s.contenido}</div>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}

export function BarraFiltros({
	filtros,
	setFiltros,
	pestana,
	setPestana,
	cuenta,
	conteos,
	onExportar,
	columnas,
}: {
	filtros: Filtros;
	setFiltros: (f: Filtros) => void;
	pestana: Pestana;
	setPestana: (p: Pestana) => void;
	cuenta: { activos: number; archivados: number };
	conteos: { resp: Record<string, number>; int: Record<string, number> };
	onExportar: () => void;
	columnas: ColumnasProps;
}) {
	const secs = secciones(filtros, setFiltros, pestana, conteos);
	const chips = chipsActivos(filtros);
	const totalFiltros = secs.reduce((a, s) => a + (s.disabled ? 0 : s.count), 0);
	const limpiar = () => setFiltros({ ...FILTROS_VACIOS });
	// "Limpiar" del panel: deja la búsqueda como está.
	const limpiarPanel = () => setFiltros({ ...FILTROS_VACIOS, q: filtros.q });

	return (
		<div className="flex flex-col gap-3">
			{/* Búsqueda a la izquierda; activos/archivados, Filtros, Columnas y Exportar a la derecha */}
			<div className="flex flex-wrap items-center gap-2">
				<SearchInput value={filtros.q} onChange={(q) => setFiltros({ ...filtros, q })} placeholder="Buscar por N.º, cliente, carátula o expediente" className="min-w-0 flex-1 basis-64 lg:max-w-md" />
				<div className="ml-auto flex flex-wrap items-center gap-2">
					<Segmentado
						label="Casos activos o archivados"
						value={pestana}
						onChange={setPestana}
						options={[
							{ value: "activos", label: "Activos", count: cuenta.activos, icon: FolderOpen },
							{ value: "archivados", label: "Archivados", count: cuenta.archivados, icon: Archive },
						]}
					/>
					<Popover label="Filtros" icon={SlidersHorizontal} count={totalFiltros || undefined} active={totalFiltros > 0} align="right" panelClassName="w-[24rem] max-w-[calc(100vw-2rem)] p-0">
						<div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
							<p className="text-sm font-bold text-slate-900">Filtros</p>
							{totalFiltros > 0 && (
								<button type="button" onClick={limpiarPanel} className="h-8 rounded-lg px-2 text-xs font-semibold text-rose-700 hover:bg-rose-50">
									Limpiar ({totalFiltros})
								</button>
							)}
						</div>
						<div className="flex max-h-[65vh] flex-col gap-1 overflow-y-auto p-1.5">
							{secs.map((s) => (
								<SeccionPlegable key={s.key} s={s} />
							))}
						</div>
					</Popover>
					<ColumnasPopover {...columnas} />
					<button type="button" onClick={onExportar} className={cn(btn.secondary, "h-10")}>
						<FileDown className="size-4" />
						<span className="hidden sm:inline">Exportar Excel</span>
						<span className="sm:hidden">Exportar</span>
					</button>
				</div>
			</div>

			{/* Filtros activos, cada uno se quita solo */}
			<FiltrosActivos chips={chips.map((c) => ({ id: c.key, label: c.label, quitar: () => setFiltros(c.quitar(filtros)) }))} onLimpiar={limpiar} />
		</div>
	);
}
