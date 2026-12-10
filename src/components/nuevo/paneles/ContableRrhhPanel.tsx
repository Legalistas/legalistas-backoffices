"use client";

/**
 * Panel de inicio para Contable y RR.HH. (rediseño). Datos de demostración
 * inline: no llama al backend. Hermano visual de InicioView.
 */
import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import {
	AlertTriangle,
	ArrowDownRight,
	ArrowRight,
	ArrowUpRight,
	Cake,
	CalendarClock,
	Check,
	Coins,
	FileText,
	Gift,
	HandCoins,
	Landmark,
	LineChart,
	Plane,
	PlusCircle,
	Receipt,
	Sparkles,
	UserCheck,
	Users,
	Wallet,
	X,
} from "lucide-react";
import Link from "next/link";
import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import GastosIngresos from "./GastosIngresos";
import { type ColumnaTabla, TablaDatos } from "@/components/nuevo/TablaDatos";
import { HeroDecor, Avatar, Card, CardTitle, Chip, EmptyState, Progress, StatCard, Tabs, type Tone, useTo } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";

// ── Helpers ────────────────────────────────────────────────────────

const ars = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
const arsCorto = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", notation: "compact", maximumFractionDigits: 1 });
const plata = (n: number) => ars.format(n);
const plural = (n: number, uno: string, muchos: string) => `${n} ${n === 1 ? uno : muchos}`;

function saludo() {
	const h = new Date().getHours();
	return h < 13 ? "Buen día" : h < 20 ? "Buenas tardes" : "Buenas noches";
}

const enDias = (n: number) => {
	const d = new Date();
	d.setHours(12, 0, 0, 0);
	d.setDate(d.getDate() + n);
	return d;
};
const fechaCorta = (d: Date) => d.toLocaleDateString("es-AR", { day: "numeric", month: "short" }).replace(".", "");
const mesCorto = (d: Date) => d.toLocaleDateString("es-AR", { month: "short" }).replace(".", "");

const aparecer: Variants = {
	hidden: { opacity: 0, y: 14 },
	show: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.06, duration: 0.4, ease: [0.22, 1, 0.36, 1] as const } }),
};

const pop = (delay: number) => ({
	initial: { opacity: 0, scale: 0.6, y: 8 },
	animate: { opacity: 1, scale: 1, y: 0 },
	transition: { type: "spring" as const, stiffness: 400, damping: 18, delay },
});

const linkAccion = "inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-[#07707C] hover:text-[#055A63]";

// ── Datos de demostración ──────────────────────────────────────────

/** Saldo de caja diario de los últimos 30 días (determinístico). */
function serieCaja() {
	let seed = 7;
	const rnd = () => {
		seed = (seed * 16807) % 2147483647;
		return seed / 2147483647;
	};
	let saldo = 3_850_000;
	return Array.from({ length: 30 }, (_, i) => {
		const cobro = i % 7 === 2 ? 900_000 : 0; // cobros de honorarios semanales
		const pagos = i === 10 || i === 24 ? 1_100_000 : 0; // sueldos / aportes
		saldo += Math.round((rnd() - 0.42) * 420_000 + cobro - pagos);
		return { fecha: enDias(i - 29), saldo };
	});
}

interface Vencimiento {
	id: number;
	titulo: string;
	detalle: string;
	dias: number;
	monto: number;
}
const VENCIMIENTOS: Vencimiento[] = [
	{ id: 1, titulo: "Aportes Caja Forense", detalle: "Boletas de inicio de causas", dias: 0, monto: 486_000 },
	{ id: 2, titulo: "IVA mensual", detalle: "Declaración jurada · período noviembre", dias: 1, monto: 1_312_500 },
	{ id: 3, titulo: "Ingresos Brutos", detalle: "Anticipo provincial", dias: 3, monto: 274_800 },
	{ id: 4, titulo: "Cuota Colegio de Abogados", detalle: "Matrículas del estudio (6)", dias: 5, monto: 198_000 },
	{ id: 5, titulo: "Cargas sociales F.931", detalle: "Sueldos de noviembre", dias: 9, monto: 1_046_300 },
];

type EstadoLiq = "Pendiente" | "En revisión" | "Aprobada";
interface Liquidacion {
	id: number;
	representante: string;
	zona: string;
	casos: number;
	monto: number;
	estado: EstadoLiq;
}
const LIQUIDACIONES: Liquidacion[] = [
	{ id: 1, representante: "Martina Gorosito", zona: "Sunchales", casos: 6, monto: 842_000, estado: "Pendiente" },
	{ id: 2, representante: "Ezequiel Barrionuevo", zona: "Esperanza", casos: 4, monto: 517_500, estado: "En revisión" },
	{ id: 3, representante: "Lucía Ferrero", zona: "San Francisco", casos: 9, monto: 1_265_000, estado: "Pendiente" },
	{ id: 4, representante: "Tomás Quaranta", zona: "Rafaela", casos: 3, monto: 388_000, estado: "Aprobada" },
];
const TONO_LIQ: Record<EstadoLiq, Tone> = { Pendiente: "amber", "En revisión": "blue", Aprobada: "emerald" };

function columnasLiq(aprobar: (l: Liquidacion) => void): ColumnaTabla<Liquidacion>[] {
	return [
		{
			id: "representante",
			label: "Representante",
			fija: true,
			orden: (l) => l.representante,
			className: "min-w-[200px]",
			render: (l) => (
				<span className="flex items-center gap-3">
					<Avatar name={l.representante} />
					<span className="flex flex-col">
						<span className="font-semibold text-slate-900">{l.representante}</span>
						<span className="text-xs text-slate-500">{l.zona}</span>
					</span>
				</span>
			),
		},
		{ id: "zona", label: "Zona", oculta: true, orden: (l) => l.zona, className: "whitespace-nowrap", render: (l) => l.zona },
		{ id: "casos", label: "Casos", align: "right", orden: (l) => l.casos, className: "w-[1%] whitespace-nowrap", render: (l) => <span className="tabular-nums">{l.casos}</span> },
		{ id: "monto", label: "Monto", align: "right", orden: (l) => l.monto, className: "whitespace-nowrap", render: (l) => <span className="font-semibold tabular-nums text-slate-900">{plata(l.monto)}</span> },
		{
			id: "estado",
			label: "Estado",
			orden: (l) => l.estado,
			className: "whitespace-nowrap",
			render: (l) => (
				<AnimatePresence mode="wait" initial={false}>
					<motion.span key={l.estado} className="inline-flex" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} transition={{ type: "spring", stiffness: 450, damping: 18 }}>
						<Chip tone={TONO_LIQ[l.estado]}>
							{l.estado === "Aprobada" && <Check className="size-3.5" />}
							{l.estado}
						</Chip>
					</motion.span>
				</AnimatePresence>
			),
		},
		{
			id: "accion",
			label: "Acción",
			fija: true,
			align: "right",
			className: "w-[1%] whitespace-nowrap",
			render: (l) =>
				l.estado !== "Aprobada" ? (
					<motion.button
						type="button"
						whileTap={{ scale: 0.94 }}
						onClick={() => aprobar(l)}
						aria-label={`Aprobar liquidación de ${l.representante}`}
						className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#E6F5F7] px-3 text-sm font-semibold text-[#065F69] transition hover:bg-[#D3EEF1]"
					>
						<Check className="size-4" />
						Aprobar
					</motion.button>
				) : (
					<span className="text-xs font-medium text-slate-500">Lista para pagar</span>
				),
		},
	];
}


type Presencia = "presente" | "ausente" | "licencia";
const EQUIPO: { nombre: string; estado: Presencia }[] = [
	{ nombre: "Valentina Ríos", estado: "presente" },
	{ nombre: "Franco Aimar", estado: "presente" },
	{ nombre: "Dra. Paula Brizuela", estado: "presente" },
	{ nombre: "Nicolás Tettamanti", estado: "presente" },
	{ nombre: "Carla Mansilla", estado: "presente" },
	{ nombre: "Dr. Joaquín Peretti", estado: "presente" },
	{ nombre: "Agustina Bessone", estado: "presente" },
	{ nombre: "Matías Colombo", estado: "presente" },
	{ nombre: "Sofía Viotti", estado: "presente" },
	{ nombre: "Julián Zbrun", estado: "ausente" },
	{ nombre: "Rocío Gaido", estado: "ausente" },
	{ nombre: "Dra. Milena Ochoa", estado: "licencia" },
	{ nombre: "Bruno Cravero", estado: "licencia" },
];

interface Licencia {
	id: number;
	nombre: string;
	tipo: string;
	desde: number;
	dias: number;
}
const LICENCIAS: Licencia[] = [
	{ id: 1, nombre: "Franco Aimar", tipo: "Vacaciones", desde: 12, dias: 10 },
	{ id: 2, nombre: "Carla Mansilla", tipo: "Examen (estudio)", desde: 4, dias: 2 },
	{ id: 3, nombre: "Nicolás Tettamanti", tipo: "Vacaciones", desde: 20, dias: 14 },
	{ id: 4, nombre: "Sofía Viotti", tipo: "Trámite personal", desde: 2, dias: 1 },
];
const ICONO_LIC: Record<string, React.ComponentType<{ className?: string }>> = {
	Vacaciones: Plane,
};

// ── Bloque animado (entra / sale al cambiar de pestaña) ────────────

function Bloque({ children, className, ref }: { children: React.ReactNode; className?: string; ref?: React.Ref<HTMLDivElement> }) {
	return (
		<motion.div
			ref={ref}
			layout
			initial={{ opacity: 0, y: 18, scale: 0.98 }}
			animate={{ opacity: 1, y: 0, scale: 1 }}
			exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.18 } }}
			transition={{ type: "spring", stiffness: 300, damping: 30 }}
			className={className}
		>
			{children}
		</motion.div>
	);
}

// ── Flujo de caja (línea + área) ───────────────────────────────────

function FlujoCaja({ serie }: { serie: { fecha: Date; saldo: number }[] }) {
	const reduce = useReducedMotion();
	const [sel, setSel] = useState<number | null>(null);
	const ref = useRef<HTMLDivElement>(null);
	const W = 600;
	const H = 200;
	const PAD = 12;
	const valores = serie.map((p) => p.saldo);
	const min = Math.min(...valores) * 0.94;
	const max = Math.max(...valores) * 1.03;
	const x = (i: number) => (i / (serie.length - 1)) * W;
	const y = (v: number) => PAD + (1 - (v - min) / (max - min)) * (H - PAD * 2);
	const linea = serie.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.saldo).toFixed(1)}`).join(" ");
	const area = `${linea} L${W},${H} L0,${H} Z`;
	const primero = serie[0].saldo;
	const ultimo = serie[serie.length - 1].saldo;
	const variacion = ((ultimo - primero) / primero) * 100;
	const activo = sel ?? serie.length - 1;
	const punto = serie[activo];

	const mover = (clientX: number) => {
		const r = ref.current?.getBoundingClientRect();
		if (!r) return;
		const i = Math.round(((clientX - r.left) / r.width) * (serie.length - 1));
		setSel(Math.max(0, Math.min(serie.length - 1, i)));
	};

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<p className="text-sm font-medium text-slate-600">Saldo al {fechaCorta(punto.fecha)}</p>
					<p className="text-3xl font-bold tabular-nums tracking-tight text-slate-900">{plata(punto.saldo)}</p>
				</div>
				<Chip tone={variacion >= 0 ? "emerald" : "rose"}>
					{variacion >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
					{variacion >= 0 ? "+" : ""}
					{variacion.toFixed(1)}% en 30 días
				</Chip>
			</div>

			<div className="flex gap-2">
				{/* Eje Y */}
				<div className="flex w-14 shrink-0 flex-col justify-between py-1 text-right text-[11px] font-medium tabular-nums text-slate-500" aria-hidden="true">
					<span>{arsCorto.format(max)}</span>
					<span>{arsCorto.format((max + min) / 2)}</span>
					<span>{arsCorto.format(min)}</span>
				</div>
				<div className="min-w-0 flex-1">
					<div
						ref={ref}
						role="slider"
						tabIndex={0}
						aria-label="Flujo de caja de los últimos 30 días. Usá las flechas para recorrer los días."
						aria-valuemin={0}
						aria-valuemax={serie.length - 1}
						aria-valuenow={activo}
						aria-valuetext={`${fechaCorta(punto.fecha)}: ${plata(punto.saldo)}`}
						onPointerMove={(e) => mover(e.clientX)}
						onPointerDown={(e) => mover(e.clientX)}
						onPointerLeave={() => setSel(null)}
						onKeyDown={(e) => {
							if (e.key === "ArrowLeft") setSel(Math.max(0, activo - 1));
							else if (e.key === "ArrowRight") setSel(Math.min(serie.length - 1, activo + 1));
							else if (e.key === "Home") setSel(0);
							else if (e.key === "End") setSel(serie.length - 1);
							else return;
							e.preventDefault();
						}}
						onBlur={() => setSel(null)}
						className="relative h-48 cursor-crosshair touch-none rounded-2xl outline-none focus-visible:ring-4 focus-visible:ring-[#09A4B5]/25 md:h-56"
					>
						<svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
							<defs>
								<linearGradient id="flujo-area" x1="0" x2="0" y1="0" y2="1">
									<stop offset="0%" stopColor="#09A4B5" stopOpacity="0.35" />
									<stop offset="100%" stopColor="#09A4B5" stopOpacity="0" />
								</linearGradient>
								<linearGradient id="flujo-linea" x1="0" x2="1" y1="0" y2="0">
									<stop offset="0%" stopColor="#07808E" />
									<stop offset="100%" stopColor="#10B981" />
								</linearGradient>
							</defs>
							{[0.25, 0.5, 0.75].map((f) => (
								<line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="#E2E8F0" strokeDasharray="4 6" vectorEffect="non-scaling-stroke" />
							))}
							<motion.path
								d={area}
								fill="url(#flujo-area)"
								initial={{ opacity: 0 }}
								animate={{ opacity: 1 }}
								transition={{ delay: reduce ? 0 : 0.6, duration: 0.8 }}
							/>
							<motion.path
								d={linea}
								fill="none"
								stroke="url(#flujo-linea)"
								strokeWidth="3"
								strokeLinecap="round"
								strokeLinejoin="round"
								vectorEffect="non-scaling-stroke"
								initial={{ pathLength: reduce ? 1 : 0 }}
								animate={{ pathLength: 1 }}
								transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
							/>
						</svg>

						{/* Guía + punto + tooltip (HTML para que no se deformen) */}
						<div className="pointer-events-none absolute inset-y-0 w-px bg-[#07808E]/30 transition-[left] duration-100" style={{ left: `${(activo / (serie.length - 1)) * 100}%` }} />
						<motion.span
							className="pointer-events-none absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-[#07808E] shadow-md"
							style={{ left: `${(activo / (serie.length - 1)) * 100}%`, top: `${(y(punto.saldo) / H) * 100}%` }}
							initial={{ scale: 0 }}
							animate={{ scale: 1 }}
							transition={{ delay: reduce ? 0 : 1.3, type: "spring", stiffness: 400, damping: 15 }}
						/>
						<AnimatePresence>
							{sel !== null && (
								<motion.div
									initial={{ opacity: 0, y: 4 }}
									animate={{ opacity: 1, y: 0 }}
									exit={{ opacity: 0 }}
									className="pointer-events-none absolute top-0 z-10 rounded-xl bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white shadow-lg"
									style={{
										left: `${(activo / (serie.length - 1)) * 100}%`,
										transform: `translateX(${activo < 5 ? "0%" : activo > serie.length - 6 ? "-100%" : "-50%"})`,
									}}
								>
									<span className="block text-[11px] font-medium text-slate-300">{fechaCorta(punto.fecha)}</span>
									<span className="tabular-nums">{plata(punto.saldo)}</span>
								</motion.div>
							)}
						</AnimatePresence>
					</div>
					<div className="mt-2 flex justify-between text-[11px] font-medium text-slate-500" aria-hidden="true">
						<span>{fechaCorta(serie[0].fecha)}</span>
						<span>{fechaCorta(serie[14].fecha)}</span>
						<span>Hoy</span>
					</div>
				</div>
			</div>
		</div>
	);
}

// ── Pila de avatares ───────────────────────────────────────────────

function PilaAvatares({ nombres, delay = 0 }: { nombres: string[]; delay?: number }) {
	const visibles = nombres.slice(0, 5);
	const resto = nombres.length - visibles.length;
	return (
		<div className="flex items-center -space-x-2">
			{visibles.map((n, i) => (
				<motion.span
					key={n}
					title={n}
					initial={{ opacity: 0, scale: 0.4, x: -10 }}
					animate={{ opacity: 1, scale: 1, x: 0 }}
					whileHover={{ y: -4, zIndex: 10 }}
					transition={{ type: "spring", stiffness: 420, damping: 20, delay: delay + i * 0.06 }}
					className="relative rounded-2xl ring-2 ring-white"
				>
					<Avatar name={n} size="sm" />
				</motion.span>
			))}
			{resto > 0 && (
				<motion.span
					initial={{ opacity: 0, scale: 0.4 }}
					animate={{ opacity: 1, scale: 1 }}
					transition={{ type: "spring", stiffness: 420, damping: 20, delay: delay + visibles.length * 0.06 }}
					className="relative flex size-7 items-center justify-center rounded-2xl bg-slate-100 text-[11px] font-bold text-slate-700 ring-2 ring-white"
				>
					+{resto}
				</motion.span>
			)}
		</div>
	);
}

// ── Panel ──────────────────────────────────────────────────────────

type Vista = "todo" | "contable" | "rrhh";

export default function ContableRrhhPanel({ firstName }: { firstName: string }) {
	const to = useTo();
	const [vista, setVista] = useState<Vista>("todo");
	const [pagados, setPagados] = useState<Record<number, boolean>>({});
	const [liquidaciones, setLiquidaciones] = useState(LIQUIDACIONES);
	const [licencias, setLicencias] = useState(LICENCIAS);
	const [recibos, setRecibos] = useState(9);
	const [emitiendo, setEmitiendo] = useState(false);
	const [hoyTxt, setHoyTxt] = useState("");
	const serie = useMemo(serieCaja, []);
	const totalRecibos = 13;

	useEffect(() => {
		setHoyTxt(new Date().toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" }));
	}, []);

	// Emisión de recibos: va sumando de a uno hasta completar.
	useEffect(() => {
		if (!emitiendo) return;
		if (recibos >= totalRecibos) {
			setEmitiendo(false);
			toast.success("Recibos emitidos", { description: `Los ${totalRecibos} recibos del mes ya están listos para firmar.` });
			return;
		}
		const t = setTimeout(() => setRecibos((r) => r + 1), 380);
		return () => clearTimeout(t);
	}, [emitiendo, recibos]);

	const saldo = serie[serie.length - 1].saldo;
	const venceSemana = VENCIMIENTOS.filter((v) => v.dias <= 7 && !pagados[v.id]).length;
	const mostrarContable = vista !== "rrhh";
	const mostrarRrhh = vista !== "contable";

	const presentes = EQUIPO.filter((p) => p.estado === "presente").map((p) => p.nombre);
	const ausentes = EQUIPO.filter((p) => p.estado === "ausente").map((p) => p.nombre);
	const enLicencia = EQUIPO.filter((p) => p.estado === "licencia").map((p) => p.nombre);

	const hoyNum = new Date().getDate();
	const celebraciones = [
		{ nombre: "Agustina Bessone", tipo: "cumple" as const, dia: hoyNum, detalle: "Cumple años" },
		{ nombre: "Dr. Joaquín Peretti", tipo: "aniversario" as const, dia: Math.min(28, hoyNum + 3), detalle: "5 años en el estudio" },
		{ nombre: "Matías Colombo", tipo: "cumple" as const, dia: Math.min(28, hoyNum + 8), detalle: "Cumple años" },
		{ nombre: "Rocío Gaido", tipo: "aniversario" as const, dia: Math.min(28, hoyNum + 12), detalle: "1 año en el estudio" },
	];

	const marcarPagado = (v: Vencimiento) => {
		setPagados((p) => ({ ...p, [v.id]: true }));
		toast.success(`${v.titulo} marcado como pagado`, { description: plata(v.monto) });
	};

	const aprobarLiq = (l: Liquidacion) => {
		setLiquidaciones((ls) => ls.map((x) => (x.id === l.id ? { ...x, estado: "Aprobada" } : x)));
		toast.success(`Liquidación de ${l.representante} aprobada`, { description: plata(l.monto) });
	};

	const resolverLicencia = (l: Licencia, aprobada: boolean) => {
		setLicencias((ls) => ls.filter((x) => x.id !== l.id));
		if (aprobada) toast.success(`Licencia de ${l.nombre} aprobada`, { description: `${l.tipo} · ${plural(l.dias, "día", "días")}` });
		else toast(`Licencia de ${l.nombre} rechazada`, { description: "Le avisamos por mensaje." });
	};

	const acciones = [
		{ label: "Registrar movimiento", icon: PlusCircle, href: "/admin/caja" },
		{ label: "Liquidaciones", icon: HandCoins, href: "/admin/closing-manager/liquidaciones" },
		{ label: "Panel RR.HH.", icon: Users, href: "/admin/rrhh/panel" },
	];

	const pctRecibos = Math.round((recibos / totalRecibos) * 100);
	const R = 42;
	const C = 2 * Math.PI * R;

	return (
		<div className="flex flex-col gap-6">
			{/* ── Encabezado con color ─────────────────────────────── */}
			<motion.section
				variants={aparecer}
				initial="hidden"
				animate="show"
				className="relative overflow-hidden rounded-3xl bg-[#0B6E7A] p-6 text-white shadow-lg shadow-[#07808E]/20 md:p-8"
			>
				<HeroDecor icon={Coins} />
				<motion.span aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-1/3 size-64 rounded-full bg-[#09A4B5]/40 blur-3xl" animate={{ x: [0, 60, -20, 0], scale: [1, 1.15, 0.95, 1] }} transition={{ duration: 14, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }} />

				<div className="relative flex flex-wrap items-end justify-between gap-6">
					<div className="max-w-2xl">
						<p className="flex min-h-5 items-center gap-2 text-sm font-medium text-[#BDEFF4]">
							<Sparkles className="size-4" />
							<span className="inline-block first-letter:uppercase">{hoyTxt}</span>
						</p>
						<h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
							{saludo()}
							{firstName ? `, ${firstName}` : ""}
						</h1>
						<p className="mt-1 text-[15px] text-[#D7F4F7]">Caja, impuestos y equipo en un solo lugar.</p>
						<div className="mt-4 flex flex-wrap gap-2">
							<motion.span {...pop(0.33)} className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-sm font-medium backdrop-blur">
								<Wallet className="size-4" />
								Saldo de caja {plata(saldo)}
							</motion.span>
							<motion.span {...pop(0.41)} className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-sm font-medium backdrop-blur">
								<Plane className="size-4" />
								{licencias.length ? `${plural(licencias.length, "licencia", "licencias")} por aprobar` : "Licencias al día"}
							</motion.span>
							<motion.span
								{...pop(0.49)}
								className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold", venceSemana ? "bg-white text-rose-700" : "bg-white/15")}
							>
								<AlertTriangle className="size-4" />
								{venceSemana ? `${plural(venceSemana, "vencimiento", "vencimientos")} esta semana` : "Sin vencimientos esta semana"}
							</motion.span>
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

			{/* ── Filtro ───────────────────────────────────────────── */}
			<motion.div variants={aparecer} initial="hidden" animate="show" custom={1} className="flex flex-wrap items-center justify-between gap-3">
				<Tabs
					value={vista}
					onChange={setVista}
					options={[
						{ value: "todo", label: "Todo" },
						{ value: "contable", label: "Contable", count: venceSemana || undefined },
						{ value: "rrhh", label: "RR.HH.", count: licencias.length || undefined },
					]}
				/>
				<p className="text-sm text-slate-600">
					{vista === "todo" ? "Mostrando contable y personas" : vista === "contable" ? "Mostrando caja, impuestos y liquidaciones" : "Mostrando asistencia, licencias y recibos"}
				</p>
			</motion.div>

			{/* ── Contenido ────────────────────────────────────────── */}
			<motion.div layout className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
				<AnimatePresence mode="popLayout" initial={false}>
					{mostrarContable && (
						<Bloque key="stats" className="lg:col-span-3">
							<div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
								<StatCard index={0} label="Ingresos del mes" value={18_450_000} format={plata} icon={ArrowUpRight} tone="emerald" href="/admin/accounting" hint="+12% vs. noviembre" />
								<StatCard index={1} label="Egresos del mes" value={7_320_000} format={plata} icon={ArrowDownRight} tone="rose" href="/admin/caja" hint="Sueldos, alquiler y servicios" />
								<StatCard index={2} label="Por cobrar" value={12_900_000} format={plata} icon={Receipt} tone="amber" href="/admin/accounting" hint="23 honorarios regulados" />
								<StatCard index={3} label="Aportes a pagar" value={1_284_000} format={plata} icon={Landmark} tone="violet" href="/admin/aportes" hint="Colegio y Caja Forense" />
							</div>
						</Bloque>
					)}

					{mostrarContable && (
						<Bloque key="flujo" className="lg:col-span-2">
							<Card index={2}>
								<CardTitle
									icon={LineChart}
									tone="teal"
									action={
										<Link href={to("/admin/caja")} className={linkAccion}>
											Ver caja <ArrowRight className="size-3.5" />
										</Link>
									}
								>
									Flujo de caja
								</CardTitle>
								<FlujoCaja serie={serie} />
							</Card>
						</Bloque>
					)}

					{mostrarContable && (
						<Bloque key="vencimientos">
							<Card index={3}>
								<CardTitle icon={CalendarClock} tone="rose">
									Vencimientos impositivos y aportes
								</CardTitle>
								<ul className="flex flex-col gap-2">
									{VENCIMIENTOS.map((v, i) => {
										const pagado = !!pagados[v.id];
										const d = enDias(v.dias);
										const urg: Tone = pagado ? "emerald" : v.dias <= 1 ? "rose" : v.dias <= 4 ? "amber" : "teal";
										const etiqueta = v.dias <= 0 ? "Hoy" : v.dias === 1 ? "Mañana" : `En ${v.dias} días`;
										const tile = {
											rose: "bg-rose-600 text-white",
											amber: "bg-amber-100 text-amber-900",
											teal: "bg-[#E6F5F7] text-[#065F69]",
											emerald: "bg-emerald-100 text-emerald-800",
										}[urg as "rose" | "amber" | "teal" | "emerald"];
										return (
											<motion.li
												key={v.id}
												initial={{ opacity: 0, x: 12 }}
												animate={{ opacity: 1, x: 0 }}
												transition={{ delay: 0.2 + i * 0.05 }}
												className={cn(
													"flex items-center gap-3 rounded-2xl border px-3 py-2.5 transition",
													pagado ? "border-emerald-200 bg-emerald-50/60" : v.dias <= 1 ? "border-rose-200 bg-rose-50/60" : "border-slate-200 bg-white hover:shadow-sm",
												)}
											>
												<span className={cn("flex size-11 shrink-0 flex-col items-center justify-center rounded-xl text-center leading-none", tile)}>
													<span className="text-[15px] font-bold">{d.getDate()}</span>
													<span className="text-[10px] font-semibold uppercase">{mesCorto(d)}</span>
												</span>
												<span className="flex min-w-0 flex-1 flex-col">
													<span className={cn("truncate text-sm font-semibold text-slate-900", pagado && "text-slate-500 line-through")}>{v.titulo}</span>
													<span className="truncate text-xs text-slate-600">
														{plata(v.monto)} · {pagado ? "Pagado" : etiqueta}
													</span>
												</span>
												<motion.button
													type="button"
													onClick={() => !pagado && marcarPagado(v)}
													aria-pressed={pagado}
													aria-label={pagado ? `${v.titulo}: pagado` : `Marcar pagado: ${v.titulo}`}
													whileTap={{ scale: 0.9 }}
													className={cn(
														"flex size-10 shrink-0 items-center justify-center rounded-xl border-2 transition-colors",
														pagado ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 text-slate-500 hover:border-[#07808E] hover:text-[#07808E]",
													)}
												>
													<AnimatePresence mode="wait" initial={false}>
														{pagado ? (
															<motion.span key="ok" initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 500, damping: 14 }}>
																<Check className="size-5" strokeWidth={3} />
															</motion.span>
														) : (
															<motion.span key="no" exit={{ scale: 0 }}>
																<Wallet className="size-[18px]" />
															</motion.span>
														)}
													</AnimatePresence>
												</motion.button>
											</motion.li>
										);
									})}
								</ul>
							</Card>
						</Bloque>
					)}

					{mostrarContable && (
						<Bloque key="gastos-ingresos" className="lg:col-span-3">
							<GastosIngresos index={4} />
						</Bloque>
					)}

					{mostrarContable && (
						<Bloque key="liquidaciones" className={vista === "contable" ? "lg:col-span-3" : "lg:col-span-2"}>
							<Card index={4}>
								<CardTitle
									icon={HandCoins}
									tone="violet"
									action={
										<Link href={to("/admin/closing-manager/liquidaciones")} className={linkAccion}>
											Ver todas <ArrowRight className="size-3.5" />
										</Link>
									}
								>
									Liquidaciones de representantes
								</CardTitle>
								<TablaDatos id="contable-liquidaciones" columnas={columnasLiq(aprobarLiq)} filas={liquidaciones} clave={(l) => l.id} paginar={false} />
							</Card>
						</Bloque>
					)}

					{mostrarRrhh && (
						<Bloque key="hoy">
							<Card index={5}>
								<CardTitle
									icon={UserCheck}
									tone="emerald"
									action={
										<Link href={to("/admin/teams")} className={linkAccion}>
											Equipo <ArrowRight className="size-3.5" />
										</Link>
									}
								>
									Hoy en el estudio
								</CardTitle>
								{/* Barra de proporciones */}
								<div className="mb-4 flex h-3 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
									{[
										{ n: presentes.length, c: "bg-emerald-500" },
										{ n: ausentes.length, c: "bg-rose-500" },
										{ n: enLicencia.length, c: "bg-violet-500" },
									].map((s, i) => (
										<motion.span
											key={s.c}
											className={cn("h-full", s.c)}
											initial={{ width: 0 }}
											animate={{ width: `${(s.n / EQUIPO.length) * 100}%` }}
											transition={{ delay: 0.3 + i * 0.15, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
										/>
									))}
								</div>
								<ul className="flex flex-col gap-3">
									{[
										{ label: "Presentes", nombres: presentes, tone: "emerald" as Tone },
										{ label: "Ausentes", nombres: ausentes, tone: "rose" as Tone },
										{ label: "De licencia", nombres: enLicencia, tone: "violet" as Tone },
									].map((g, i) => (
										<li key={g.label} className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-3 py-2.5">
											<span className="flex items-center gap-2">
												<span className={cn("size-2.5 rounded-full", `${g.tone === "emerald" ? "bg-emerald-500" : g.tone === "rose" ? "bg-rose-500" : "bg-violet-500"}`)} />
												<span className="text-sm font-semibold text-slate-800">{g.label}</span>
												<Chip tone={g.tone}>{g.nombres.length}</Chip>
											</span>
											<PilaAvatares nombres={g.nombres} delay={0.3 + i * 0.15} />
										</li>
									))}
								</ul>
							</Card>
						</Bloque>
					)}

					{mostrarRrhh && (
						<Bloque key="licencias">
							<Card index={6}>
								<CardTitle icon={Plane} tone="violet" action={licencias.length ? <Chip tone="violet">{licencias.length}</Chip> : undefined}>
									Licencias para aprobar
								</CardTitle>
								{licencias.length === 0 ? (
									<EmptyState text="No hay licencias pendientes. ¡Todo al día!" />
								) : (
									<ul className="flex flex-col gap-2">
										<AnimatePresence initial={false}>
											{licencias.map((l) => {
												const Icono = ICONO_LIC[l.tipo] ?? CalendarClock;
												const desde = enDias(l.desde);
												return (
													<motion.li
														key={l.id}
														layout
														initial={{ opacity: 0, y: 10 }}
														animate={{ opacity: 1, y: 0 }}
														exit={{ opacity: 0, x: 60, height: 0, marginTop: 0, paddingTop: 0, paddingBottom: 0, transition: { duration: 0.28 } }}
														className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-3"
													>
														<div className="flex items-center gap-3">
															<Avatar name={l.nombre} />
															<div className="min-w-0 flex-1">
																<p className="truncate text-sm font-semibold text-slate-900">{l.nombre}</p>
																<p className="flex items-center gap-1 truncate text-xs text-slate-600">
																	<Icono className="size-3.5 shrink-0" />
																	{l.tipo} · desde {fechaCorta(desde)} · {plural(l.dias, "día", "días")}
																</p>
															</div>
														</div>
														<div className="mt-2.5 flex gap-2">
															<motion.button
																type="button"
																whileTap={{ scale: 0.95 }}
																onClick={() => resolverLicencia(l, true)}
																aria-label={`Aprobar licencia de ${l.nombre}`}
																className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-sm font-semibold text-white transition hover:bg-emerald-700"
															>
																<Check className="size-4" /> Aprobar
															</motion.button>
															<motion.button
																type="button"
																whileTap={{ scale: 0.95 }}
																onClick={() => resolverLicencia(l, false)}
																aria-label={`Rechazar licencia de ${l.nombre}`}
																className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
															>
																<X className="size-4" /> Rechazar
															</motion.button>
														</div>
													</motion.li>
												);
											})}
										</AnimatePresence>
									</ul>
								)}
							</Card>
						</Bloque>
					)}

					{mostrarRrhh && (
						<Bloque key="cumples">
							<Card index={7}>
								<CardTitle icon={Cake} tone="amber">
									Cumpleaños y aniversarios
								</CardTitle>
								<ul className="flex flex-col gap-2">
									{celebraciones.map((c, i) => {
										const esHoy = c.dia === hoyNum;
										return (
											<motion.li
												key={c.nombre}
												initial={{ opacity: 0, y: 10 }}
												animate={{ opacity: 1, y: 0 }}
												transition={{ delay: 0.25 + i * 0.06 }}
												className={cn(
													"flex items-center gap-3 rounded-2xl px-3 py-2.5 transition hover:-translate-y-0.5",
													esHoy ? "bg-gradient-to-r from-amber-100 to-rose-50 ring-1 ring-amber-200" : "bg-slate-50",
												)}
											>
												<Avatar name={c.nombre} />
												<div className="min-w-0 flex-1">
													<p className="truncate text-sm font-semibold text-slate-900">{c.nombre}</p>
													<p className="truncate text-xs text-slate-600">
														{c.detalle} · {esHoy ? "hoy" : `el ${c.dia}`}
													</p>
												</div>
												<motion.span
													aria-hidden="true"
													className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", c.tipo === "cumple" ? "bg-amber-100 text-amber-700" : "bg-[#E6F5F7] text-[#07808E]")}
													animate={{ rotate: [0, -14, 12, -8, 6, 0], scale: esHoy ? [1, 1.15, 1] : 1 }}
													transition={{ duration: 0.9, repeat: Number.POSITIVE_INFINITY, repeatDelay: esHoy ? 1.2 : 3 + i, ease: "easeInOut" }}
												>
													{c.tipo === "cumple" ? <Gift className="size-5" /> : <Sparkles className="size-5" />}
												</motion.span>
											</motion.li>
										);
									})}
								</ul>
							</Card>
						</Bloque>
					)}

					{mostrarRrhh && (
						<Bloque key="recibos">
							<Card index={8}>
								<CardTitle icon={FileText} tone="blue">
									Recibos del mes
								</CardTitle>
								<div className="flex items-center gap-5">
									<div className="relative size-28 shrink-0">
										<svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
											<circle cx="50" cy="50" r={R} fill="none" stroke="#E2E8F0" strokeWidth="10" />
											<motion.circle
												cx="50"
												cy="50"
												r={R}
												fill="none"
												stroke={pctRecibos === 100 ? "#10B981" : "#2563EB"}
												strokeWidth="10"
												strokeLinecap="round"
												strokeDasharray={C}
												initial={{ strokeDashoffset: C }}
												animate={{ strokeDashoffset: C * (1 - recibos / totalRecibos) }}
												transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
											/>
										</svg>
										<span className="absolute inset-0 flex flex-col items-center justify-center">
											<span className="text-2xl font-bold tabular-nums text-slate-900">{pctRecibos}%</span>
											<span className="text-[11px] font-medium text-slate-600">emitidos</span>
										</span>
									</div>
									<div className="flex min-w-0 flex-1 flex-col gap-2">
										<p className="text-sm text-slate-700" aria-live="polite">
											<span className="text-lg font-bold tabular-nums text-slate-900">{recibos}</span> de {totalRecibos} recibos emitidos
										</p>
										<div>
											<div className="mb-1 flex justify-between text-xs text-slate-600">
												<span>Firmados por el equipo</span>
												<span className="font-semibold tabular-nums">7/{totalRecibos}</span>
											</div>
											<Progress value={(7 / totalRecibos) * 100} tone="violet" />
										</div>
									</div>
								</div>
								<AnimatePresence mode="wait" initial={false}>
									{recibos < totalRecibos ? (
										<motion.button
											key="emitir"
											type="button"
											initial={{ opacity: 0, y: 6 }}
											animate={{ opacity: 1, y: 0 }}
											exit={{ opacity: 0, y: -6 }}
											whileTap={{ scale: 0.97 }}
											disabled={emitiendo}
											onClick={() => setEmitiendo(true)}
											className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-[#09A4B5] to-[#07707C] px-4 text-sm font-semibold text-white shadow-lg shadow-[#09A4B5]/25 transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-wait disabled:opacity-80"
										>
											<FileText className={cn("size-[18px]", emitiendo && "animate-pulse")} />
											{emitiendo ? "Emitiendo…" : `Emitir ${plural(totalRecibos - recibos, "pendiente", "pendientes")}`}
										</motion.button>
									) : (
										<motion.p
											key="listo"
											initial={{ opacity: 0, scale: 0.95 }}
											animate={{ opacity: 1, scale: 1 }}
											className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-emerald-50 px-3 py-2.5 text-sm font-semibold text-emerald-800"
										>
											<Check className="size-4" /> Todos los recibos están emitidos
										</motion.p>
									)}
								</AnimatePresence>
							</Card>
						</Bloque>
					)}
				</AnimatePresence>
			</motion.div>
		</div>
	);
}
