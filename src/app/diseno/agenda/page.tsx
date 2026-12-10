"use client";

import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { CalendarDays, CalendarPlus, Check, ChevronLeft, ChevronRight, Clock, FolderOpen, MapPin, Plus, Sparkles, Users, Video, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BotonFiltros, FiltrosActivos } from "@/components/nuevo/TablaDatos";
import { Avatar, btn, Card, CardTitle, Chip, Drawer, EmptyState, PageHeader, TONES, Tabs } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { type Evento, eventosDemo, TIPOS, type TipoEvento } from "./datos";

type Vista = "mes" | "semana" | "dia";

const SINGULAR: Record<TipoEvento, string> = { audiencia: "Audiencia", comision: "Comisión médica", video: "Videollamada", reunion: "Reunión interna", vencimiento: "Vencimiento" };

// ── Fechas ─────────────────────────────────────────────────────────

const DIAS_CORTOS = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"];
const H_INICIO = 8;
const H_FIN = 20;
const HORA_PX = 56;

const mismoDia = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const sumarDias = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const lunesDe = (d: Date) => sumarDias(d, -((d.getDay() + 6) % 7));
const hora = (d: Date) => d.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const finDe = (e: Evento) => new Date(e.inicio.getTime() + e.duracion * 60_000);

function titulo(vista: Vista, cursor: Date) {
	if (vista === "mes") return capital(cursor.toLocaleDateString("es-AR", { month: "long", year: "numeric" }));
	if (vista === "dia") return capital(cursor.toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" }));
	const l = lunesDe(cursor);
	const d = sumarDias(l, 6);
	const f = (x: Date) => x.toLocaleDateString("es-AR", { day: "numeric", month: "short" });
	return `${f(l)} – ${f(d)}`;
}

// ── Página ─────────────────────────────────────────────────────────

export default function AgendaDemo() {
	const [eventos, setEventos] = useState<Evento[]>(eventosDemo);
	const [vista, setVista] = useState<Vista>("mes");
	const [cursor, setCursor] = useState(() => new Date());
	const [dir, setDir] = useState(0);
	// Vacío = todos los tipos.
	const [tipos, setTipos] = useState<TipoEvento[]>([]);
	const [abierto, setAbierto] = useState<Evento | null>(null);
	const [agendar, setAgendar] = useState(false);

	const visibles = useMemo(() => eventos.filter((e) => tipos.length === 0 || tipos.includes(e.tipo)), [eventos, tipos]);
	const proximos = useMemo(() => {
		const ahora = Date.now();
		return visibles.filter((e) => finDe(e).getTime() >= ahora).slice(0, 5);
	}, [visibles]);

	const mover = (n: number) => {
		setDir(n);
		setCursor((c) => (vista === "mes" ? new Date(c.getFullYear(), c.getMonth() + n, 1) : sumarDias(c, n * (vista === "semana" ? 7 : 1))));
	};
	const irHoy = () => {
		const h = new Date();
		setDir(h < cursor ? -1 : 1);
		setCursor(h);
	};
	const abrirDia = (d: Date) => {
		setDir(d < cursor ? -1 : 1);
		setCursor(d);
		setVista("dia");
	};

	const clave = vista === "mes" ? `${cursor.getFullYear()}-${cursor.getMonth()}` : vista === "semana" ? lunesDe(cursor).toDateString() : cursor.toDateString();
	const hoyCount = eventos.filter((e) => mismoDia(e.inicio, new Date())).length;

	return (
		<div className="space-y-6">
			<PageHeader
				icon={CalendarDays}
				tone="violet"
				eyebrow="Audiencias, comisiones y reuniones"
				title="Agenda"
				description={`Hoy tenés ${hoyCount} ${hoyCount === 1 ? "compromiso" : "compromisos"}. Tocá un evento para ver el detalle.`}
				actions={
					<button type="button" className={btn.primary} onClick={() => setAgendar(true)}>
						<CalendarPlus className="size-[18px]" />
						Agendar
					</button>
				}
			/>

			<div className="grid gap-6 lg:grid-cols-[290px_minmax(0,1fr)]">
				{/* Aside */}
				<div className="order-last space-y-6 lg:order-first">

					<Card index={2}>
						<CardTitle icon={Clock} tone="teal">
							Próximos
						</CardTitle>
						{proximos.length === 0 ? (
							<EmptyState text="No hay eventos próximos con estos filtros." />
						) : (
							<ul className="space-y-2">
								<AnimatePresence initial={false}>
									{proximos.map((e) => (
										<motion.li key={e.id} layout initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }}>
											<button
												type="button"
												onClick={() => setAbierto(e)}
												className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition hover:-translate-y-0.5 hover:bg-slate-50"
											>
												<span className={cn("flex size-11 shrink-0 flex-col items-center justify-center rounded-xl leading-none", TONES[TIPOS[e.tipo].tone].soft)}>
													<span className="text-[10px] font-semibold uppercase">{e.inicio.toLocaleDateString("es-AR", { month: "short" }).replace(".", "")}</span>
													<span className="text-base font-bold">{e.inicio.getDate()}</span>
												</span>
												<span className="min-w-0">
													<span className="block truncate text-sm font-semibold text-slate-900">{e.titulo}</span>
													<span className="block truncate text-xs text-slate-600">
														{mismoDia(e.inicio, new Date()) ? "Hoy" : capital(e.inicio.toLocaleDateString("es-AR", { weekday: "short" }))} · {hora(e.inicio)}
													</span>
												</span>
											</button>
										</motion.li>
									))}
								</AnimatePresence>
							</ul>
						)}
					</Card>
				</div>

				{/* Calendario */}
				<Card index={0} className="min-w-0 overflow-hidden p-0">
					<div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 md:p-5">
						<div className="flex items-center gap-1">
							<button type="button" aria-label="Anterior" className={btn.icon} onClick={() => mover(-1)}>
								<ChevronLeft className="size-5" />
							</button>
							<button type="button" aria-label="Siguiente" className={btn.icon} onClick={() => mover(1)}>
								<ChevronRight className="size-5" />
							</button>
							<AnimatePresence mode="wait" initial={false}>
								<motion.h2
									key={titulo(vista, cursor)}
									initial={{ opacity: 0, y: dir >= 0 ? 8 : -8 }}
									animate={{ opacity: 1, y: 0 }}
									exit={{ opacity: 0, y: dir >= 0 ? -8 : 8 }}
									transition={{ duration: 0.18 }}
									className="ml-2 text-lg font-bold tracking-tight text-slate-900"
								>
									{titulo(vista, cursor)}
								</motion.h2>
							</AnimatePresence>
						</div>
						<div className="flex flex-wrap items-center gap-2">
							<button type="button" className={cn(btn.ghost, "ring-1 ring-inset ring-slate-200")} onClick={irHoy}>
								Hoy
							</button>
							<BotonFiltros
								onLimpiar={() => setTipos([])}
								grupos={[
									{
										id: "tipo",
										label: "Tipo de evento",
										opciones: (Object.keys(TIPOS) as TipoEvento[]).map((t) => ({ value: t, label: TIPOS[t].label, dot: TONES[TIPOS[t].tone].dot, hint: eventos.filter((e) => e.tipo === t).length })),
										valor: tipos,
										onChange: (v) => setTipos(v as TipoEvento[]),
									},
								]}
							/>
							<Tabs
								value={vista}
								onChange={setVista}
								options={[
									{ value: "mes", label: "Mes" },
									{ value: "semana", label: "Semana" },
									{ value: "dia", label: "Día" },
								]}
							/>
						</div>
					</div>

					{tipos.length > 0 && (
						<div className="border-b border-slate-100 px-4 py-2.5 md:px-5">
							<FiltrosActivos chips={tipos.map((t) => ({ id: t, label: TIPOS[t].label, quitar: () => setTipos(tipos.filter((x) => x !== t)) }))} onLimpiar={() => setTipos([])} />
						</div>
					)}
					<div className="relative overflow-hidden">
						<AnimatePresence mode="popLayout" initial={false} custom={dir}>
							<motion.div
								key={`${vista}-${clave}`}
								custom={dir}
								variants={{
									entra: (d: number) => ({ x: d > 0 ? 60 : d < 0 ? -60 : 0, opacity: 0 }),
									centro: { x: 0, opacity: 1 },
									sale: (d: number) => ({ x: d > 0 ? -60 : d < 0 ? 60 : 0, opacity: 0 }),
								}}
								initial="entra"
								animate="centro"
								exit="sale"
								transition={{ type: "spring", stiffness: 320, damping: 32 }}
							>
								<LayoutGroup>
									{vista === "mes" && <VistaMes cursor={cursor} eventos={visibles} onEvento={setAbierto} onDia={abrirDia} />}
									{vista === "semana" && <Grilla dias={Array.from({ length: 7 }, (_, i) => sumarDias(lunesDe(cursor), i))} eventos={visibles} onEvento={setAbierto} onDia={abrirDia} />}
									{vista === "dia" && <Grilla dias={[cursor]} eventos={visibles} onEvento={setAbierto} detalle />}
								</LayoutGroup>
							</motion.div>
						</AnimatePresence>
					</div>
				</Card>
			</div>

			<Drawer open={!!abierto} onClose={() => setAbierto(null)} title={abierto?.titulo ?? "Evento"}>
				{abierto && <DetalleEvento e={abierto} onClose={() => setAbierto(null)} />}
			</Drawer>

			<Drawer open={agendar} onClose={() => setAgendar(false)} title="Agendar evento">
				<FormAgendar
					fechaBase={cursor}
					onClose={() => setAgendar(false)}
					onCrear={(e) => {
						setEventos((prev) => [...prev, { ...e, id: Math.max(0, ...prev.map((p) => p.id)) + 1 }].sort((a, b) => a.inicio.getTime() - b.inicio.getTime()));
						setTipos((prev) => (prev.length === 0 || prev.includes(e.tipo) ? prev : [...prev, e.tipo]));
						setAgendar(false);
					}}
				/>
			</Drawer>
		</div>
	);
}

// ── Vista mensual ──────────────────────────────────────────────────

function VistaMes({ cursor, eventos, onEvento, onDia }: { cursor: Date; eventos: Evento[]; onEvento: (e: Evento) => void; onDia: (d: Date) => void }) {
	const primero = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
	const inicio = lunesDe(primero);
	const ultimo = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
	const semanas = Math.ceil(((primero.getDay() + 6) % 7 + ultimo.getDate()) / 7);
	const dias = Array.from({ length: semanas * 7 }, (_, i) => sumarDias(inicio, i));
	const hoy = new Date();

	return (
		<div className="p-2 md:p-4">
			<div className="grid grid-cols-7 pb-2">
				{DIAS_CORTOS.map((d) => (
					<div key={d} className="text-center text-xs font-semibold uppercase tracking-wide text-slate-500">
						{d}
					</div>
				))}
			</div>
			<div className="grid grid-cols-7 gap-1 md:gap-1.5">
				{dias.map((d) => {
					const delMes = d.getMonth() === cursor.getMonth();
					const esHoy = mismoDia(d, hoy);
					const evs = eventos.filter((e) => mismoDia(e.inicio, d));
					const finde = d.getDay() === 0 || d.getDay() === 6;
					return (
						<div
							key={d.toDateString()}
							className={cn(
								"flex min-h-[72px] flex-col gap-1 rounded-2xl p-1 transition sm:min-h-[112px] sm:p-1.5",
								delMes ? (finde ? "bg-slate-50/70" : "bg-white") : "bg-slate-50/40 opacity-60",
								esHoy ? "ring-2 ring-[#09A4B5]" : "ring-1 ring-slate-100",
							)}
						>
							<button
								type="button"
								onClick={() => onDia(d)}
								aria-label={`Ver ${d.toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" })}`}
								className={cn(
									"flex size-8 items-center justify-center self-center rounded-full text-sm font-semibold transition hover:bg-slate-100 sm:self-start",
									esHoy ? "bg-[#07808E] text-white hover:bg-[#065F69]" : delMes ? "text-slate-800" : "text-slate-500",
								)}
							>
								{d.getDate()}
							</button>
							{/* Teléfono: puntitos */}
							<div className="flex flex-wrap justify-center gap-0.5 sm:hidden">
								{evs.slice(0, 4).map((e) => (
									<span key={e.id} className={cn("size-1.5 rounded-full", TONES[TIPOS[e.tipo].tone].dot)} />
								))}
							</div>
							{/* Escritorio: píldoras */}
							<div className="hidden flex-col gap-1 sm:flex">
								<AnimatePresence initial={false}>
									{evs.slice(0, 3).map((e) => (
										<motion.button
											key={e.id}
											type="button"
											layout
											initial={{ opacity: 0, scale: 0.85 }}
											animate={{ opacity: 1, scale: 1 }}
											exit={{ opacity: 0, scale: 0.85 }}
											transition={{ type: "spring", stiffness: 420, damping: 30 }}
											onClick={() => onEvento(e)}
											className={cn("truncate rounded-lg px-1.5 py-0.5 text-left text-[11px] font-semibold transition", TIPOS[e.tipo].pill)}
										>
											<span className="tabular-nums opacity-75">{hora(e.inicio)}</span> {e.titulo}
										</motion.button>
									))}
								</AnimatePresence>
								{evs.length > 3 && (
									<motion.button layout type="button" onClick={() => onDia(d)} className="rounded-lg px-1.5 text-left text-[11px] font-semibold text-slate-600 hover:text-slate-900">
										+{evs.length - 3} más
									</motion.button>
								)}
							</div>
						</div>
					);
				})}
			</div>
		</div>
	);
}

// ── Vista semanal / diaria (grilla horaria) ────────────────────────

function carriles(evs: Evento[]) {
	const fines: number[] = [];
	const asignado = new Map<number, number>();
	for (const e of evs) {
		let i = fines.findIndex((f) => f <= e.inicio.getTime());
		if (i === -1) i = fines.length;
		fines[i] = finDe(e).getTime();
		asignado.set(e.id, i);
	}
	return { asignado, total: Math.max(1, fines.length) };
}

function Grilla({ dias, eventos, onEvento, onDia, detalle = false }: { dias: Date[]; eventos: Evento[]; onEvento: (e: Evento) => void; onDia?: (d: Date) => void; detalle?: boolean }) {
	const horas = Array.from({ length: H_FIN - H_INICIO + 1 }, (_, i) => H_INICIO + i);
	const [ahora, setAhora] = useState(() => new Date());
	useEffect(() => {
		const t = setInterval(() => setAhora(new Date()), 60_000);
		return () => clearInterval(t);
	}, []);
	const minAhora = (ahora.getHours() - H_INICIO) * 60 + ahora.getMinutes();
	const alto = (H_FIN - H_INICIO) * HORA_PX;

	return (
		<div className="overflow-x-auto">
			<div className={cn("p-2 md:p-4", dias.length > 1 && "min-w-[760px]")}>
				<div className="grid" style={{ gridTemplateColumns: `52px repeat(${dias.length}, minmax(0, 1fr))` }}>
					<div />
					{dias.map((d) => {
						const esHoy = mismoDia(d, new Date());
						const cab = (
							<>
								<span className="text-xs font-semibold uppercase text-slate-500">{d.toLocaleDateString("es-AR", { weekday: dias.length > 1 ? "short" : "long" })}</span>
								<span className={cn("flex size-9 items-center justify-center rounded-full text-base font-bold", esHoy ? "bg-[#07808E] text-white" : "text-slate-800")}>{d.getDate()}</span>
							</>
						);
						return onDia ? (
							<button key={d.toDateString()} type="button" onClick={() => onDia(d)} className="flex flex-col items-center gap-0.5 rounded-xl pb-2 transition hover:bg-slate-50">
								{cab}
							</button>
						) : (
							<div key={d.toDateString()} className="flex flex-col items-center gap-0.5 pb-2">
								{cab}
							</div>
						);
					})}

					{/* Columna de horas */}
					<div className="relative" style={{ height: alto }}>
						{horas.map((h) => (
							<span key={h} className="absolute right-2 -translate-y-1/2 text-[11px] font-medium tabular-nums text-slate-500" style={{ top: (h - H_INICIO) * HORA_PX }}>
								{String(h).padStart(2, "0")}:00
							</span>
						))}
					</div>

					{dias.map((d) => {
						const evs = eventos.filter((e) => mismoDia(e.inicio, d));
						const { asignado, total } = carriles(evs);
						const esHoy = mismoDia(d, ahora);
						return (
							<div key={d.toDateString()} className={cn("relative border-l border-slate-100", esHoy && "bg-[#E6F5F7]/30")} style={{ height: alto }}>
								{horas.map((h) => (
									<div key={h} className="absolute inset-x-0 border-t border-slate-100" style={{ top: (h - H_INICIO) * HORA_PX }} />
								))}
								{esHoy && minAhora >= 0 && minAhora <= (H_FIN - H_INICIO) * 60 && (
									<div className="pointer-events-none absolute inset-x-0 z-10 flex items-center" style={{ top: (minAhora / 60) * HORA_PX }}>
										<span className="-ml-1 size-2.5 rounded-full bg-rose-500" />
										<span className="h-0.5 flex-1 bg-rose-500" />
									</div>
								)}
								<AnimatePresence initial={false}>
									{evs.map((e) => {
										const min = Math.max(0, (e.inicio.getHours() - H_INICIO) * 60 + e.inicio.getMinutes());
										const top = (min / 60) * HORA_PX;
										const h = Math.max(26, (e.duracion / 60) * HORA_PX - 3);
										const lane = asignado.get(e.id) ?? 0;
										return (
											<motion.button
												key={e.id}
												type="button"
												layout
												initial={{ opacity: 0, scale: 0.9 }}
												animate={{ opacity: 1, scale: 1 }}
												exit={{ opacity: 0, scale: 0.9 }}
												whileHover={{ y: -2, zIndex: 20 }}
												transition={{ type: "spring", stiffness: 380, damping: 30 }}
												onClick={() => onEvento(e)}
												className={cn("absolute overflow-hidden rounded-xl border-l-4 px-2 py-1 text-left shadow-sm hover:shadow-md", TIPOS[e.tipo].block)}
												style={{ top, height: h, left: `calc(${(lane / total) * 100}% + 3px)`, width: `calc(${100 / total}% - 6px)` }}
											>
												<span className="block truncate text-xs font-bold">{e.titulo}</span>
												<span className="block truncate text-[11px] opacity-80">
													{hora(e.inicio)} – {hora(finDe(e))}
													{detalle && ` · ${e.lugar}`}
												</span>
												{detalle && h > 70 && (
													<span className="mt-1 flex -space-x-1.5">
														{e.participantes.slice(0, 4).map((p) => (
															<Avatar key={p} name={p} size="sm" />
														))}
													</span>
												)}
											</motion.button>
										);
									})}
								</AnimatePresence>
								{detalle && evs.length === 0 && (
									<div className="absolute inset-x-4 top-8">
										<EmptyState text="Día libre: no hay eventos con estos filtros." />
									</div>
								)}
							</div>
						);
					})}
				</div>
			</div>
		</div>
	);
}

// ── Detalle ────────────────────────────────────────────────────────

function DetalleEvento({ e, onClose }: { e: Evento; onClose: () => void }) {
	const t = TIPOS[e.tipo];
	const filas = [
		{ icon: Clock, label: "Cuándo", valor: `${capital(e.inicio.toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" }))} · ${hora(e.inicio)} a ${hora(finDe(e))}` },
		{ icon: MapPin, label: "Lugar", valor: e.lugar },
	];
	return (
		<div className="flex flex-1 flex-col gap-5">
			<div className="flex items-start justify-between gap-3">
				<div>
					<Chip tone={t.tone}>{SINGULAR[e.tipo]}</Chip>
					<h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">{e.titulo}</h2>
				</div>
				<button type="button" aria-label="Cerrar" className={btn.icon} onClick={onClose}>
					<X className="size-5" />
				</button>
			</div>
			<ul className="space-y-3">
				{filas.map(({ icon: I, label, valor }, i) => (
					<motion.li key={label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.05 }} className="flex gap-3 rounded-2xl bg-slate-50 p-3">
						<I className="mt-0.5 size-5 shrink-0 text-slate-500" />
						<div>
							<p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
							<p className="text-sm font-medium text-slate-900">{valor}</p>
						</div>
					</motion.li>
				))}
				{e.caso && (
					<motion.li initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
						<Link href={`/diseno/casos/${e.caso.id}`} className="group flex items-center gap-3 rounded-2xl bg-[#E6F5F7] p-3 transition hover:-translate-y-0.5 hover:shadow-md">
							<FolderOpen className="size-5 text-[#07808E]" />
							<div className="flex-1">
								<p className="text-xs font-semibold uppercase tracking-wide text-[#07707C]">Caso</p>
								<p className="text-sm font-semibold text-[#065F69]">{e.caso.titulo}</p>
							</div>
							<ChevronRight className="size-5 text-[#07808E] transition group-hover:translate-x-1" />
						</Link>
					</motion.li>
				)}
			</ul>
			<div>
				<p className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
					<Users className="size-4" /> Participantes
				</p>
				<ul className="space-y-2">
					{e.participantes.map((p, i) => (
						<motion.li key={p} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.05 }} className="flex items-center gap-3">
							<Avatar name={p} size="md" />
							<span className="text-sm font-medium text-slate-800">{p}</span>
						</motion.li>
					))}
				</ul>
			</div>
			{e.nota && <p className="rounded-2xl bg-amber-50 p-3 text-sm text-amber-900">{e.nota}</p>}
			<div className="mt-auto flex flex-wrap gap-2 pt-4">
				{e.tipo === "video" && (
					<a href="#" onClick={(ev) => ev.preventDefault()} className={cn(btn.primary, "flex-1")}>
						<Video className="size-[18px]" /> Unirse
					</a>
				)}
				<button type="button" className={cn(btn.secondary, "flex-1")} onClick={onClose}>
					Cerrar
				</button>
			</div>
		</div>
	);
}

// ── Agendar ────────────────────────────────────────────────────────

function FormAgendar({ fechaBase, onCrear, onClose }: { fechaBase: Date; onCrear: (e: Omit<Evento, "id">) => void; onClose: () => void }) {
	const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
	const [titulo, setTitulo] = useState("");
	const [tipo, setTipo] = useState<TipoEvento>("audiencia");
	const [fecha, setFecha] = useState(iso(fechaBase));
	const [horaTxt, setHoraTxt] = useState("10:00");
	const input = "h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#09A4B5] focus:ring-4 focus:ring-[#09A4B5]/15";

	return (
		<form
			className="flex flex-1 flex-col gap-4"
			onSubmit={(ev) => {
				ev.preventDefault();
				if (!titulo.trim()) return;
				const [y, m, d] = fecha.split("-").map(Number);
				const [h, mi] = horaTxt.split(":").map(Number);
				onCrear({ titulo: titulo.trim(), tipo, inicio: new Date(y, m - 1, d, h, mi), duracion: 60, lugar: tipo === "video" ? "Google Meet" : "A definir", participantes: ["Jonatan Vilella"] });
			}}
		>
			<div className="flex items-center justify-between">
				<h2 className="text-2xl font-bold tracking-tight text-slate-900">Agendar evento</h2>
				<button type="button" aria-label="Cerrar" className={btn.icon} onClick={onClose}>
					<X className="size-5" />
				</button>
			</div>
			<label className="space-y-1.5">
				<span className="text-sm font-semibold text-slate-700">Título</span>
				<input autoFocus value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ej.: Audiencia de conciliación" className={input} />
			</label>
			<fieldset className="space-y-1.5">
				<legend className="text-sm font-semibold text-slate-700">Tipo</legend>
				<div className="flex flex-wrap gap-2 pt-1.5">
					{(Object.keys(TIPOS) as TipoEvento[]).map((t) => (
						<button
							key={t}
							type="button"
							aria-pressed={tipo === t}
							onClick={() => setTipo(t)}
							className={cn("min-h-10 rounded-xl px-3 text-sm font-semibold ring-1 ring-inset transition", tipo === t ? TONES[TIPOS[t].tone].chip : "bg-white text-slate-600 ring-slate-200")}
						>
							{TIPOS[t].label}
						</button>
					))}
				</div>
			</fieldset>
			<div className="grid grid-cols-2 gap-3">
				<label className="space-y-1.5">
					<span className="text-sm font-semibold text-slate-700">Fecha</span>
					<input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className={input} />
				</label>
				<label className="space-y-1.5">
					<span className="text-sm font-semibold text-slate-700">Hora</span>
					<input type="time" value={horaTxt} onChange={(e) => setHoraTxt(e.target.value)} className={input} />
				</label>
			</div>
			<p className="text-sm text-slate-600">Es una demo: el evento aparece en el calendario pero no se guarda.</p>
			<button type="submit" disabled={!titulo.trim()} className={cn(btn.primary, "mt-auto disabled:pointer-events-none disabled:opacity-50")}>
				<Plus className="size-[18px]" /> Agendar
			</button>
		</form>
	);
}
