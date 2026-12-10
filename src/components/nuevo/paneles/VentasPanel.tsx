"use client";

/**
 * Panel de Ventas del rediseño (demo, datos inventados). Pensado para la
 * vendedora o el director comercial: velocidad de contacto, meta del mes,
 * embudo, canales, ranking del equipo y llamadas del día.
 */
import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import {
	ArrowRight,
	CalendarClock,
	Check,
	CheckCircle2,
	Crown,
	Facebook,
	Filter,
	Flame,
	Globe,
	Handshake,
	Instagram,
	Phone,
	PhoneCall,
	PieChart,
	Sparkles,
	Target,
	Timer,
	TrendingUp,
	Trophy,
	UserPlus,
	Users,
	Zap,
} from "lucide-react";
import Link from "next/link";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { HeroDecor, Avatar, Card, CardTitle, Chip, CountUp, EmptyState, StatCard, type Tone, useTo, WhatsAppIcon } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";

// ── Helpers ────────────────────────────────────────────────────────

function saludo() {
	const h = new Date().getHours();
	return h < 13 ? "Buen día" : h < 20 ? "Buenas tardes" : "Buenas noches";
}
const plural = (n: number, uno: string, muchos: string) => `${n} ${n === 1 ? uno : muchos}`;
const pesos = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
const espera = (min: number) => {
	if (min < 1) return "recién";
	if (min < 60) return `hace ${Math.floor(min)} min`;
	const h = Math.floor(min / 60);
	const m = Math.floor(min % 60);
	return `hace ${h} h${m ? ` ${m} min` : ""}`;
};

const aparecer: Variants = {
	hidden: { opacity: 0, y: 14 },
	show: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.06, duration: 0.4, ease: [0.22, 1, 0.36, 1] as const } }),
};

const linkAccion = "inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-[#07707C] hover:text-[#055A63]";

// ── Datos demo ─────────────────────────────────────────────────────

type Origen = "web" | "whatsapp" | "instagram" | "facebook" | "referido";
type TipoCaso = "transito" | "laboral" | "despido";

const ORIGENES: Record<Origen, { label: string; icon: React.ComponentType<{ className?: string }>; tone: Tone; color: string }> = {
	web: { label: "Web", icon: Globe, tone: "blue", color: "#2563EB" },
	whatsapp: { label: "WhatsApp", icon: WhatsAppIcon, tone: "emerald", color: "#059669" },
	instagram: { label: "Instagram", icon: Instagram, tone: "rose", color: "#E11D48" },
	facebook: { label: "Facebook", icon: Facebook, tone: "violet", color: "#7C3AED" },
	referido: { label: "Referido", icon: Handshake, tone: "amber", color: "#D97706" },
};

const TIPOS: Record<TipoCaso, { label: string; tone: Tone }> = {
	transito: { label: "Accidente de tránsito", tone: "teal" },
	laboral: { label: "Accidente laboral / ART", tone: "amber" },
	despido: { label: "Despido", tone: "slate" },
};

interface Lead {
	id: number;
	nombre: string;
	localidad: string;
	origen: Origen;
	tipo: TipoCaso;
	/** Minutos de espera al abrir el panel. */
	minutos: number;
	telefono: string;
}

const LEADS: Lead[] = [
	{ id: 1, nombre: "Rocío Ferreyra", localidad: "Rafaela", origen: "instagram", tipo: "transito", minutos: 42, telefono: "5493492000101" },
	{ id: 2, nombre: "Hernán Quiroga", localidad: "Sunchales", origen: "web", tipo: "laboral", minutos: 23, telefono: "5493492000102" },
	{ id: 3, nombre: "Micaela Torres", localidad: "Esperanza", origen: "whatsapp", tipo: "despido", minutos: 16, telefono: "5493492000103" },
	{ id: 4, nombre: "Gustavo Benítez", localidad: "Rafaela", origen: "facebook", tipo: "transito", minutos: 9, telefono: "5493492000104" },
	{ id: 5, nombre: "Lorena Paz", localidad: "Santa Fe", origen: "referido", tipo: "laboral", minutos: 4, telefono: "5493492000105" },
	{ id: 6, nombre: "Ezequiel Romero", localidad: "Frontera", origen: "web", tipo: "transito", minutos: 1, telefono: "5493492000106" },
];

const CANALES: { origen: Origen; leads: number }[] = [
	{ origen: "web", leads: 58 },
	{ origen: "whatsapp", leads: 44 },
	{ origen: "instagram", leads: 36 },
	{ origen: "facebook", leads: 21 },
	{ origen: "referido", leads: 13 },
];

const META = 20;
const CIERRES_MES = 14;
const SEMANAS = [
	{ label: "Sem 1", cierres: 3 },
	{ label: "Sem 2", cierres: 5 },
	{ label: "Sem 3", cierres: 4 },
	{ label: "Sem 4", cierres: 2 },
];
const HONORARIOS_ESTIMADOS = 18_400_000;

type EstadoLlamada = "hecha" | "ahora" | "pendiente";
const LLAMADAS: { hora: string; nombre: string; motivo: string; estado: EstadoLlamada }[] = [
	{ hora: "09:30", nombre: "Carolina Ibáñez", motivo: "Factibilidad · choque en ruta 34", estado: "hecha" },
	{ hora: "11:00", nombre: "Diego Maldonado", motivo: "Enviar poder para firmar", estado: "hecha" },
	{ hora: "15:30", nombre: "Natalia Suárez", motivo: "Segunda llamada · despido sin causa", estado: "ahora" },
	{ hora: "17:00", nombre: "Ramiro Gaitán", motivo: "Pedir alta médica de la ART", estado: "pendiente" },
	{ hora: "18:15", nombre: "Agustina Leiva", motivo: "Coordinar firma del contrato", estado: "pendiente" },
];

const SIN_RESPONDER_WA = 3;

function motivacion(pct: number) {
	if (pct >= 100) return "¡Meta cumplida! Todo lo que venga ahora es extra.";
	if (pct >= 75) return "Estás en la recta final: dos o tres cierres más y llegás.";
	if (pct >= 50) return "Pasaste la mitad. Mantené el ritmo de contacto rápido.";
	if (pct >= 25) return "Buen arranque. Cada llamada a tiempo suma.";
	return "Arrancamos: los primeros cierres son los que más cuestan.";
}

// ── Piezas ─────────────────────────────────────────────────────────

function HeroChip({ children, delay, className }: { children: React.ReactNode; delay: number; className?: string }) {
	return (
		<motion.span
			initial={{ opacity: 0, scale: 0.6, y: 8 }}
			animate={{ opacity: 1, scale: 1, y: 0 }}
			transition={{ type: "spring", stiffness: 400, damping: 18, delay }}
			className={cn("inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-sm font-medium backdrop-blur", className)}
		>
			{children}
		</motion.span>
	);
}

/** Anillo de progreso animado. */
function Anillo({ value, max }: { value: number; max: number }) {
	const reduce = useReducedMotion();
	const r = 52;
	const c = 2 * Math.PI * r;
	const pct = Math.min(1, value / max);
	return (
		<div className="relative size-36 shrink-0">
			<svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
				<defs>
					<linearGradient id="ventas-anillo" x1="0" y1="0" x2="1" y2="1">
						<stop offset="0%" stopColor="#09A4B5" />
						<stop offset="100%" stopColor="#2563EB" />
					</linearGradient>
				</defs>
				<circle cx="60" cy="60" r={r} fill="none" stroke="#E2E8F0" strokeWidth="12" />
				<motion.circle
					cx="60"
					cy="60"
					r={r}
					fill="none"
					stroke="url(#ventas-anillo)"
					strokeWidth="12"
					strokeLinecap="round"
					strokeDasharray={c}
					initial={{ strokeDashoffset: c }}
					animate={{ strokeDashoffset: c * (1 - pct) }}
					transition={{ duration: reduce ? 0 : 1.4, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
				/>
			</svg>
			<div className="absolute inset-0 flex flex-col items-center justify-center text-center">
				<span className="text-3xl font-bold tabular-nums tracking-tight text-slate-900">
					<CountUp value={Math.round(pct * 100)} format={(n) => `${n}%`} />
				</span>
				<span className="text-xs font-medium text-slate-600">
					{value} de {max}
				</span>
			</div>
		</div>
	);
}

/** Dona por canal con segmentos que se dibujan uno tras otro. */
function Dona({ data, total }: { data: { color: string; value: number; label: string }[]; total: number }) {
	const reduce = useReducedMotion();
	const r = 46;
	const c = 2 * Math.PI * r;
	const gap = 2;
	let acum = 0;
	return (
		<div className="relative size-40 shrink-0">
			<svg viewBox="0 0 120 120" className="size-full -rotate-90" role="img" aria-label={data.map((d) => `${d.label}: ${d.value}`).join(", ")}>
				<circle cx="60" cy="60" r={r} fill="none" stroke="#F1F5F9" strokeWidth="16" />
				{data.map((d, i) => {
					const len = (d.value / total) * c;
					const offset = acum;
					acum += len;
					const visible = Math.max(0, len - gap);
					return (
						<motion.circle
							key={d.label}
							cx="60"
							cy="60"
							r={r}
							fill="none"
							stroke={d.color}
							strokeWidth="16"
							strokeDashoffset={-offset}
							initial={{ strokeDasharray: `0 ${c}` }}
							animate={{ strokeDasharray: `${visible} ${c - visible}` }}
							transition={{ duration: reduce ? 0 : 0.7, delay: reduce ? 0 : 0.4 + i * 0.15, ease: [0.22, 1, 0.36, 1] }}
						/>
					);
				})}
			</svg>
			<div className="absolute inset-0 flex flex-col items-center justify-center">
				<span className="text-2xl font-bold tabular-nums text-slate-900">
					<CountUp value={total} />
				</span>
				<span className="text-xs font-medium text-slate-600">leads del mes</span>
			</div>
		</div>
	);
}

// ── Vista ──────────────────────────────────────────────────────────

export default function VentasPanel({ firstName }: { firstName: string }) {
	const to = useTo();
	const reduce = useReducedMotion();
	const hoy = new Date().toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });
	const yo = firstName || "Vos";

	// Leads esperando: los minutos avanzan solos cada 30 s.
	const [leads, setLeads] = useState(LEADS);
	const [transcurrido, setTranscurrido] = useState(0);
	const [contactadosHoy, setContactadosHoy] = useState(11);
	useEffect(() => {
		const id = setInterval(() => setTranscurrido((t) => t + 0.5), 30_000);
		return () => clearInterval(id);
	}, []);
	const ordenados = useMemo(() => [...leads].sort((a, b) => b.minutos - a.minutos), [leads]);
	const atrasados = ordenados.filter((l) => l.minutos + transcurrido > 15).length;

	const marcarContactado = (id: number) => {
		setLeads((ls) => ls.filter((l) => l.id !== id));
		setContactadosHoy((n) => n + 1);
	};

	const leadsHoy = 17;
	const llamadasPendientes = LLAMADAS.filter((l) => l.estado !== "hecha").length;

	// Meta del mes
	const ahora = new Date();
	const finDeMes = new Date(ahora.getFullYear(), ahora.getMonth() + 1, 0);
	const diasRestantes = Math.max(0, finDeMes.getDate() - ahora.getDate());
	const pctMeta = Math.round((CIERRES_MES / META) * 100);
	const maxSemana = Math.max(...SEMANAS.map((s) => s.cierres), 1);

	// Embudo de hoy (los contactados suben al marcar)
	const embudo = [
		{ label: "Nuevos", value: leadsHoy, color: "from-blue-500 to-blue-600" },
		{ label: "Contactados", value: contactadosHoy, color: "from-[#09A4B5] to-[#07808E]" },
		{ label: "Factibles", value: 6, color: "from-violet-500 to-violet-600" },
		{ label: "Cerrados", value: 3, color: "from-emerald-500 to-emerald-600" },
	];

	// Canales
	const totalCanales = CANALES.reduce((s, c) => s + c.leads, 0);
	const dona = CANALES.map((c) => ({ label: ORIGENES[c.origen].label, value: c.leads, color: ORIGENES[c.origen].color }));

	// Ranking
	const ranking = [
		{ nombre: "Valentina Ríos", cierres: 17 },
		{ nombre: yo, cierres: CIERRES_MES, yo: true },
		{ nombre: "Tomás Acosta", cierres: 12 },
		{ nombre: "Julieta Méndez", cierres: 9 },
		{ nombre: "Bruno Sosa", cierres: 7 },
	].sort((a, b) => b.cierres - a.cierres);
	const maxRanking = ranking[0]?.cierres || 1;

	const acciones = [
		{ label: "Nuevo potencial", icon: UserPlus, href: "/admin/customers" },
		{ label: "Abrir WhatsApp", icon: WhatsAppIcon, href: "/admin/whatsapp" },
		{ label: "Ver embudo", icon: Filter, href: "/admin/crm" },
	];

	const estadoLlamada: Record<EstadoLlamada, { dot: string; card: string; tag: string; tagTone: string }> = {
		hecha: { dot: "bg-emerald-500 ring-emerald-100", card: "border-slate-200 bg-slate-50/70", tag: "Hecha", tagTone: "bg-emerald-100 text-emerald-800" },
		ahora: { dot: "bg-blue-600 ring-blue-200", card: "border-blue-200 bg-blue-50/70", tag: "Ahora", tagTone: "bg-blue-600 text-white" },
		pendiente: { dot: "bg-amber-500 ring-amber-100", card: "border-amber-200 bg-amber-50/60", tag: "Pendiente", tagTone: "bg-amber-100 text-amber-900" },
	};

	return (
		<div className="flex flex-col gap-6">
			{/* ── Encabezado ─────────────────────────────────────────── */}
			<motion.section
				variants={aparecer}
				initial="hidden"
				animate="show"
				className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B6E7A] via-[#0B6E7A] to-[#1E40AF] p-6 text-white shadow-lg shadow-[#07808E]/20 md:p-8"
			>
				<HeroDecor icon={TrendingUp} />
				<motion.span aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-1/3 size-64 rounded-full bg-blue-400/30 blur-3xl" animate={reduce ? undefined : { x: [0, 60, -20, 0], scale: [1, 1.15, 0.95, 1] }} transition={{ duration: 14, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }} />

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
						<p className="mt-1 text-[15px] text-white/85">Ventas · cada minuto cuenta para cerrar.</p>
						<div className="mt-4 flex flex-wrap gap-2">
							<HeroChip delay={0.33} className={leads.length ? "bg-white font-semibold text-rose-700" : undefined}>
								<Timer className="size-4" />
								{leads.length ? `${plural(leads.length, "potencial", "potenciales")} esperando` : "Nadie esperando"}
							</HeroChip>
							<HeroChip delay={0.41}>
								<CalendarClock className="size-4" />
								{plural(llamadasPendientes, "llamada agendada", "llamadas agendadas")} hoy
							</HeroChip>
							<HeroChip delay={0.49}>
								<WhatsAppIcon className="size-4" />
								{SIN_RESPONDER_WA} sin responder en WhatsApp
							</HeroChip>
						</div>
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
					</div>
				</div>
			</motion.section>

			{/* ── Indicadores ────────────────────────────────────────── */}
			<div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
				<StatCard index={1} label="Leads hoy" value={leadsHoy} icon={Zap} tone="blue" href="/admin/crm" hint="+4 que ayer" />
				<StatCard index={2} label="Contactados en < 15 min" value={78} format={(n) => `${n}%`} icon={Timer} tone="teal" hint="Meta: 85%" />
				<StatCard index={3} label="Factibles del mes" value={41} icon={CheckCircle2} tone="violet" href="/admin/crm" />
				<StatCard index={4} label="Cierres del mes" value={CIERRES_MES} icon={Handshake} tone="emerald" href="/admin/legal-cases" hint={`${pesos.format(HONORARIOS_ESTIMADOS)} estimados`} />
			</div>

			<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
				{/* ── Para contactar ya ───────────────────────────────── */}
				<Card index={5} className="lg:col-span-2">
					<CardTitle
						icon={Flame}
						tone="rose"
						action={
							<span className="flex items-center gap-2">
								<AnimatePresence mode="popLayout">
									<motion.span
										key={contactadosHoy}
										initial={{ scale: 0.5, opacity: 0 }}
										animate={{ scale: 1, opacity: 1 }}
										exit={{ scale: 0.5, opacity: 0 }}
										transition={{ type: "spring", stiffness: 500, damping: 20 }}
									>
										<Chip tone="emerald">
											<Check className="size-3.5" /> {contactadosHoy} contactados hoy
										</Chip>
									</motion.span>
								</AnimatePresence>
							</span>
						}
					>
						Para contactar ya
					</CardTitle>
					{atrasados > 0 && (
						<p className="-mt-2 mb-3 text-sm text-rose-700">
							{plural(atrasados, "potencial lleva", "potenciales llevan")} más de 15 minutos esperando.
						</p>
					)}
					{ordenados.length === 0 ? (
						<EmptyState text="¡Bandeja limpia! Contactaste a todos los potenciales nuevos." />
					) : (
						<ul className="flex flex-col gap-2">
							<AnimatePresence initial={false}>
								{ordenados.map((l, i) => {
									const min = l.minutos + transcurrido;
									const tarde = min > 15;
									const o = ORIGENES[l.origen];
									const t = TIPOS[l.tipo];
									return (
										<motion.li
											key={l.id}
											layout
											initial={{ opacity: 0, y: 12 }}
											animate={{ opacity: 1, y: 0, transition: { delay: 0.35 + i * 0.05 } }}
											exit={{ opacity: 0, x: 80, height: 0, marginTop: 0, transition: { duration: 0.3 } }}
											className={cn(
												"flex flex-wrap items-center gap-3 overflow-hidden rounded-2xl border px-3 py-2.5 transition hover:shadow-sm sm:flex-nowrap",
												tarde ? "border-rose-200 bg-rose-50/50" : "border-slate-200 bg-white",
											)}
										>
											<span className="relative">
												<Avatar name={l.nombre} />
												{tarde && (
													<span className="absolute -right-1 -top-1 flex size-3.5" aria-hidden="true">
														<span className="absolute inline-flex size-full animate-ping rounded-full bg-rose-400 opacity-75" />
														<span className="relative inline-flex size-3.5 rounded-full bg-rose-600 ring-2 ring-white" />
													</span>
												)}
											</span>
											<div className="flex min-w-0 flex-1 flex-col gap-1">
												<span className="flex flex-wrap items-baseline gap-x-2">
													<span className="truncate text-sm font-semibold text-slate-900">{l.nombre}</span>
													<span className={cn("text-xs font-semibold tabular-nums", tarde ? "text-rose-700" : "text-slate-600")}>
														{espera(min)}
														{tarde && <span className="sr-only"> (demorado)</span>}
													</span>
												</span>
												<span className="flex flex-wrap items-center gap-1.5">
													<Chip tone={o.tone}>
														<o.icon className="size-3.5" />
														{o.label}
													</Chip>
													<Chip tone={t.tone}>{t.label}</Chip>
													<span className="text-xs text-slate-500">{l.localidad}</span>
												</span>
											</div>
											<div className="ml-auto flex shrink-0 items-center gap-1.5">
												<a
													href={`https://wa.me/${l.telefono}`}
													target="_blank"
													rel="noreferrer"
													aria-label={`Escribir por WhatsApp a ${l.nombre}`}
													className="inline-flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition hover:-translate-y-0.5 hover:bg-emerald-100"
												>
													<WhatsAppIcon className="size-[18px]" />
												</a>
												<a
													href={`tel:+${l.telefono}`}
													aria-label={`Llamar a ${l.nombre}`}
													className="inline-flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 transition hover:-translate-y-0.5 hover:bg-blue-100"
												>
													<Phone className="size-[18px]" />
												</a>
												<motion.button
													type="button"
													whileTap={{ scale: 0.92 }}
													onClick={() => marcarContactado(l.id)}
													aria-label={`Marcar contactado: ${l.nombre}`}
													className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-gradient-to-br from-[#09A4B5] to-[#07707C] px-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
												>
													<Check className="size-4" />
													<span className="hidden sm:inline">Marcar contactado</span>
													<span className="sm:hidden">Listo</span>
												</motion.button>
											</div>
										</motion.li>
									);
								})}
							</AnimatePresence>
						</ul>
					)}
				</Card>

				{/* ── Meta del mes ────────────────────────────────────── */}
				<Card index={6} hover>
					<CardTitle icon={Target} tone="blue">
						Mi meta del mes
					</CardTitle>
					<div className="flex items-center gap-4">
						<Anillo value={CIERRES_MES} max={META} />
						<div className="flex min-w-0 flex-col gap-2">
							<span className="text-sm text-slate-600">
								Faltan <strong className="text-slate-900">{Math.max(0, META - CIERRES_MES)} cierres</strong>
							</span>
							<span className="w-fit rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800">
								{diasRestantes === 0 ? "Último día del mes" : `${plural(diasRestantes, "día", "días")} restantes`}
							</span>
						</div>
					</div>
					<motion.p
						initial={{ opacity: 0, y: 6 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 1.2 }}
						className="mt-4 rounded-2xl bg-gradient-to-r from-[#E6F5F7] to-blue-50 px-3 py-2.5 text-sm font-medium text-[#065F69]"
					>
						{motivacion(pctMeta)}
					</motion.p>
					<div className="mt-4">
						<p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Cierres por semana</p>
						<div className="flex h-24 items-end gap-3" role="list" aria-label="Cierres por semana">
							{SEMANAS.map((s, i) => (
								<div key={s.label} role="listitem" className="flex h-full flex-1 flex-col items-center justify-end gap-1">
									<span className="text-xs font-bold tabular-nums text-slate-700">{s.cierres}</span>
									<motion.div
										className="w-full max-w-10 rounded-t-lg bg-gradient-to-t from-[#07808E] to-blue-500"
										initial={{ height: 0 }}
										animate={{ height: `${(s.cierres / maxSemana) * 100}%` }}
										transition={{ duration: reduce ? 0 : 0.6, delay: reduce ? 0 : 0.6 + i * 0.1, ease: [0.22, 1, 0.36, 1] }}
									/>
									<span className="text-[11px] font-medium text-slate-600">{s.label}</span>
								</div>
							))}
						</div>
					</div>
				</Card>

				{/* ── Embudo de hoy ───────────────────────────────────── */}
				<Card index={7} hover>
					<CardTitle
						icon={Filter}
						tone="teal"
						action={
							<Link href={to("/admin/crm")} className={linkAccion}>
								Embudo <ArrowRight className="size-3.5" />
							</Link>
						}
					>
						Embudo de hoy
					</CardTitle>
					<ol className="flex flex-col items-center gap-1.5">
						{embudo.map((e, i) => {
							const ancho = Math.max(30, (e.value / embudo[0].value) * 100);
							const conv = i > 0 && embudo[i - 1].value ? Math.round((e.value / embudo[i - 1].value) * 100) : null;
							return (
								<li key={e.label} className="flex w-full flex-col items-center gap-1.5">
									{conv !== null && <span className="text-[11px] font-semibold text-slate-500">↓ {conv}%</span>}
									<motion.div
										className={cn("flex h-11 items-center justify-between rounded-xl bg-gradient-to-r px-3 text-white shadow-sm", e.color)}
										initial={{ width: "0%", opacity: 0 }}
										animate={{ width: `${ancho}%`, opacity: 1 }}
										transition={{ duration: reduce ? 0 : 0.6, delay: reduce ? 0 : 0.4 + i * 0.12, ease: [0.22, 1, 0.36, 1] }}
									>
										<span className="truncate text-sm font-semibold">{e.label}</span>
										<span className="text-lg font-bold tabular-nums">{e.value}</span>
									</motion.div>
								</li>
							);
						})}
					</ol>
				</Card>

				{/* ── Leads por canal ─────────────────────────────────── */}
				<Card index={8} hover>
					<CardTitle icon={PieChart} tone="violet">
						Leads por canal
					</CardTitle>
					<div className="flex flex-col items-center gap-4 sm:flex-row lg:flex-col xl:flex-row">
						<Dona data={dona} total={totalCanales} />
						<ul className="flex w-full flex-col gap-1.5">
							{CANALES.map((c, i) => {
								const o = ORIGENES[c.origen];
								return (
									<motion.li
										key={c.origen}
										initial={{ opacity: 0, x: 10 }}
										animate={{ opacity: 1, x: 0 }}
										transition={{ delay: 0.5 + i * 0.08 }}
										className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm transition hover:bg-slate-50"
									>
										<span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: o.color }} aria-hidden="true" />
										<o.icon className="size-4 shrink-0 text-slate-500" />
										<span className="flex-1 font-medium text-slate-700">{o.label}</span>
										<span className="font-semibold tabular-nums text-slate-900">{c.leads}</span>
										<span className="w-10 text-right text-xs tabular-nums text-slate-500">{Math.round((c.leads / totalCanales) * 100)}%</span>
									</motion.li>
								);
							})}
						</ul>
					</div>
				</Card>

				{/* ── Ranking del equipo ──────────────────────────────── */}
				<Card index={9} hover>
					<CardTitle
						icon={Trophy}
						tone="amber"
						action={
							<Link href={to("/admin/teams")} className={linkAccion}>
								Equipo <ArrowRight className="size-3.5" />
							</Link>
						}
					>
						Ranking del equipo
					</CardTitle>
					<ol className="flex flex-col gap-2">
						{ranking.map((r, i) => (
							<li
								key={r.nombre}
								className={cn(
									"flex items-center gap-3 rounded-2xl px-2 py-2 transition",
									r.yo ? "bg-[#E6F5F7] ring-1 ring-inset ring-[#BFE4E9]" : "hover:bg-slate-50",
								)}
							>
								<span className={cn("w-5 text-center text-sm font-bold tabular-nums", i === 0 ? "text-amber-700" : "text-slate-500")}>{i + 1}</span>
								<span className="relative">
									<Avatar name={r.nombre} size="sm" />
									{i === 0 && (
										<motion.span
											className="absolute -left-1.5 -top-3 text-amber-500"
											initial={{ y: -10, rotate: -30, opacity: 0 }}
											animate={{ y: 0, rotate: -15, opacity: 1 }}
											transition={{ type: "spring", stiffness: 300, damping: 12, delay: 1 }}
										>
											<Crown className="size-4 fill-amber-400" aria-label="Primer puesto" />
										</motion.span>
									)}
								</span>
								<div className="flex min-w-0 flex-1 flex-col gap-1">
									<span className="flex items-center justify-between gap-2">
										<span className={cn("truncate text-sm font-semibold", r.yo ? "text-[#065F69]" : "text-slate-800")}>
											{r.nombre}
											{r.yo && <span className="ml-1.5 rounded-full bg-[#07808E] px-1.5 py-0.5 text-[10px] font-bold text-white">Vos</span>}
										</span>
										<span className="text-sm font-bold tabular-nums text-slate-900">{r.cierres}</span>
									</span>
									<div className="h-2 overflow-hidden rounded-full bg-slate-200">
										<motion.div
											className={cn("h-full rounded-full", i === 0 ? "bg-gradient-to-r from-amber-400 to-amber-500" : r.yo ? "bg-gradient-to-r from-[#09A4B5] to-blue-500" : "bg-slate-400")}
											initial={{ width: 0 }}
											animate={{ width: `${(r.cierres / maxRanking) * 100}%` }}
											transition={{ duration: reduce ? 0 : 0.8, delay: reduce ? 0 : 0.5 + i * 0.1, ease: [0.22, 1, 0.36, 1] }}
										/>
									</div>
								</div>
							</li>
						))}
					</ol>
				</Card>

				{/* ── Llamadas de hoy ─────────────────────────────────── */}
				<Card index={10} className="lg:col-span-3">
					<CardTitle
						icon={PhoneCall}
						tone="blue"
						action={
							<Link href={to("/admin/calendar")} className={linkAccion}>
								Agenda <ArrowRight className="size-3.5" />
							</Link>
						}
					>
						Llamadas de hoy
					</CardTitle>
					<ol className="relative flex flex-col gap-3 before:absolute before:bottom-3 before:left-[62px] before:top-3 before:w-px before:bg-slate-200">
						{LLAMADAS.map((ll, i) => {
							const k = estadoLlamada[ll.estado];
							return (
								<motion.li
									key={`${ll.hora}-${ll.nombre}`}
									className="relative flex gap-3"
									initial={{ opacity: 0, x: -10 }}
									animate={{ opacity: 1, x: 0 }}
									transition={{ delay: 0.5 + i * 0.07 }}
								>
									<span className="w-12 shrink-0 pt-3 text-right text-sm font-bold tabular-nums text-slate-700">{ll.hora}</span>
									<span className="relative z-10 mt-[15px] flex size-3 shrink-0">
										{ll.estado === "ahora" && !reduce && <span className="absolute inline-flex size-full animate-ping rounded-full bg-blue-400 opacity-75" />}
										<span className={cn("relative size-3 rounded-full ring-4", k.dot)} />
									</span>
									<div className={cn("flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border px-3 py-2.5 transition hover:shadow-sm", k.card)}>
										<div className="flex min-w-0 flex-1 flex-col gap-0.5">
											<span className={cn("truncate text-sm font-semibold", ll.estado === "hecha" ? "text-slate-500 line-through" : "text-slate-900")}>{ll.nombre}</span>
											<span className="truncate text-xs text-slate-600">{ll.motivo}</span>
										</div>
										<span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold", k.tagTone)}>{k.tag}</span>
									</div>
								</motion.li>
							);
						})}
					</ol>
					<p className="mt-4 flex items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2.5 text-sm text-slate-600">
						<Users className="size-4 text-slate-500" />
						{LLAMADAS.filter((l) => l.estado === "hecha").length} hechas · {llamadasPendientes} por hacer
					</p>
				</Card>
			</div>
		</div>
	);
}
