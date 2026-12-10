"use client";

/**
 * Panel "mi trabajo" que comparten Sistemas y Marketing: foco del día,
 * pedidos de otras áreas, proyectos, semana y equipo. El área solo cambia
 * textos, acento y datos de ejemplo; el diseño es el mismo.
 */
import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import {
	AlertTriangle,
	ArrowRight,
	CalendarDays,
	CalendarRange,
	Check,
	CheckCircle2,
	Clock,
	CodeXml,
	Eye,
	FolderKanban,
	Hand,
	Inbox,
	LayoutGrid,
	ListChecks,
	Megaphone,
	PartyPopper,
	Plus,
	Sparkles,
	Target,
	UsersRound,
	X,
} from "lucide-react";
import Link from "next/link";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { HeroDecor,
	Avatar,
	btn,
	Card,
	CardTitle,
	Chip,
	Drawer,
	EmptyState,
	Item,
	Progress,
	Stagger,
	StatCard,
	Tabs,
	TONES,
	type Tone,
	toneFor,
	useTo,
} from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";

type Area = "sistemas" | "marketing";

// ── Helpers ────────────────────────────────────────────────────────

const plural = (n: number, uno: string, muchos: string) => `${n} ${n === 1 ? uno : muchos}`;

function saludo() {
	const h = new Date().getHours();
	return h < 13 ? "Buen día" : h < 20 ? "Buenas tardes" : "Buenas noches";
}

const enDias = (n: number) => {
	const d = new Date();
	d.setDate(d.getDate() + n);
	return d;
};
const fechaCorta = (d: Date) => d.toLocaleDateString("es-AR", { day: "2-digit", month: "short" }).replace(".", "");

const aparecer: Variants = {
	hidden: { opacity: 0, y: 14 },
	show: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.06, duration: 0.4, ease: [0.22, 1, 0.36, 1] as const } }),
};

const linkAccion = "inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-[#07707C] hover:text-[#055A63]";

// ── Datos de ejemplo ───────────────────────────────────────────────

interface Tarea {
	id: string;
	titulo: string;
	etiqueta: string;
	urgente?: boolean;
}
type Prioridad = "Alta" | "Media" | "Baja";
interface Pedido {
	id: number;
	quien: string;
	area: string;
	que: string;
	detalle: string;
	cuando: string;
	prioridad: Prioridad;
	tomado: boolean;
}
interface Proyecto {
	nombre: string;
	etapa: string;
	tono: Tone;
	avance: number;
	vence: number;
	miembros: string[];
}
type TipoEvento = "reunion" | "tarea" | "entrega";
interface Evento {
	dia: number;
	hora: string;
	titulo: string;
	tipo: TipoEvento;
}
interface Miembro {
	nombre: string;
	rol: string;
	online: boolean;
	tarea: string;
}

interface DatosArea {
	nombre: string;
	icono: React.ComponentType<{ className?: string; strokeWidth?: number }>;
	acento: Tone;
	blob: string;
	bajada: string;
	tareas: Tarea[];
	stats: { abiertas: number; semana: number };
	pedidos: Pedido[];
	proyectos: Proyecto[];
	semana: Evento[];
	equipo: Miembro[];
}

const DATOS: Record<Area, DatosArea> = {
	sistemas: {
		nombre: "Sistemas",
		icono: CodeXml,
		acento: "violet",
		blob: "bg-violet-400/30",
		bajada: "Esto es lo que tenés en marcha en Sistemas.",
		stats: { abiertas: 17, semana: 6 },
		tareas: [
			{ id: "s1", titulo: "Revisar el login de la app de clientes", etiqueta: "App de clientes", urgente: true },
			{ id: "s2", titulo: "Deploy del parche de notificaciones", etiqueta: "Backoffice" },
			{ id: "s3", titulo: "Mapear campos del expediente SISFE", etiqueta: "Integración SISFE" },
			{ id: "s4", titulo: "Responder dudas del bot de turnos", etiqueta: "Bot de WhatsApp" },
		],
		pedidos: [
			{ id: 1, quien: "Martina Ocampo", area: "Legales", que: "No me carga el PDF de un escrito", detalle: "Al subir el escrito en el caso #4521 queda girando y no termina. Probé dos veces.", cuando: "Hace 12 min", prioridad: "Alta", tomado: false },
			{ id: 2, quien: "Lucas Ferrero", area: "Ventas", que: "Sumar un campo “origen del lead”", detalle: "Necesitamos saber si el lead vino por Instagram, Google o referido para el informe mensual.", cuando: "Hace 1 h", prioridad: "Media", tomado: false },
			{ id: 3, quien: "Sofía Barrios", area: "Administración", que: "Exportar caja de noviembre a Excel", detalle: "El contador pide el detalle de movimientos de noviembre en una planilla.", cuando: "Ayer", prioridad: "Baja", tomado: false },
			{ id: 4, quien: "Tomás Giménez", area: "Clientes", que: "El bot responde dos veces", detalle: "Algunos clientes reciben el mismo mensaje de bienvenida duplicado.", cuando: "Ayer", prioridad: "Alta", tomado: true },
		],
		proyectos: [
			{ nombre: "Integración SISFE", etapa: "Desarrollo", tono: "violet", avance: 64, vence: 9, miembros: ["Nicolás Peralta", "Valentina Ríos", "Iván Sosa"] },
			{ nombre: "App de clientes", etapa: "Pruebas", tono: "amber", avance: 82, vence: 4, miembros: ["Valentina Ríos", "Iván Sosa"] },
			{ nombre: "Bot de WhatsApp", etapa: "Diseño", tono: "blue", avance: 31, vence: 21, miembros: ["Nicolás Peralta", "Camila Duarte", "Iván Sosa", "Valentina Ríos"] },
		],
		semana: [
			{ dia: 0, hora: "09:30", titulo: "Daily de Sistemas", tipo: "reunion" },
			{ dia: 0, hora: "11:00", titulo: "Mapear campos SISFE", tipo: "tarea" },
			{ dia: 1, hora: "09:30", titulo: "Daily de Sistemas", tipo: "reunion" },
			{ dia: 1, hora: "15:00", titulo: "Demo app de clientes con Legales", tipo: "reunion" },
			{ dia: 1, hora: "18:00", titulo: "Entrega build de prueba", tipo: "entrega" },
			{ dia: 2, hora: "09:30", titulo: "Daily de Sistemas", tipo: "reunion" },
			{ dia: 2, hora: "10:00", titulo: "Deploy parche notificaciones", tipo: "tarea" },
			{ dia: 2, hora: "16:00", titulo: "Revisión de seguridad", tipo: "tarea" },
			{ dia: 3, hora: "09:30", titulo: "Daily de Sistemas", tipo: "reunion" },
			{ dia: 3, hora: "12:00", titulo: "Flujos del bot de turnos", tipo: "tarea" },
			{ dia: 4, hora: "09:30", titulo: "Daily de Sistemas", tipo: "reunion" },
			{ dia: 4, hora: "13:00", titulo: "Cierre de sprint", tipo: "entrega" },
		],
		equipo: [
			{ nombre: "Nicolás Peralta", rol: "Backend", online: true, tarea: "Conectando la API de SISFE" },
			{ nombre: "Valentina Ríos", rol: "Frontend", online: true, tarea: "Pantalla de turnos de la app" },
			{ nombre: "Iván Sosa", rol: "QA", online: false, tarea: "Probando el login en Android" },
			{ nombre: "Camila Duarte", rol: "Diseño UX", online: true, tarea: "Flujo de bienvenida del bot" },
		],
	},
	marketing: {
		nombre: "Marketing",
		icono: Megaphone,
		acento: "rose",
		blob: "bg-amber-300/30",
		bajada: "Esto es lo que tenés en marcha en Marketing.",
		stats: { abiertas: 21, semana: 8 },
		tareas: [
			{ id: "m1", titulo: "Aprobar las piezas del carrusel de tránsito", etiqueta: "Campaña accidentes", urgente: true },
			{ id: "m2", titulo: "Programar 3 historias de Instagram", etiqueta: "Contenido diciembre" },
			{ id: "m3", titulo: "Escribir el texto de la landing", etiqueta: "Landing despidos" },
			{ id: "m4", titulo: "Revisar el gasto de pauta de la semana", etiqueta: "Pauta" },
		],
		pedidos: [
			{ id: 1, quien: "Martina Ocampo", area: "Legales", que: "Posteo sobre la nueva ley de ART", detalle: "Queremos explicar el cambio en dos o tres placas simples para clientes.", cuando: "Hace 20 min", prioridad: "Media", tomado: false },
			{ id: 2, quien: "Lucas Ferrero", area: "Ventas", que: "Flyer para la charla del sábado", detalle: "Charla abierta en el club del barrio. Necesitamos flyer para WhatsApp y para imprimir.", cuando: "Hace 2 h", prioridad: "Alta", tomado: false },
			{ id: 3, quien: "Sofía Barrios", area: "Administración", que: "Firmas de mail con el logo nuevo", detalle: "Que todos tengan la misma firma antes de fin de mes.", cuando: "Ayer", prioridad: "Baja", tomado: false },
			{ id: 4, quien: "Tomás Giménez", area: "Clientes", que: "Video corto de “cómo seguir tu caso”", detalle: "Un video de 30 segundos para mandar a clientes nuevos.", cuando: "Lunes", prioridad: "Media", tomado: true },
		],
		proyectos: [
			{ nombre: "Campaña accidentes de tránsito", etapa: "En pauta", tono: "rose", avance: 72, vence: 12, miembros: ["Julieta Méndez", "Franco Aguirre", "Paula Ledesma"] },
			{ nombre: "Contenido Instagram diciembre", etapa: "Producción", tono: "violet", avance: 45, vence: 6, miembros: ["Paula Ledesma", "Bruno Castillo"] },
			{ nombre: "Landing despidos", etapa: "Redacción", tono: "amber", avance: 28, vence: 15, miembros: ["Franco Aguirre", "Julieta Méndez", "Bruno Castillo", "Paula Ledesma"] },
		],
		semana: [
			{ dia: 0, hora: "10:00", titulo: "Reunión de contenidos", tipo: "reunion" },
			{ dia: 0, hora: "12:00", titulo: "Publicar carrusel tránsito", tipo: "entrega" },
			{ dia: 1, hora: "11:00", titulo: "Sesión de fotos para la landing", tipo: "tarea" },
			{ dia: 1, hora: "16:00", titulo: "Revisión de pauta con Ventas", tipo: "reunion" },
			{ dia: 2, hora: "10:00", titulo: "Reunión de contenidos", tipo: "reunion" },
			{ dia: 2, hora: "15:00", titulo: "Editar video de clientes", tipo: "tarea" },
			{ dia: 2, hora: "18:00", titulo: "Entrega del flyer de la charla", tipo: "entrega" },
			{ dia: 3, hora: "09:00", titulo: "Programar historias", tipo: "tarea" },
			{ dia: 3, hora: "17:00", titulo: "Brief con Legales", tipo: "reunion" },
			{ dia: 4, hora: "11:00", titulo: "Informe semanal de métricas", tipo: "entrega" },
		],
		equipo: [
			{ nombre: "Julieta Méndez", rol: "Pauta", online: true, tarea: "Ajustando públicos de la campaña" },
			{ nombre: "Paula Ledesma", rol: "Contenido", online: true, tarea: "Guion del reel de diciembre" },
			{ nombre: "Franco Aguirre", rol: "Redacción", online: false, tarea: "Textos de la landing despidos" },
			{ nombre: "Bruno Castillo", rol: "Diseño", online: true, tarea: "Piezas del carrusel de tránsito" },
		],
	},
};

const PRIORIDAD_TONO: Record<Prioridad, Tone> = { Alta: "rose", Media: "amber", Baja: "slate" };

const TIPO_EVENTO: Record<TipoEvento, { label: string; dot: string; tag: string }> = {
	reunion: { label: "Reunión", dot: "bg-violet-500", tag: "bg-violet-100 text-violet-800" },
	tarea: { label: "Tarea", dot: "bg-amber-500", tag: "bg-amber-100 text-amber-900" },
	entrega: { label: "Entrega", dot: "bg-[#07808E]", tag: "bg-[#D3EEF1] text-[#065F69]" },
};

const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie"];

// ── Piezas chicas ──────────────────────────────────────────────────

function HeroChip({ icon: Icon, children, delay, fuerte }: { icon: React.ComponentType<{ className?: string }>; children: React.ReactNode; delay: number; fuerte?: boolean }) {
	return (
		<motion.span
			initial={{ opacity: 0, scale: 0.6, y: 8 }}
			animate={{ opacity: 1, scale: 1, y: 0 }}
			transition={{ type: "spring", stiffness: 400, damping: 18, delay }}
			className={cn(
				"inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm",
				fuerte ? "bg-white font-semibold text-[#0B6E7A]" : "bg-white/15 font-medium backdrop-blur",
			)}
		>
			<Icon className="size-4" />
			{children}
		</motion.span>
	);
}

/** Papelitos que salen disparados al completar todas las tareas. */
function Festejo() {
	const reduce = useReducedMotion();
	if (reduce) return null;
	const colores = ["bg-[#09A4B5]", "bg-amber-400", "bg-rose-400", "bg-violet-500", "bg-emerald-500"];
	return (
		<span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible">
			{Array.from({ length: 14 }, (_, i) => {
				const ang = (i / 14) * Math.PI * 2;
				return (
					<motion.span
						key={i}
						className={cn("absolute left-1/2 top-1/2 size-2 rounded-sm", colores[i % colores.length])}
						initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 1 }}
						animate={{ x: Math.cos(ang) * (70 + (i % 3) * 20), y: Math.sin(ang) * (34 + (i % 4) * 8), opacity: 0, rotate: 180 + i * 20, scale: 0.6 }}
						transition={{ duration: 1.1, ease: "easeOut", delay: (i % 4) * 0.03 }}
					/>
				);
			})}
		</span>
	);
}

function AvatarStack({ nombres }: { nombres: string[] }) {
	const visibles = nombres.slice(0, 3);
	const resto = nombres.length - visibles.length;
	return (
		<span className="flex items-center" aria-label={`Equipo: ${nombres.join(", ")}`}>
			{visibles.map((n, i) => (
				<span key={n} className={cn("rounded-[14px] ring-2 ring-white", i > 0 && "-ml-2")} title={n}>
					<Avatar name={n} size="sm" />
				</span>
			))}
			{resto > 0 && (
				<span className="-ml-2 flex size-7 items-center justify-center rounded-[10px] bg-slate-100 text-[11px] font-bold text-slate-700 ring-2 ring-white">+{resto}</span>
			)}
		</span>
	);
}

// ── Panel ──────────────────────────────────────────────────────────

export default function EquipoPanel({ firstName, area }: { firstName: string; area: "sistemas" | "marketing" }) {
	const to = useTo();
	const reduce = useReducedMotion();
	const d = DATOS[area];
	const yo = firstName || "Vos";
	const HeroIcon = d.icono;

	const hoy = new Date();
	const hoyTexto = hoy.toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });
	const diaSemana = hoy.getDay(); // 0 dom … 6 sáb
	const hoyIdx = diaSemana >= 1 && diaSemana <= 5 ? diaSemana - 1 : 0;
	const lunes = new Date(hoy);
	lunes.setDate(hoy.getDate() - (diaSemana === 0 ? 6 : diaSemana - 1) + (diaSemana === 0 || diaSemana === 6 ? 7 : 0));

	// Estado: se reinicia si cambia el área.
	const [tareas, setTareas] = useState<Tarea[]>(d.tareas);
	const [hechas, setHechas] = useState<Record<string, boolean>>({});
	const [nueva, setNueva] = useState("");
	const [pedidos, setPedidos] = useState<Pedido[]>(d.pedidos);
	const [tab, setTab] = useState<"nuevos" | "tomados">("nuevos");
	const [tomando, setTomando] = useState<number | null>(null);
	const [viendo, setViendo] = useState<Pedido | null>(null);
	const [dia, setDia] = useState(hoyIdx);
	const inputRef = useRef<HTMLInputElement>(null);
	const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

	useEffect(() => {
		setTareas(DATOS[area].tareas);
		setHechas({});
		setPedidos(DATOS[area].pedidos);
		setTomando(null);
	}, [area]);
	useEffect(() => () => {
		if (timer.current) clearTimeout(timer.current);
	}, []);

	const nHechas = tareas.filter((t) => hechas[t.id]).length;
	const pendientes = tareas.length - nHechas;
	const progreso = tareas.length ? Math.round((nHechas / tareas.length) * 100) : 0;
	const nuevos = pedidos.filter((p) => !p.tomado);
	const tomados = pedidos.filter((p) => p.tomado);
	const reunionesHoy = d.semana.filter((e) => e.dia === hoyIdx && e.tipo === "reunion").length;
	const eventosDia = d.semana.filter((e) => e.dia === dia).sort((a, b) => a.hora.localeCompare(b.hora));

	function agregar(e: React.FormEvent) {
		e.preventDefault();
		const titulo = nueva.trim();
		if (!titulo) return;
		setTareas((t) => [{ id: `n${Date.now()}`, titulo, etiqueta: "Agregada recién" }, ...t]);
		setNueva("");
	}

	function tomar(id: number) {
		if (tomando !== null) return;
		setTomando(id);
		setViendo(null);
		timer.current = setTimeout(() => {
			setPedidos((ps) => ps.map((p) => (p.id === id ? { ...p, tomado: true } : p)));
			setTomando(null);
		}, reduce ? 150 : 950);
	}

	const lista = tab === "nuevos" ? nuevos : tomados;

	return (
		<div className="flex flex-col gap-6">
			{/* ── Encabezado ─────────────────────────────────────────── */}
			<motion.section
				variants={aparecer}
				initial="hidden"
				animate="show"
				className="relative overflow-hidden rounded-3xl bg-[#0B6E7A] p-6 text-white shadow-lg shadow-[#07808E]/20 md:p-8"
			>
				<HeroDecor icon={HeroIcon} />
				<motion.span aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-1/3 size-64 rounded-full bg-[#09A4B5]/40 blur-3xl" animate={{ x: [0, 60, -20, 0], scale: [1, 1.15, 0.95, 1] }} transition={{ duration: 14, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }} />
				<motion.span aria-hidden="true" className={cn("pointer-events-none absolute -top-16 left-8 size-48 rounded-full blur-3xl", d.blob)} animate={{ x: [0, -30, 20, 0], scale: [1, 0.9, 1.1, 1] }} transition={{ duration: 18, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }} />

				<div className="relative flex flex-wrap items-end justify-between gap-6">
					<div className="max-w-2xl">
						<p className="flex flex-wrap items-center gap-2 text-sm font-medium text-[#BDEFF4]">
							<Sparkles className="size-4" />
							<span className="inline-block first-letter:uppercase">{hoyTexto}</span>
							<span className="rounded-full bg-white/15 px-2 py-0.5 text-xs font-semibold text-white">{d.nombre}</span>
						</p>
						<h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
							{saludo()}
							{firstName ? `, ${firstName}` : ""}
						</h1>
						<p className="mt-1 text-[15px] text-[#DDF6F9]">{d.bajada}</p>
						<div className="mt-4 flex flex-wrap gap-2">
							<HeroChip icon={ListChecks} delay={0.33}>
								{plural(pendientes, "tarea", "tareas")} para hoy
							</HeroChip>
							<HeroChip icon={Inbox} delay={0.41} fuerte={nuevos.length > 0}>
								{plural(nuevos.length, "pedido nuevo", "pedidos nuevos")}
							</HeroChip>
							<HeroChip icon={CalendarDays} delay={0.49}>
								{plural(reunionesHoy, "reunión", "reuniones")}
							</HeroChip>
						</div>
					</div>
					<div className="flex flex-wrap gap-2">
						<button
							type="button"
							onClick={() => inputRef.current?.focus()}
							className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-[#0B6E7A] shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
						>
							<Plus className="size-[18px]" />
							Nueva tarea
						</button>
						<Link href={to("/admin/workspace")} className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-[#0B6E7A] shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
							<LayoutGrid className="size-[18px]" />
							Ver tablero
						</Link>
						<Link href={to("/admin/calendar")} className="inline-flex h-11 items-center gap-2 rounded-xl bg-white/15 px-4 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-white/25">
							<CalendarDays className="size-[18px]" />
							Agenda
						</Link>
					</div>
				</div>
			</motion.section>

			{/* ── Indicadores ──────────────────────────────────────── */}
			<div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
				<StatCard index={1} label="Tareas abiertas" value={d.stats.abiertas} icon={ListChecks} tone="teal" href="/admin/workspace" />
				<StatCard index={2} label="Vencen esta semana" value={d.stats.semana} icon={AlertTriangle} tone="rose" href="/admin/calendar" />
				<StatCard index={3} label="Pedidos sin asignar" value={nuevos.length} icon={Inbox} tone="amber" hint={nuevos.length ? "Esperan que alguien los tome" : "¡Bandeja limpia!"} />
				<StatCard index={4} label="Proyectos activos" value={d.proyectos.length} icon={FolderKanban} tone="violet" href="/admin/workspace" />
			</div>

			<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
				{/* ── Mi foco de hoy ──────────────────────────────────── */}
				<Card index={5} className="flex flex-col gap-4">
					<CardTitle
						icon={Target}
						tone="amber"
						action={
							<Link href={to("/admin/workspace")} className={linkAccion}>
								Todas <ArrowRight className="size-3.5" />
							</Link>
						}
					>
						Mi foco de hoy
					</CardTitle>

					<div className="relative flex items-center gap-3 rounded-2xl bg-slate-50 px-3 py-2.5">
						<Progress value={progreso} className="h-2.5 flex-1" />
						<span className="text-sm font-semibold tabular-nums text-slate-700" aria-label={`${nHechas} de ${tareas.length} hechas`}>
							{nHechas}/{tareas.length}
						</span>
					</div>

					<AnimatePresence>
						{progreso === 100 && tareas.length > 0 && (
							<motion.div
								key="festejo"
								initial={{ opacity: 0, scale: 0.85, height: 0 }}
								animate={{ opacity: 1, scale: 1, height: "auto" }}
								exit={{ opacity: 0, scale: 0.9, height: 0 }}
								transition={{ type: "spring", stiffness: 320, damping: 22 }}
								className="relative"
								role="status"
							>
								<div className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-50 px-3 py-2.5 text-center text-sm font-semibold text-emerald-800">
									<motion.span animate={reduce ? undefined : { rotate: [0, -15, 15, -8, 0], scale: [1, 1.25, 1] }} transition={{ duration: 0.8 }}>
										<PartyPopper className="size-5" />
									</motion.span>
									¡Foco cumplido! Buen trabajo, {yo}.
								</div>
								<Festejo />
							</motion.div>
						)}
					</AnimatePresence>

					<form onSubmit={agregar} className="flex items-center gap-2">
						<label className="flex h-11 min-w-0 flex-1 items-center rounded-xl border border-slate-200 bg-white px-3.5 shadow-sm transition focus-within:border-[#09A4B5] focus-within:ring-4 focus-within:ring-[#09A4B5]/15">
							<span className="sr-only">Nueva tarea para hoy</span>
							<input
								ref={inputRef}
								value={nueva}
								onChange={(e) => setNueva(e.target.value)}
								placeholder="Agregar algo para hoy…"
								className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-500"
							/>
						</label>
						<motion.button whileTap={{ scale: 0.9 }} type="submit" aria-label="Agregar tarea" disabled={!nueva.trim()} className={cn(btn.primary, "w-11 px-0 disabled:opacity-50 disabled:hover:translate-y-0")}>
							<Plus className="size-5" />
						</motion.button>
					</form>

					<ul className="flex flex-col gap-1">
						<AnimatePresence initial={false}>
							{tareas.map((t) => {
								const done = !!hechas[t.id];
								return (
									<motion.li
										key={t.id}
										layout
										initial={{ opacity: 0, x: -24, scale: 0.95, backgroundColor: "rgba(9,164,181,0.14)" }}
										animate={{ opacity: 1, x: 0, scale: 1, backgroundColor: "rgba(9,164,181,0)" }}
										exit={{ opacity: 0, x: 24 }}
										transition={{ type: "spring", stiffness: 380, damping: 28, backgroundColor: { duration: 1.4 } }}
										className="flex items-center gap-2 rounded-2xl pr-2 transition-colors hover:bg-slate-50"
									>
										<button
											type="button"
											aria-pressed={done}
											aria-label={done ? `Desmarcar: ${t.titulo}` : `Marcar como hecha: ${t.titulo}`}
											onClick={() => setHechas((h) => ({ ...h, [t.id]: !h[t.id] }))}
											className="flex size-10 shrink-0 items-center justify-center rounded-xl"
										>
											<motion.span
												animate={done ? { scale: [1, 1.25, 1] } : { scale: 1 }}
												transition={{ duration: 0.3 }}
												className={cn(
													"flex size-6 items-center justify-center rounded-lg border-2 transition-colors",
													done ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 hover:border-[#07808E]",
												)}
											>
												{done && <Check className="size-4" strokeWidth={3} />}
											</motion.span>
										</button>
										<span className="flex min-w-0 flex-1 flex-col py-1.5">
											<span className={cn("truncate text-sm font-medium text-slate-900 transition", done && "text-slate-500 line-through")}>{t.titulo}</span>
											<span className="truncate text-xs text-slate-500">{t.etiqueta}</span>
										</span>
										{t.urgente && !done && <Chip tone="rose">Urgente</Chip>}
									</motion.li>
								);
							})}
						</AnimatePresence>
					</ul>
				</Card>

				{/* ── Pedidos de otras áreas ───────────────────────────── */}
				<Card index={6} className="flex flex-col gap-4 lg:col-span-2">
					<CardTitle icon={Inbox} tone="blue" action={<Tabs value={tab} onChange={setTab} options={[{ value: "nuevos", label: "Nuevos", count: nuevos.length }, { value: "tomados", label: "Tomados", count: tomados.length }]} />}>
						Pedidos de otras áreas
					</CardTitle>

					{lista.length === 0 ? (
						<EmptyState text={tab === "nuevos" ? "No hay pedidos nuevos. ¡Bandeja al día!" : "Todavía no tomaste ningún pedido."} />
					) : (
						<ul className="flex flex-col gap-2">
							<AnimatePresence mode="popLayout" initial={false}>
								{lista.map((p) => {
									const enCurso = tomando === p.id;
									const mio = p.tomado || enCurso;
									return (
										<motion.li
											key={`${tab}-${p.id}`}
											layout
											initial={{ opacity: 0, y: 10 }}
											animate={{ opacity: 1, y: 0 }}
											exit={{ opacity: 0, x: 60, transition: { duration: 0.25 } }}
											className={cn(
												"flex flex-col gap-3 rounded-2xl border px-3 py-3 transition-colors sm:flex-row sm:items-center",
												enCurso ? "border-emerald-200 bg-emerald-50/60" : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60",
											)}
										>
											<div className="flex min-w-0 flex-1 items-start gap-3">
												<Avatar name={p.quien} />
												<div className="flex min-w-0 flex-1 flex-col gap-1">
													<div className="flex flex-wrap items-center gap-x-2 gap-y-1">
														<span className="text-sm font-semibold text-slate-900">{p.quien}</span>
														<Chip tone={toneFor(p.area)}>{p.area}</Chip>
														<Chip tone={PRIORIDAD_TONO[p.prioridad]}>{p.prioridad}</Chip>
													</div>
													<span className="text-sm text-slate-700">{p.que}</span>
													<span className="flex items-center gap-1 text-xs text-slate-500">
														<Clock className="size-3" />
														{p.cuando}
													</span>
												</div>
											</div>
											<div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
												<AnimatePresence>
													{mio && (
														<motion.span
															key="yo"
															title={`Asignado a ${yo}`}
															initial={p.tomado ? false : { opacity: 0, x: 80, y: -40, scale: 0.2, rotate: -40 }}
															animate={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }}
															transition={{ type: "spring", stiffness: 260, damping: 14 }}
															className="flex items-center gap-1.5 rounded-full bg-emerald-100 py-1 pl-1 pr-3 text-xs font-semibold text-emerald-800"
														>
															<Avatar name={yo} size="sm" />
															{enCurso ? "¡Es tuyo!" : "Vos"}
														</motion.span>
													)}
												</AnimatePresence>
												<button type="button" onClick={() => setViendo(p)} className={cn(btn.secondary, "h-10 px-3")} aria-label={`Ver pedido: ${p.que}`}>
													<Eye className="size-4" />
													Ver
												</button>
												{!mio && (
													<motion.button whileTap={{ scale: 0.92 }} type="button" onClick={() => tomar(p.id)} disabled={tomando !== null} className={cn(btn.primary, "h-10 px-3 disabled:opacity-60")} aria-label={`Tomar pedido: ${p.que}`}>
														<Hand className="size-4" />
														Tomar
													</motion.button>
												)}
											</div>
										</motion.li>
									);
								})}
							</AnimatePresence>
						</ul>
					)}
				</Card>
			</div>

			{/* ── Proyectos ─────────────────────────────────────────── */}
			<Card index={7} className="flex flex-col">
				<CardTitle
					icon={FolderKanban}
					tone="violet"
					action={
						<Link href={to("/admin/workspace")} className={linkAccion}>
							Tablero <ArrowRight className="size-3.5" />
						</Link>
					}
				>
					Proyectos
				</CardTitle>
				<Stagger className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
					{d.proyectos.map((pr) => {
						const vence = enDias(pr.vence);
						const cerca = pr.vence <= 5;
						return (
							<Item key={pr.nombre} whileHover={{ y: -4 }} className="h-full">
								<Link
									href={to("/admin/workspace")}
									className={cn("flex h-full flex-col gap-3 rounded-2xl border border-slate-200 bg-gradient-to-br p-4 transition-shadow hover:shadow-lg", TONES[pr.tono].card)}
								>
									<div className="flex items-start justify-between gap-2">
										<span className="text-[15px] font-semibold leading-snug text-slate-900">{pr.nombre}</span>
										<Chip tone={pr.tono}>{pr.etapa}</Chip>
									</div>
									<div className="flex items-center gap-3">
										<Progress value={pr.avance} tone={pr.tono} className="flex-1" />
										<span className="text-sm font-bold tabular-nums text-slate-700">{pr.avance}%</span>
									</div>
									<div className="mt-auto flex items-center justify-between gap-2">
										<span className={cn("inline-flex items-center gap-1 text-xs font-semibold", cerca ? "text-rose-700" : "text-slate-600")}>
											<CalendarDays className="size-3.5" />
											{fechaCorta(vence)} · {pr.vence === 1 ? "mañana" : `en ${pr.vence} días`}
										</span>
										<AvatarStack nombres={pr.miembros} />
									</div>
								</Link>
							</Item>
						);
					})}
				</Stagger>
			</Card>

			<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
				{/* ── Semana ──────────────────────────────────────────── */}
				<Card index={8} className="flex flex-col gap-4 lg:col-span-2">
					<CardTitle
						icon={CalendarRange}
						tone="teal"
						action={
							<Link href={to("/admin/calendar")} className={linkAccion}>
								Agenda <ArrowRight className="size-3.5" />
							</Link>
						}
					>
						Semana
					</CardTitle>
					<div className="grid grid-cols-5 gap-1.5 sm:gap-2">
						{DIAS.map((nombre, i) => {
							const fecha = new Date(lunes);
							fecha.setDate(lunes.getDate() + i);
							const items = d.semana.filter((e) => e.dia === i);
							const activo = dia === i;
							const esHoy = i === hoyIdx && diaSemana >= 1 && diaSemana <= 5;
							return (
								<button
									key={nombre}
									type="button"
									aria-pressed={activo}
									aria-label={`${nombre} ${fecha.getDate()}: ${plural(items.length, "ítem", "ítems")}`}
									onClick={() => setDia(i)}
									className={cn("relative flex min-h-[84px] flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 transition-colors", activo ? "text-white" : "bg-slate-50 text-slate-700 hover:bg-slate-100")}
								>
									{activo && (
										<motion.span layoutId={`semana-${area}`} className="absolute inset-0 rounded-2xl bg-[#0B6E7A] shadow-md shadow-[#07808E]/25" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
									)}
									<span className={cn("relative text-xs font-semibold uppercase", activo ? "text-[#DDF6F9]" : "text-slate-500")}>{nombre}</span>
									<span className="relative text-xl font-bold tabular-nums">{fecha.getDate()}</span>
									<span className="relative flex h-2 items-center gap-0.5">
										{items.slice(0, 4).map((e, j) => (
											<motion.span
												key={`${e.hora}-${j}`}
												initial={{ scale: 0 }}
												animate={{ scale: 1 }}
												transition={{ delay: 0.3 + i * 0.05 + j * 0.04, type: "spring", stiffness: 500, damping: 18 }}
												className={cn("size-1.5 rounded-full", activo ? "bg-white" : TIPO_EVENTO[e.tipo].dot)}
											/>
										))}
									</span>
									{esHoy && <span className={cn("relative text-[10px] font-bold", activo ? "text-white" : "text-[#07707C]")}>HOY</span>}
								</button>
							);
						})}
					</div>
					<AnimatePresence mode="wait" initial={false}>
						<motion.ul
							key={dia}
							initial={{ opacity: 0, y: 10 }}
							animate={{ opacity: 1, y: 0 }}
							exit={{ opacity: 0, y: -8 }}
							transition={{ duration: 0.22 }}
							className="flex flex-col gap-2"
						>
							{eventosDia.length === 0 ? (
								<li>
									<EmptyState text="Día sin nada agendado." />
								</li>
							) : (
								eventosDia.map((e, j) => {
									const t = TIPO_EVENTO[e.tipo];
									return (
										<motion.li
											key={`${e.hora}-${e.titulo}`}
											initial={{ opacity: 0, x: -12 }}
											animate={{ opacity: 1, x: 0 }}
											transition={{ delay: j * 0.05 }}
											className="flex items-center gap-3 rounded-2xl border border-slate-200 px-3 py-2.5 transition hover:-translate-y-0.5 hover:shadow-sm"
										>
											<span className="w-12 shrink-0 text-sm font-bold tabular-nums text-slate-700">{e.hora}</span>
											<span className={cn("size-2.5 shrink-0 rounded-full", t.dot)} aria-hidden="true" />
											<span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900">{e.titulo}</span>
											<span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold", t.tag)}>{t.label}</span>
										</motion.li>
									);
								})
							)}
						</motion.ul>
					</AnimatePresence>
				</Card>

				{/* ── Equipo ──────────────────────────────────────────── */}
				<Card index={9} className="flex flex-col gap-4">
					<CardTitle
						icon={UsersRound}
						tone={d.acento}
						action={
							<Link href={to("/admin/teams")} className={linkAccion}>
								Equipo <ArrowRight className="size-3.5" />
							</Link>
						}
					>
						Equipo
					</CardTitle>
					<p className="-mt-2 flex items-center gap-1.5 text-sm text-slate-600">
						<span className="relative flex size-2.5">
							{!reduce && <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />}
							<span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
						</span>
						{plural(d.equipo.filter((m) => m.online).length, "persona conectada", "personas conectadas")}
					</p>
					<Stagger as="ul" className="flex flex-col gap-1">
						{d.equipo.map((m) => (
							<Item as="li" key={m.nombre} className="flex items-center gap-3 rounded-2xl px-2 py-2 transition hover:bg-slate-50">
								<Avatar name={m.nombre} online={m.online} />
								<span className="flex min-w-0 flex-1 flex-col">
									<span className="flex items-center gap-2">
										<span className="truncate text-sm font-semibold text-slate-900">{m.nombre}</span>
										<span className="shrink-0 text-xs text-slate-500">{m.rol}</span>
									</span>
									<span className="flex items-center gap-1.5 truncate text-xs text-slate-600">
										{m.online ? (
											<CheckCircle2 className="size-3 shrink-0 text-emerald-600" />
										) : (
											<Clock className="size-3 shrink-0 text-slate-400" />
										)}
										<span className="truncate">{m.tarea}</span>
									</span>
								</span>
							</Item>
						))}
					</Stagger>
				</Card>
			</div>

			{/* ── Detalle de un pedido ─────────────────────────────── */}
			<Drawer open={!!viendo} onClose={() => setViendo(null)} title={viendo ? `Pedido: ${viendo.que}` : "Pedido"}>
				{viendo && (
					<div className="flex flex-col gap-5">
						<div className="flex items-start justify-between gap-3">
							<div className="flex items-center gap-3">
								<Avatar name={viendo.quien} size="lg" />
								<div className="flex flex-col gap-1">
									<span className="font-semibold text-slate-900">{viendo.quien}</span>
									<Chip tone={toneFor(viendo.area)} className="w-fit">
										{viendo.area}
									</Chip>
								</div>
							</div>
							<button type="button" onClick={() => setViendo(null)} aria-label="Cerrar detalle" className={btn.icon}>
								<X className="size-5" />
							</button>
						</div>
						<div>
							<h2 className="text-xl font-bold tracking-tight text-slate-900">{viendo.que}</h2>
							<div className="mt-2 flex flex-wrap gap-2">
								<Chip tone={PRIORIDAD_TONO[viendo.prioridad]}>Prioridad {viendo.prioridad.toLowerCase()}</Chip>
								<Chip tone="slate">
									<Clock className="size-3" />
									{viendo.cuando}
								</Chip>
							</div>
						</div>
						<p className="rounded-2xl bg-slate-50 p-4 text-[15px] leading-relaxed text-slate-700">{viendo.detalle}</p>
						{viendo.tomado ? (
							<p className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
								<CheckCircle2 className="size-5" /> Lo tenés asignado vos.
							</p>
						) : (
							<button type="button" onClick={() => tomar(viendo.id)} disabled={tomando !== null} className={cn(btn.primary, "w-full disabled:opacity-60")}>
								<Hand className="size-[18px]" />
								Tomar este pedido
							</button>
						)}
					</div>
				)}
			</Drawer>
		</div>
	);
}
