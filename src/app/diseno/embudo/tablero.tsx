"use client";

import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { AlertTriangle, ArrowRight, Clock, EllipsisVertical, Eye, Pencil, Phone, Tag, Trash2 } from "lucide-react";
import { useState } from "react";
import { Avatar, btn, Chip, EmptyState, TONES, WhatsAppIcon } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { type ColumnaTabla, TablaDatos } from "@/components/nuevo/TablaDatos";
import { Burst, CANAL_ICON, COL_ESTILO, colorCanal, useAfuera } from "./comun";
import { canal, COLUMNAS, fecha, hace, horasDesde, type Lead, ordenEtapa, persona, servicio, tituloColumna } from "./datos";

export interface Acciones {
	onOpen: (id: number) => void;
	onMove: (id: number, col: number) => void;
	onEdit: (id: number) => void;
	onDelete: (id: number) => void;
}

const SIG = [1, 2, 3, 4, 12, 5, 13, 6, 8, 9];
export const siguiente = (col: number) => {
	const i = ordenEtapa(col);
	return i >= 0 && i < SIG.length - 1 ? SIG[i + 1] : null;
};
const tel = (t: string) => `tel:${t.replace(/\s|-/g, "")}`;

function Equipo({ lead }: { lead: Lead }) {
	const ids = [lead.vendedorId, lead.abogInternoId, lead.abogRespId].filter((x): x is number => !!x);
	return (
		<span className="flex -space-x-2" title={ids.map(persona).join(", ")}>
			{ids.map((id) => (
				<span key={id} className="rounded-2xl ring-2 ring-white">
					<Avatar name={persona(id)} size="sm" />
				</span>
			))}
			<span className="sr-only">Equipo: {ids.map(persona).join(", ")}</span>
		</span>
	);
}

function CanalBadge({ id }: { id: number }) {
	const Icon = CANAL_ICON[id] ?? Tag;
	return (
		<span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-slate-700 ring-1 ring-inset ring-slate-200">
			<Icon className={cn("size-3.5", id === 6 && "text-emerald-600")} />
			{canal(id)}
		</span>
	);
}

function Menu({ lead, a }: { lead: Lead; a: Acciones }) {
	const [open, setOpen] = useState(false);
	const ref = useAfuera<HTMLDivElement>(open, () => setOpen(false));
	const items = [
		{ label: "Ver detalles", icon: Eye, fn: () => a.onOpen(lead.id) },
		{ label: "Editar", icon: Pencil, fn: () => a.onEdit(lead.id) },
		{ label: "Eliminar", icon: Trash2, fn: () => a.onDelete(lead.id), danger: true },
	];
	return (
		<div ref={ref} className="relative -mr-2 -mt-2">
			<button type="button" aria-label={`Opciones de ${lead.nombre}`} aria-expanded={open} className={btn.icon} onClick={() => setOpen((o) => !o)}>
				<EllipsisVertical className="size-4" />
			</button>
			<AnimatePresence>
				{open && (
					<>
						<motion.div
							role="menu"
							initial={{ opacity: 0, scale: 0.9, y: -4 }}
							animate={{ opacity: 1, scale: 1, y: 0 }}
							exit={{ opacity: 0, scale: 0.9, y: -4 }}
							style={{ originX: 1, originY: 0 }}
							className="absolute right-0 top-full z-40 w-44 rounded-xl border border-slate-200 bg-white p-1 shadow-xl"
						>
							{items.map((it) => (
								<button
									key={it.label}
									type="button"
									role="menuitem"
									onClick={() => {
										setOpen(false);
										it.fn();
									}}
									className={cn("flex h-10 w-full items-center gap-2 rounded-lg px-3 text-sm font-medium", it.danger ? "text-rose-700 hover:bg-rose-50" : "text-slate-700 hover:bg-slate-50")}
								>
									<it.icon className="size-4" />
									{it.label}
								</button>
							))}
						</motion.div>
					</>
				)}
			</AnimatePresence>
		</div>
	);
}

function LeadCard({ lead, burst, a }: { lead: Lead; burst: boolean; a: Acciones }) {
	const sinContactar = lead.columnId === 1 && horasDesde(lead.creado) > 24;
	const sig = siguiente(lead.columnId);
	return (
		<motion.article
			layout
			layoutId={`lead-${lead.id}`}
			initial={{ opacity: 0, scale: 0.9 }}
			animate={{ opacity: 1, scale: 1 }}
			exit={{ opacity: 0, scale: 0.9 }}
			whileHover={{ y: -3 }}
			transition={{ type: "spring", stiffness: 380, damping: 32 }}
			className={cn("relative rounded-2xl border p-3.5 shadow-sm transition-shadow hover:shadow-lg", colorCanal(lead.canalId), sinContactar && "border-rose-300")}
		>
			{burst && <Burst />}
			<div className="flex items-start justify-between gap-2">
				<h3 className="text-[15px] font-semibold leading-tight text-slate-900">
					<button type="button" onClick={() => a.onOpen(lead.id)} className="rounded text-left hover:text-[#07707C] hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#09A4B5]/25">
						{lead.nombre}
					</button>
				</h3>
				<Menu lead={lead} a={a} />
			</div>
			<p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
				<Phone className="size-3.5 shrink-0 text-slate-400" />
				{lead.telefono}
			</p>
			<p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-700">
				<Tag className="size-3.5 shrink-0 text-slate-400" />
				{servicio(lead.servicioId)}
			</p>
			<p className="mt-0.5 pl-5 text-xs text-slate-500">
				{lead.provincia} - {lead.ciudad}
			</p>
			<div className="mt-3 flex items-center justify-between text-xs">
				<span className="text-slate-500">Lead #{lead.id}</span>
				<span className="font-semibold text-slate-900">{fecha(lead.creado)}</span>
			</div>
			{sinContactar && (
				<p className="mt-2 flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700">
					<AlertTriangle className="size-3.5" />
					{hace(lead.creado)} sin contactar
				</p>
			)}
			{lead.columnId === 1 && !sinContactar && (
				<p className="mt-2 flex items-center gap-1 text-xs text-slate-500">
					<Clock className="size-3.5" />
					{hace(lead.creado)}
				</p>
			)}
			<div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5">
				<Equipo lead={lead} />
				<CanalBadge id={lead.canalId} />
			</div>
			<div className="mt-2 flex items-center gap-1">
				<a href="#whatsapp" aria-label={`Escribir por WhatsApp a ${lead.nombre}`} className={cn(btn.icon, "text-emerald-700 hover:bg-emerald-50")}>
					<WhatsAppIcon className="size-[18px]" />
				</a>
				<a href={tel(lead.telefono)} aria-label={`Llamar a ${lead.nombre}`} className={cn(btn.icon, "text-violet-700 hover:bg-violet-50")}>
					<Phone className="size-[18px]" />
				</a>
				<label className="ml-auto min-w-0 flex-1">
					<span className="sr-only">Mover a otra etapa</span>
					<select
						value=""
						onChange={(e) => e.target.value && a.onMove(lead.id, Number(e.target.value))}
						className="h-10 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 outline-none focus:border-[#09A4B5] focus:ring-4 focus:ring-[#09A4B5]/15"
					>
						<option value="">Mover a…</option>
						{COLUMNAS.filter((c) => c.id !== lead.columnId).map((c) => (
							<option key={c.id} value={c.id}>
								{c.titulo}
							</option>
						))}
					</select>
				</label>
				{sig && (
					<motion.button
						type="button"
						whileTap={{ scale: 0.88 }}
						onClick={() => a.onMove(lead.id, sig)}
						aria-label={`Avanzar a ${tituloColumna(sig)}`}
						title={`Avanzar a ${tituloColumna(sig)}`}
						className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F5F7] text-[#065F69] transition hover:bg-[#D3EEF1]"
					>
						<ArrowRight className="size-4" />
					</motion.button>
				)}
			</div>
		</motion.article>
	);
}

export function Tablero({ leads, columnas, burst, a }: { leads: Lead[]; columnas: number[]; burst: number | null; a: Acciones }) {
	const [sobre, setSobre] = useState<number | null>(null);
	return (
		<LayoutGroup>
			<div className="-mx-4 overflow-x-auto px-4 pb-3 md:-mx-5 md:px-5">
				<div className="flex gap-3">
					{columnas.map((colId) => {
						const col = COLUMNAS.find((c) => c.id === colId);
						const est = COL_ESTILO[colId];
						const Icon = est.icon;
						const items = leads.filter((l) => l.columnId === colId);
						return (
							<section
								key={colId}
								aria-label={col?.titulo}
								onDragOver={(e) => {
									e.preventDefault();
									setSobre(colId);
								}}
								onDragLeave={() => setSobre((s) => (s === colId ? null : s))}
								onDrop={(e) => {
									e.preventDefault();
									setSobre(null);
									const id = Number(e.dataTransfer.getData("text/plain"));
									if (id) a.onMove(id, colId);
								}}
								className={cn("flex w-[286px] shrink-0 flex-col gap-2.5 rounded-2xl p-2.5 transition-colors", sobre === colId ? "bg-[#E6F5F7] ring-2 ring-[#09A4B5]" : "bg-slate-50")}
							>
								<header className={cn("flex items-center justify-between rounded-xl px-2.5 py-2", TONES[est.tone].soft)}>
									<h2 className="flex items-center gap-2 text-sm font-bold">
										<Icon className="size-4" />
										{col?.titulo}
									</h2>
									<motion.span key={items.length} initial={{ scale: 1.5 }} animate={{ scale: 1 }} className="rounded-full bg-white/80 px-2 py-0.5 text-xs font-bold">
										{items.length}
									</motion.span>
								</header>
								<div className="flex min-h-28 flex-col gap-2.5">
									<AnimatePresence mode="popLayout">
										{items.map((l) => (
											<div
												key={l.id}
												draggable
												onDragStart={(e) => {
													e.dataTransfer.setData("text/plain", String(l.id));
													e.dataTransfer.effectAllowed = "move";
												}}
												className="cursor-grab active:cursor-grabbing"
											>
												<LeadCard lead={l} burst={burst === l.id} a={a} />
											</div>
										))}
									</AnimatePresence>
									{items.length === 0 && (
										<div className="flex flex-col items-center gap-1.5 rounded-xl border-2 border-dashed border-slate-200 px-3 py-7 text-center text-xs text-slate-500">
											<Icon className="size-6 opacity-50" />
											Sin leads
										</div>
									)}
								</div>
							</section>
						);
					})}
				</div>
			</div>
		</LayoutGroup>
	);
}

// ── Vista lista ───────────────────────────────────────────────────

const nombreOGuion = (id?: number) => (id ? persona(id) : "—");

function columnasLista(a: Acciones): ColumnaTabla<Lead>[] {
	return [
		{ id: "id", label: "ID", oculta: true, orden: (l) => l.id, className: "w-[1%] whitespace-nowrap", render: (l) => <span className="tabular-nums text-slate-500">#{l.id}</span> },
		{
			id: "cliente",
			label: "Cliente",
			fija: true,
			orden: (l) => l.nombre,
			className: "min-w-[160px]",
			render: (l) => (
				<span className="flex flex-col">
					<button type="button" onClick={() => a.onOpen(l.id)} className="w-fit text-left font-semibold text-slate-900 hover:text-[#07707C] hover:underline">
						{l.nombre}
					</button>
					<span className="text-xs text-slate-500">
						{l.ciudad}, {l.provincia}
					</span>
				</span>
			),
		},
		{ id: "provincia", label: "Provincia", oculta: true, orden: (l) => l.provincia, className: "whitespace-nowrap", render: (l) => l.provincia },
		{ id: "ciudad", label: "Ciudad", oculta: true, orden: (l) => l.ciudad, className: "whitespace-nowrap", render: (l) => l.ciudad },
		{ id: "servicio", label: "Servicio", orden: (l) => servicio(l.servicioId), className: "whitespace-nowrap", render: (l) => <Chip tone="slate">{servicio(l.servicioId)}</Chip> },
		{ id: "canal", label: "Canal", orden: (l) => canal(l.canalId), className: "whitespace-nowrap", render: (l) => <CanalBadge id={l.canalId} /> },
		{ id: "etapa", label: "Etapa", orden: (l) => ordenEtapa(l.columnId), className: "whitespace-nowrap", render: (l) => <Chip tone={COL_ESTILO[l.columnId].tone}>{tituloColumna(l.columnId)}</Chip> },
		{ id: "vendedora", label: "Vendedora", orden: (l) => persona(l.vendedorId), className: "whitespace-nowrap", render: (l) => persona(l.vendedorId) },
		{ id: "interno", label: "Abog. interno", oculta: true, orden: (l) => nombreOGuion(l.abogInternoId), className: "whitespace-nowrap", render: (l) => nombreOGuion(l.abogInternoId) },
		{ id: "responsable", label: "Responsable", orden: (l) => nombreOGuion(l.abogRespId), className: "whitespace-nowrap", render: (l) => nombreOGuion(l.abogRespId) },
		{ id: "creado", label: "Creado", oculta: true, orden: (l) => l.creado, className: "whitespace-nowrap", render: (l) => <span className="tabular-nums text-slate-600">{fecha(l.creado)}</span> },
		{ id: "telefono", label: "Teléfono", oculta: true, className: "whitespace-nowrap", render: (l) => <span className="tabular-nums text-slate-600">{l.telefono}</span> },
		{ id: "email", label: "Email", oculta: true, orden: (l) => l.email, className: "whitespace-nowrap", render: (l) => <span className="text-slate-600">{l.email}</span> },
		{
			id: "acciones",
			label: "Acciones",
			fija: true,
			align: "right",
			className: "w-[1%] whitespace-nowrap",
			render: (l) => (
				<div className="flex justify-end">
					<button type="button" aria-label={`Ver ${l.nombre}`} className={cn(btn.icon, "size-9")} onClick={() => a.onOpen(l.id)}>
						<Eye className="size-4" />
					</button>
					<button type="button" aria-label={`Editar ${l.nombre}`} className={cn(btn.icon, "size-9")} onClick={() => a.onEdit(l.id)}>
						<Pencil className="size-4" />
					</button>
					<button type="button" aria-label={`Eliminar ${l.nombre}`} className={cn(btn.icon, "size-9 hover:bg-rose-50 hover:text-rose-700")} onClick={() => a.onDelete(l.id)}>
						<Trash2 className="size-4" />
					</button>
				</div>
			),
		},
	];
}

export function Lista({ leads, a }: { leads: Lead[]; a: Acciones }) {
	return (
		<TablaDatos
			id="embudo-lista"
			columnas={columnasLista(a)}
			filas={leads}
			clave={(l) => l.id}
			onFila={(l) => a.onOpen(l.id)}
			porPagina={25}
			vacio="No hay oportunidades con esos filtros."
			titulo={<span className="text-sm text-slate-600">{leads.length === 1 ? "1 oportunidad" : `${leads.length} oportunidades`}</span>}
		/>
	);
}
