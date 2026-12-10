"use client";

import { motion, useReducedMotion, type Variants } from "framer-motion";
import {
	AlertTriangle,
	ArrowRight,
	ArrowUpRight,
	CalendarDays,
	CalendarPlus,
	Check,
	CheckCircle2,
	Clock,
	FolderOpen,
	FolderPlus,
	ListChecks,
	MapPin,
	RefreshCw,
	Scale,
	Sparkles,
	UserPlus,
	Video,
} from "lucide-react";
import Link from "next/link";
import type React from "react";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import NegociacionesCierres from "@/components/nuevo/NegociacionesCierres";
import { type ColumnaTabla, TablaDatos } from "@/components/nuevo/TablaDatos";
import { HeroDecor, useDemo, useTo } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";

// Misma respuesta que usa el panel actual (/dashboard/legal-stats).
export interface DashData {
	stats: { totalCases: number; pendingDeadlines7Days: number; pendingTasks: number; upcomingEvents7Days: number };
	myDay: {
		deadlines: { id: number; title: string; dueDate: string; dueTime?: string; case: { id: number; title: string } }[];
		events: { id: number; title: string; date: string; time?: string; location?: string; case: { id: number; title: string } }[];
		tasks: { id: number; title: string; priority: string; dueDate: string; project: { id: number; name: string } | null }[];
		calendarEvents: { id: number; title: string; start: string; allDay: boolean; meetLink?: string }[];
	};
	recentCases: {
		id: number;
		title: string;
		number: number;
		status: string;
		createdAt: string;
		customer: { id: number; name: string } | null;
		responsibleLawyer: { id: number; name: string } | null;
	}[];
	urgentDeadlines: { id: number; title: string; dueDate: string; dueTime?: string; case: { id: number; title: string } }[];
}

export interface InicioViewProps {
	data: DashData | null;
	loading: boolean;
	firstName: string;
	filter: "all" | "mine";
	setFilter: (f: "all" | "mine") => void;
	onRefresh: () => void;
}

// ── Helpers ────────────────────────────────────────────────────────

const fecha = (iso: string) => {
	const d = new Date(iso);
	return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("es-AR", { day: "2-digit", month: "short" });
};
const hora = (iso: string) => {
	const d = new Date(iso);
	return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false });
};
const diasHasta = (iso: string) => Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
const plural = (n: number, uno: string, muchos: string) => `${n} ${n === 1 ? uno : muchos}`;

function saludo() {
	const h = new Date().getHours();
	return h < 13 ? "Buen día" : h < 20 ? "Buenas tardes" : "Buenas noches";
}

const AVATAR_TONES = [
	"bg-[#D3EEF1] text-[#065F69]",
	"bg-violet-100 text-violet-800",
	"bg-amber-100 text-amber-900",
	"bg-rose-100 text-rose-800",
	"bg-blue-100 text-blue-800",
	"bg-emerald-100 text-emerald-800",
];
function tono(texto: string, paleta: string[]) {
	let h = 0;
	for (const ch of texto) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
	return paleta[h % paleta.length];
}
const iniciales = (n: string) =>
	n
		.replace(/^(Dr|Dra)\.\s*/i, "")
		.split(/[\s,]+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((p) => p[0]?.toUpperCase())
		.join("");

const STATUS_TONES = [
	"bg-blue-50 text-blue-800 ring-blue-200",
	"bg-amber-50 text-amber-900 ring-amber-200",
	"bg-emerald-50 text-emerald-800 ring-emerald-200",
	"bg-violet-50 text-violet-800 ring-violet-200",
	"bg-rose-50 text-rose-800 ring-rose-200",
	"bg-[#E6F5F7] text-[#065F69] ring-[#BFE4E9]",
];

/** Número que sube desde 0 al aparecer. */
function CountUp({ value }: { value: number }) {
	const reduce = useReducedMotion();
	const [n, setN] = useState(reduce ? value : 0);
	useEffect(() => {
		if (reduce) {
			setN(value);
			return;
		}
		let raf = 0;
		const t0 = performance.now();
		const tick = (t: number) => {
			const p = Math.min(1, (t - t0) / 900);
			setN(Math.round(value * (1 - (1 - p) ** 3)));
			if (p < 1) raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	}, [value, reduce]);
	return <>{n}</>;
}

const aparecer: Variants = {
	hidden: { opacity: 0, y: 14 },
	show: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.06, duration: 0.4, ease: [0.22, 1, 0.36, 1] as const } }),
};

function Panel({
	title,
	icon: Icon,
	iconTone,
	action,
	children,
	className,
	index = 0,
}: {
	title: string;
	icon: React.ComponentType<{ className?: string }>;
	iconTone: string;
	action?: React.ReactNode;
	children: React.ReactNode;
	className?: string;
	index?: number;
}) {
	return (
		<motion.section
			variants={aparecer}
			initial="hidden"
			animate="show"
			custom={index}
			className={cn(
				"flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,41,58,0.04),0_8px_24px_-12px_rgba(16,41,58,0.12)]",
				className,
			)}
		>
			<div className="flex items-center justify-between gap-3">
				<h2 className="flex items-center gap-2.5 text-[17px] font-semibold">
					<span className={cn("flex size-8 items-center justify-center rounded-xl", iconTone)}>
						<Icon className="size-[18px]" />
					</span>
					{title}
				</h2>
				{action}
			</div>
			{children}
		</motion.section>
	);
}

function Empty({ text }: { text: string }) {
	return (
		<div className="flex flex-col items-center gap-2 rounded-2xl bg-slate-50 px-4 py-7 text-center text-sm text-slate-600">
			<span className="flex size-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
				<CheckCircle2 className="size-5" />
			</span>
			{text}
		</div>
	);
}

const linkAccion = "text-sm font-semibold text-[#07707C] hover:text-[#055A63] inline-flex items-center gap-1";

// ── Vista ──────────────────────────────────────────────────────────

type CasoReciente = DashData["recentCases"][number];

function columnasRecientes(to: (href: string) => string): ColumnaTabla<CasoReciente>[] {
	return [
		{
			id: "caso",
			label: "Caso",
			fija: true,
			orden: (c) => c.title,
			className: "min-w-[240px]",
			render: (c) => (
				<Link href={to(`/admin/legal-cases/${c.id}`)} className="group flex items-center gap-3">
					<span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold", tono(c.title, AVATAR_TONES))}>{iniciales(c.customer?.name ?? c.title)}</span>
					<span className="flex flex-col">
						<span className="font-semibold text-slate-900 group-hover:text-[#07707C]">{c.title}</span>
						<span className="text-xs text-slate-500">#{c.number}</span>
					</span>
				</Link>
			),
		},
		{ id: "numero", label: "Número", oculta: true, orden: (c) => c.number, className: "whitespace-nowrap", render: (c) => <span className="tabular-nums text-slate-600">#{c.number}</span> },
		{ id: "cliente", label: "Cliente", orden: (c) => c.customer?.name ?? "", className: "whitespace-nowrap", render: (c) => c.customer?.name ?? "—" },
		{
			id: "estado",
			label: "Estado",
			orden: (c) => c.status,
			className: "whitespace-nowrap",
			render: (c) => <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset", tono(c.status, STATUS_TONES))}>{c.status}</span>,
		},
		{
			id: "responsable",
			label: "Responsable",
			orden: (c) => c.responsibleLawyer?.name ?? "",
			className: "whitespace-nowrap",
			render: (c) =>
				c.responsibleLawyer ? (
					<span className="flex items-center gap-2 text-slate-700">
						<span className={cn("flex size-7 items-center justify-center rounded-full text-[11px] font-bold", tono(c.responsibleLawyer.name, AVATAR_TONES))}>{iniciales(c.responsibleLawyer.name)}</span>
						{c.responsibleLawyer.name}
					</span>
				) : (
					<span className="rounded-full border border-dashed border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-500">Sin asignar</span>
				),
		},
		{ id: "alta", label: "Alta", orden: (c) => c.createdAt, className: "whitespace-nowrap", render: (c) => <span className="text-slate-500">{fecha(c.createdAt)}</span> },
	];
}

export default function InicioView({ data, loading, firstName, filter, setFilter, onRefresh }: InicioViewProps) {
	const to = useTo();
	const demo = useDemo();
	const [hechas, setHechas] = useState<Record<number, boolean>>({});
	const hoy = new Date().toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });
	const cargando = loading && !data;

	const s = data?.stats;
	const day = data?.myDay;
	const agenda = [
		...(day?.events ?? []).map((e) => ({
			key: `e${e.id}`,
			time: e.time?.slice(0, 5) ?? "",
			title: e.title,
			sub: [e.case?.title, e.location].filter(Boolean).join(" · "),
			href: e.case ? `/admin/legal-cases/${e.case.id}` : undefined,
			meet: undefined as string | undefined,
			kind: "judicial" as const,
		})),
		...(day?.calendarEvents ?? []).map((c) => ({
			key: `c${c.id}`,
			time: c.allDay ? "Todo el día" : hora(c.start),
			title: c.title,
			sub: "",
			href: undefined,
			meet: c.meetLink,
			kind: c.meetLink ? ("video" as const) : ("interno" as const),
		})),
	].sort((a, b) => a.time.localeCompare(b.time));

	const vencenHoy = day?.deadlines.length ?? 0;
	const tareas = day?.tasks ?? [];
	const nHechas = tareas.filter((t) => hechas[t.id]).length;
	const progreso = tareas.length ? Math.round((nHechas / tareas.length) * 100) : 0;

	const stats = [
		{ label: "Casos activos", value: s?.totalCases, icon: FolderOpen, href: "/admin/legal-cases", card: "from-[#E6F5F7] to-white", tile: "bg-[#07808E] text-white" },
		{ label: "Vencen en 7 días", value: s?.pendingDeadlines7Days, icon: AlertTriangle, href: "/admin/legal-cases", card: "from-rose-50 to-white", tile: "bg-rose-600 text-white" },
		{ label: "Tareas pendientes", value: s?.pendingTasks, icon: ListChecks, href: "/admin/workspace", card: "from-amber-50 to-white", tile: "bg-amber-500 text-white" },
		{ label: "Eventos en 7 días", value: s?.upcomingEvents7Days, icon: CalendarDays, href: "/admin/calendar", card: "from-violet-50 to-white", tile: "bg-violet-600 text-white" },
	];

	const acciones = [
		{ label: "Cargar caso", icon: FolderPlus, href: "/admin/legal-cases" },
		{ label: "Nuevo cliente", icon: UserPlus, href: "/admin/customers" },
		{ label: "Agendar", icon: CalendarPlus, href: "/admin/calendar" },
	];

	const kindStyle = {
		judicial: { dot: "bg-[#07808E] ring-[#BFE4E9]", card: "border-[#BFE4E9] bg-[#F0FAFB]", tag: "Judicial", tagTone: "bg-[#D3EEF1] text-[#065F69]" },
		video: { dot: "bg-violet-600 ring-violet-200", card: "border-violet-200 bg-violet-50/70", tag: "Videollamada", tagTone: "bg-violet-100 text-violet-800" },
		interno: { dot: "bg-amber-500 ring-amber-200", card: "border-amber-200 bg-amber-50/70", tag: "Interno", tagTone: "bg-amber-100 text-amber-900" },
	};

	return (
		<div className="flex flex-col gap-6">
			{/* ── Encabezado con color ─────────────────────────────── */}
			<motion.section
				variants={aparecer}
				initial="hidden"
				animate="show"
				className="relative overflow-hidden rounded-3xl bg-[#0B6E7A] p-6 text-white shadow-lg shadow-[#07808E]/20 md:p-8"
			>
				{/* Decoración */}
				<HeroDecor icon={Scale} />
				<motion.span aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-1/3 size-64 rounded-full bg-[#09A4B5]/40 blur-3xl" animate={{ x: [0, 60, -20, 0], scale: [1, 1.15, 0.95, 1] }} transition={{ duration: 14, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }} />

				<div className="relative flex flex-wrap items-end justify-between gap-6">
					<div className="max-w-2xl">
						<p className="flex items-center gap-2 text-sm font-medium text-[#BDEFF4]">
							<Sparkles className="size-4" />
							<span className="inline-block first-letter:uppercase">{hoy}</span>
						</p>
						<h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
							{saludo()}
							{firstName ? `, ${firstName}` : ""}
						</h1>
						{cargando ? (
							<Skeleton className="mt-3 h-8 w-80 bg-white/20" />
						) : (
							<div className="mt-4 flex flex-wrap gap-2">
								<motion.span initial={{ opacity: 0, scale: 0.6, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 400, damping: 18, delay: 0.33 }}
									className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-sm font-medium backdrop-blur">
									<CalendarDays className="size-4" />
									{plural(agenda.length, "evento", "eventos")} hoy
								</motion.span>
								<motion.span initial={{ opacity: 0, scale: 0.6, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 400, damping: 18, delay: 0.41 }}
									className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-sm font-medium backdrop-blur">
									<ListChecks className="size-4" />
									{plural(tareas.length - nHechas, "tarea", "tareas")} por hacer
								</motion.span>
								<motion.span initial={{ opacity: 0, scale: 0.6, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 400, damping: 18, delay: 0.49 }}
									className={cn(
										"inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold",
										vencenHoy ? "bg-white text-rose-700" : "bg-white/15",
									)}
								>
									<AlertTriangle className="size-4" />
									{vencenHoy ? `${plural(vencenHoy, "vencimiento", "vencimientos")} hoy` : "Sin vencimientos hoy"}
								</motion.span>
							</div>
						)}
					</div>
					<div className="flex flex-wrap gap-2">
						{acciones.map(({ label, icon: Icon, href }) => (
							<Link
								key={label}
								href={to(href)}
								className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-[#0B6E7A] shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
							>
								<Icon className="size-[18px]" />
								{label}
							</Link>
						))}
						<button
							type="button"
							onClick={onRefresh}
							aria-label="Actualizar"
							className="inline-flex size-11 items-center justify-center rounded-xl bg-white/15 text-white transition hover:bg-white/25"
						>
							<RefreshCw className={cn("size-[18px]", loading && "animate-spin")} />
						</button>
					</div>
				</div>
			</motion.section>

			{/* ── Indicadores ──────────────────────────────────────── */}
			<div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
				{stats.map(({ label, value, icon: Icon, href, card, tile }, i) => (
					<motion.div key={label} variants={aparecer} initial="hidden" animate="show" custom={i + 1}>
						<Link
							href={to(href)}
							className={cn(
								"group flex h-full flex-col gap-4 rounded-3xl border border-slate-200/80 bg-gradient-to-br p-4 shadow-[0_1px_2px_rgba(16,41,58,0.04)] transition duration-200 hover:-translate-y-1 hover:shadow-lg md:p-5",
								card,
							)}
						>
							<div className="flex items-start justify-between">
								<span className={cn("flex size-11 items-center justify-center rounded-2xl shadow-sm", tile)}>
									<Icon className="size-5" />
								</span>
								<ArrowUpRight className="size-5 text-slate-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-slate-700" />
							</div>
							<div>
								{value === undefined ? (
									<Skeleton className="h-9 w-16" />
								) : (
									<span className="block text-4xl font-bold tabular-nums tracking-tight text-slate-900">
										<CountUp value={value} />
									</span>
								)}
								<span className="mt-1 block text-sm font-medium text-slate-600">{label}</span>
							</div>
						</Link>
					</motion.div>
				))}
			</div>

			<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
				{/* ── Agenda (línea de tiempo) ──────────────────────── */}
				<Panel
					index={5}
					title="Agenda de hoy"
					icon={CalendarDays}
					iconTone="bg-[#E6F5F7] text-[#07808E]"
					action={
						<Link href={to("/admin/calendar")} className={linkAccion}>
							Calendario <ArrowRight className="size-3.5" />
						</Link>
					}
				>
					{cargando ? (
						<Skeleton className="h-32 w-full rounded-2xl" />
					) : agenda.length === 0 ? (
						<Empty text="Día libre de eventos. ¡Aprovechalo!" />
					) : (
						<ol className="relative flex flex-col gap-3 before:absolute before:bottom-3 before:left-[62px] before:top-3 before:w-px before:bg-slate-200">
							{agenda.map((ev) => {
								const k = kindStyle[ev.kind];
								return (
									<li key={ev.key} className="relative flex gap-3">
										<span className="w-12 shrink-0 pt-3 text-right text-sm font-bold tabular-nums text-slate-700">{ev.time}</span>
										<span className={cn("relative z-10 mt-[15px] size-3 shrink-0 rounded-full ring-4", k.dot)} />
										<div className={cn("flex flex-1 flex-col gap-1 rounded-2xl border px-3 py-2.5 transition hover:shadow-sm", k.card)}>
											<span className={cn("w-fit rounded-full px-2 py-0.5 text-[11px] font-semibold", k.tagTone)}>{k.tag}</span>
											{ev.href ? (
												<Link href={to(ev.href)} className="text-sm font-semibold hover:underline">
													{ev.title}
												</Link>
											) : (
												<span className="text-sm font-semibold">{ev.title}</span>
											)}
											{ev.sub && (
												<span className="flex items-center gap-1 text-xs text-slate-600">
													<MapPin className="size-3" />
													{ev.sub}
												</span>
											)}
											{ev.meet && (
												<a
													href={ev.meet}
													target="_blank"
													rel="noreferrer"
													className="mt-1 inline-flex w-fit items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-violet-700"
												>
													<Video className="size-3.5" /> Unirse ahora
												</a>
											)}
										</div>
									</li>
								);
							})}
						</ol>
					)}
				</Panel>

				{/* ── Tareas con progreso ───────────────────────────── */}
				<Panel
					index={6}
					title="Mis tareas de hoy"
					icon={ListChecks}
					iconTone="bg-amber-100 text-amber-700"
					action={
						<Link href={to("/admin/workspace")} className={linkAccion}>
							Ver todas <ArrowRight className="size-3.5" />
						</Link>
					}
				>
					{cargando ? (
						<Skeleton className="h-32 w-full rounded-2xl" />
					) : tareas.length === 0 ? (
						<Empty text="No tenés tareas que venzan hoy." />
					) : (
						<>
							<div className="flex items-center gap-3 rounded-2xl bg-slate-50 px-3 py-2.5">
								<div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200">
									<motion.div
										className="h-full rounded-full bg-gradient-to-r from-[#09A4B5] to-emerald-500"
										initial={{ width: 0 }}
										animate={{ width: `${progreso}%` }}
										transition={{ duration: 0.5, ease: "easeOut" }}
									/>
								</div>
								<span className="text-sm font-semibold tabular-nums text-slate-700">
									{nHechas}/{tareas.length}
								</span>
							</div>
							{progreso === 100 && (
								<motion.p
									initial={{ opacity: 0, scale: 0.95 }}
									animate={{ opacity: 1, scale: 1 }}
									className="rounded-2xl bg-emerald-50 px-3 py-2 text-center text-sm font-semibold text-emerald-800"
								>
									¡Terminaste todo lo de hoy! 🎉
								</motion.p>
							)}
							<ul className="flex flex-col gap-1">
								{tareas.map((t) => {
									const done = !!hechas[t.id];
									const urgente = t.priority === "high" || t.priority === "urgent";
									return (
										<li key={t.id} className="flex items-center gap-3 rounded-2xl px-2 py-2 transition hover:bg-slate-50">
											<button
												type="button"
												aria-pressed={done}
												aria-label={done ? `Desmarcar: ${t.title}` : `Marcar como hecha: ${t.title}`}
												onClick={() => setHechas((h) => ({ ...h, [t.id]: !h[t.id] }))}
												className={cn(
													"flex size-6 shrink-0 items-center justify-center rounded-lg border-2 transition",
													done ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 hover:border-[#07808E]",
												)}
											>
												{done && <Check className="size-4" strokeWidth={3} />}
											</button>
											<Link
												href={to(t.project ? `/admin/workspace/projects/${t.project.id}?task=${t.id}` : "/admin/workspace")}
												className="flex min-w-0 flex-1 flex-col"
											>
												<span className={cn("truncate text-sm font-medium transition", done && "text-slate-400 line-through")}>
													{t.title}
												</span>
												{t.project && <span className="truncate text-xs text-slate-500">{t.project.name}</span>}
											</Link>
											{urgente && !done && (
												<span className="shrink-0 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">Urgente</span>
											)}
										</li>
									);
								})}
							</ul>
						</>
					)}
				</Panel>

				{/* ── Vencimientos ──────────────────────────────────── */}
				<Panel index={7} title="Vencimientos" icon={Clock} iconTone="bg-rose-100 text-rose-700">
					{cargando ? (
						<Skeleton className="h-32 w-full rounded-2xl" />
					) : (data?.urgentDeadlines.length ?? 0) === 0 ? (
						<Empty text="Sin vencimientos urgentes." />
					) : (
						<ul className="flex flex-col gap-2">
							{data?.urgentDeadlines.slice(0, 6).map((d) => {
								const n = diasHasta(d.dueDate);
								const urgente = n <= 1;
								const label = n <= 0 ? "Hoy" : n === 1 ? "Mañana" : `${n} días`;
								return (
									<li key={d.id}>
										<Link
											href={to(`/admin/legal-cases/${d.case.id}`)}
											className={cn(
												"flex items-center gap-3 rounded-2xl border px-3 py-2.5 transition hover:-translate-y-0.5 hover:shadow-sm",
												urgente ? "border-rose-200 bg-rose-50/60" : "border-slate-200 bg-white",
											)}
										>
											<span
												className={cn(
													"flex size-11 shrink-0 flex-col items-center justify-center rounded-xl text-center leading-none",
													urgente ? "bg-rose-600 text-white" : "bg-amber-100 text-amber-900",
												)}
											>
												<span className="text-[15px] font-bold">{new Date(d.dueDate).getDate()}</span>
												<span className="text-[10px] font-semibold uppercase">
													{new Date(d.dueDate).toLocaleDateString("es-AR", { month: "short" }).replace(".", "")}
												</span>
											</span>
											<span className="flex min-w-0 flex-1 flex-col">
												<span className="truncate text-sm font-semibold">{d.title}</span>
												<span className="truncate text-xs text-slate-500">{d.case.title}</span>
											</span>
											<span
												className={cn(
													"shrink-0 rounded-full px-2.5 py-1 text-xs font-bold",
													urgente ? "bg-rose-600 text-white" : "bg-amber-100 text-amber-900",
												)}
											>
												{label}
											</span>
										</Link>
									</li>
								);
							})}
						</ul>
					)}
				</Panel>
			</div>

			{/* ── Negociaciones y cierres (datos de ejemplo: en /nuevo falta conectarlo al backend) ── */}
			{demo && <NegociacionesCierres index={8} />}

			{/* ── Casos recientes ─────────────────────────────────────── */}
			<Panel
				index={8}
				title="Casos recientes"
				icon={FolderOpen}
				iconTone="bg-blue-100 text-blue-700"
				action={
					<div className="flex items-center gap-1 rounded-full bg-slate-100 p-1">
						{(["mine", "all"] as const).map((f) => (
							<button
								key={f}
								type="button"
								onClick={() => setFilter(f)}
								className={cn(
									"h-8 rounded-full px-4 text-[13px] font-semibold transition",
									filter === f ? "bg-white text-[#065F69] shadow-sm" : "text-slate-600 hover:text-slate-900",
								)}
							>
								{f === "mine" ? "Míos" : "Todos"}
							</button>
						))}
					</div>
				}
			>
				{cargando ? (
					<div className="flex flex-col gap-2">
						{[1, 2, 3].map((k) => (
							<Skeleton key={k} className="h-10 w-full rounded-xl" />
						))}
					</div>
				) : (
					<TablaDatos id="inicio-casos-recientes" columnas={columnasRecientes(to)} filas={data?.recentCases ?? []} clave={(c) => c.id} paginar={false} vacio="No hay casos para mostrar." />
				)}
			</Panel>
		</div>
	);
}
