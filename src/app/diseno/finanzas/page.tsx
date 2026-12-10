"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
	ArrowDownRight,
	ArrowUpRight,
	BarChart3,
	Briefcase,
	Check,
	Clock,
	HandCoins,
	PieChart,
	Plus,
	Receipt,
	TrendingDown,
	TrendingUp,
	Wallet,
	X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { BotonFiltros, type ColumnaTabla, FiltrosActivos, TablaDatos } from "@/components/nuevo/TablaDatos";
import { btn, Card, CardTitle, Chip, CountUp, Drawer, EmptyState, PageHeader, SearchInput, StatCard, Tabs } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { BASE_PERIODO, CATEGORIAS, meses, MOVIMIENTOS, type Movimiento, type Periodo, SALDO_INICIAL, type Tipo, toneCategoria } from "./datos";

const pesos = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
const ars = (n: number) => pesos.format(n);
const millones = (n: number) => `$${(n / 1_000_000).toLocaleString("es-AR", { maximumFractionDigits: 1 })} M`;
const fechaCorta = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("es-AR", { day: "2-digit", month: "short" });

// Colores reales (hex) para el SVG de la dona, en el mismo orden de tonos del kit.
const HEX: Record<string, string> = { violet: "#7C3AED", amber: "#F59E0B", rose: "#E11D48", blue: "#2563EB", slate: "#64748B", emerald: "#10B981", teal: "#09A4B5" };

type FiltroTipo = "todos" | Tipo;

const diasDesde = (iso: string) => Math.floor((Date.now() - new Date(`${iso}T12:00:00`).getTime()) / 86_400_000);
const RANGOS_FECHA = [
	{ value: "7", label: "Últimos 7 días", dias: 7 },
	{ value: "15", label: "Últimos 15 días", dias: 15 },
	{ value: "30", label: "Últimos 30 días", dias: 30 },
] as const;
const RANGOS_MONTO = [
	{ value: "chico", label: "Hasta $100.000", test: (n: number) => n <= 100_000 },
	{ value: "medio", label: "$100.000 a $1.000.000", test: (n: number) => n > 100_000 && n <= 1_000_000 },
	{ value: "grande", label: "Más de $1.000.000", test: (n: number) => n > 1_000_000 },
] as const;
type RangoFecha = (typeof RANGOS_FECHA)[number]["value"];
type RangoMonto = (typeof RANGOS_MONTO)[number]["value"];

function columnasMovimientos(nuevoId: number | null): ColumnaTabla<Movimiento>[] {
	return [
		{ id: "fecha", label: "Fecha", orden: (m) => m.fecha, className: "w-[1%] whitespace-nowrap", render: (m) => <span className="tabular-nums text-slate-600">{fechaCorta(m.fecha)}</span> },
		{
			id: "descripcion",
			label: "Descripción",
			fija: true,
			orden: (m) => m.descripcion,
			className: "min-w-[240px]",
			render: (m) => (
				<span className="flex items-center gap-2.5 font-medium text-slate-900">
					<span className={cn("flex size-8 shrink-0 items-center justify-center rounded-xl", m.tipo === "ingreso" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700")}>
						{m.tipo === "ingreso" ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />}
					</span>
					{m.descripcion}
					{m.id === nuevoId && <Chip tone="teal">Recién cargado</Chip>}
				</span>
			),
		},
		{ id: "categoria", label: "Categoría", orden: (m) => m.categoria, className: "whitespace-nowrap", render: (m) => <Chip tone={toneCategoria(m.categoria)}>{m.categoria}</Chip> },
		{ id: "tipo", label: "Tipo", oculta: true, orden: (m) => m.tipo, className: "whitespace-nowrap", render: (m) => <span className="text-slate-600">{m.tipo === "ingreso" ? "Ingreso" : "Egreso"}</span> },
		{ id: "antiguedad", label: "Hace", oculta: true, orden: (m) => diasDesde(m.fecha), className: "whitespace-nowrap", render: (m) => { const d = diasDesde(m.fecha); return <span className="text-slate-600">{d === 0 ? "Hoy" : d === 1 ? "Ayer" : `${d} días`}</span>; } },
		{
			id: "monto",
			label: "Monto",
			fija: true,
			align: "right",
			orden: (m) => (m.tipo === "ingreso" ? m.monto : -m.monto),
			className: "w-[1%] whitespace-nowrap",
			render: (m) => (
				<span className={cn("font-bold tabular-nums", m.tipo === "ingreso" ? "text-emerald-700" : "text-rose-700")}>
					{m.tipo === "ingreso" ? "+" : "−"} {ars(m.monto)}
				</span>
			),
		},
	];
}

// ── Gráfico de barras ──────────────────────────────────────────────

function Barras({ datos }: { datos: { label: string; ingresos: number; egresos: number }[] }) {
	const max = Math.max(...datos.flatMap((d) => [d.ingresos, d.egresos]), 1);
	return (
		<div>
			<div className="flex h-56 items-end gap-2 sm:gap-4" role="img" aria-label="Ingresos y egresos de los últimos 6 meses">
				{datos.map((d, i) => (
					<div key={d.label} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
						<div className="relative flex h-full w-full items-end justify-center gap-1">
							{(["ingresos", "egresos"] as const).map((k, j) => (
								<motion.div
									key={k}
									className={cn("w-full max-w-7 rounded-t-lg", k === "ingresos" ? "bg-gradient-to-t from-[#07808E] to-[#09A4B5]" : "bg-gradient-to-t from-rose-500 to-rose-400")}
									initial={{ height: 0 }}
									animate={{ height: `${(d[k] / max) * 100}%` }}
									transition={{ type: "spring", stiffness: 120, damping: 18, delay: i * 0.07 + j * 0.04 }}
									title={`${k === "ingresos" ? "Ingresos" : "Egresos"}: ${ars(d[k])}`}
								/>
							))}
							<span className="pointer-events-none absolute -top-7 whitespace-nowrap rounded-lg bg-slate-900 px-2 py-1 text-[11px] font-semibold text-white opacity-0 transition group-hover:opacity-100">
								{millones(d.ingresos - d.egresos)}
							</span>
						</div>
						<span className={cn("text-xs font-semibold capitalize", i === datos.length - 1 ? "text-[#07707C]" : "text-slate-500")}>{d.label}</span>
					</div>
				))}
			</div>
			<div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-600">
				<span className="flex items-center gap-2"><span className="size-3 rounded bg-[#09A4B5]" /> Ingresos</span>
				<span className="flex items-center gap-2"><span className="size-3 rounded bg-rose-500" /> Egresos</span>
			</div>
		</div>
	);
}

// ── Dona de gastos ─────────────────────────────────────────────────

function Dona({ partes }: { partes: { nombre: string; monto: number; tone: string }[] }) {
	const total = partes.reduce((a, p) => a + p.monto, 0) || 1;
	const r = 60;
	const C = 2 * Math.PI * r;
	let acum = 0;
	return (
		<div className="flex flex-col items-center gap-5 sm:flex-row lg:flex-col xl:flex-row">
			<div className="relative size-44 shrink-0">
				<svg viewBox="0 0 160 160" className="size-full -rotate-90" role="img" aria-label="Gastos por categoría">
					<circle cx="80" cy="80" r={r} fill="none" stroke="#F1F5F9" strokeWidth="22" />
					{partes.map((p, i) => {
						const largo = (p.monto / total) * C;
						const offset = -acum;
						acum += largo;
						return (
							<motion.circle
								key={p.nombre}
								cx="80"
								cy="80"
								r={r}
								fill="none"
								stroke={HEX[p.tone]}
								strokeWidth="22"
								initial={{ strokeDasharray: `0 ${C}`, strokeDashoffset: offset }}
								animate={{ strokeDasharray: `${Math.max(0, largo - 2)} ${C}`, strokeDashoffset: offset }}
								transition={{ duration: 0.9, delay: 0.2 + i * 0.12, ease: [0.22, 1, 0.36, 1] }}
							/>
						);
					})}
				</svg>
				<div className="absolute inset-0 flex flex-col items-center justify-center text-center">
					<span className="text-xs font-medium text-slate-500">Total</span>
					<span className="text-lg font-bold tabular-nums text-slate-900">{millones(total)}</span>
				</div>
			</div>
			<ul className="grid w-full gap-2">
				{partes.map((p, i) => (
					<motion.li key={p.nombre} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.06 }} className="flex items-center gap-2.5 text-sm">
						<span className="size-3 shrink-0 rounded-full" style={{ background: HEX[p.tone] }} />
						<span className="flex-1 text-slate-700">{p.nombre}</span>
						<span className="font-semibold tabular-nums text-slate-900">{Math.round((p.monto / total) * 100)}%</span>
					</motion.li>
				))}
			</ul>
		</div>
	);
}

// ── Formulario ─────────────────────────────────────────────────────

function FormMovimiento({ onSave, onClose }: { onSave: (m: Omit<Movimiento, "id">) => void; onClose: () => void }) {
	const [tipo, setTipo] = useState<Tipo>("ingreso");
	const [monto, setMonto] = useState("");
	const [categoria, setCategoria] = useState(CATEGORIAS.ingreso[0].nombre);
	const [descripcion, setDescripcion] = useState("");
	const [fecha, setFecha] = useState(() => new Date().toISOString().slice(0, 10));
	const valor = Number(monto.replace(/\./g, "").replace(",", "."));
	const valido = valor > 0 && descripcion.trim().length > 1;
	const campo = "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition focus:border-[#09A4B5] focus:ring-4 focus:ring-[#09A4B5]/15";

	return (
		<form
			className="flex flex-col gap-5"
			onSubmit={(e) => {
				e.preventDefault();
				if (valido) onSave({ tipo, monto: valor, categoria, descripcion: descripcion.trim(), fecha });
			}}
		>
			<div className="flex items-center justify-between">
				<h2 className="text-xl font-bold tracking-tight text-slate-900">Registrar movimiento</h2>
				<button type="button" onClick={onClose} aria-label="Cerrar" className={btn.icon}><X className="size-5" /></button>
			</div>

			<div role="group" aria-label="Tipo de movimiento" className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1">
				{(["ingreso", "egreso"] as const).map((t) => (
					<button
						key={t}
						type="button"
						aria-pressed={tipo === t}
						onClick={() => {
							setTipo(t);
							setCategoria(CATEGORIAS[t][0].nombre);
						}}
						className={cn("relative flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold", tipo === t ? (t === "ingreso" ? "text-emerald-800" : "text-rose-800") : "text-slate-600")}
					>
						{tipo === t && <motion.span layoutId="tipo-mov" className="absolute inset-0 rounded-xl bg-white shadow-sm" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
						<span className="relative flex items-center gap-2">
							{t === "ingreso" ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />}
							{t === "ingreso" ? "Ingreso" : "Egreso"}
						</span>
					</button>
				))}
			</div>

			<label className="grid gap-1.5 text-sm font-semibold text-slate-700">
				Monto
				<div className="relative">
					<span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500">$</span>
					<input inputMode="decimal" required value={monto} onChange={(e) => setMonto(e.target.value.replace(/[^\d.,]/g, ""))} placeholder="0" className={cn(campo, "pl-7 text-lg font-bold tabular-nums")} />
				</div>
			</label>
			<label className="grid gap-1.5 text-sm font-semibold text-slate-700">
				Categoría
				<select value={categoria} onChange={(e) => setCategoria(e.target.value)} className={campo}>
					{CATEGORIAS[tipo].map((c) => <option key={c.nombre}>{c.nombre}</option>)}
				</select>
			</label>
			<label className="grid gap-1.5 text-sm font-semibold text-slate-700">
				Descripción
				<input required value={descripcion} onChange={(e) => setDescripcion(e.target.value)} placeholder="Ej.: Honorarios Gómez c/ Aseguradora" className={campo} />
			</label>
			<label className="grid gap-1.5 text-sm font-semibold text-slate-700">
				Fecha
				<input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className={campo} />
			</label>

			<AnimatePresence>
				{valor > 0 && (
					<motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className={cn("rounded-2xl px-4 py-3 text-sm font-semibold", tipo === "ingreso" ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800")}>
						{tipo === "ingreso" ? "Entran" : "Salen"} {ars(valor)} de la caja.
					</motion.p>
				)}
			</AnimatePresence>

			<div className="flex gap-2">
				<button type="button" onClick={onClose} className={cn(btn.secondary, "flex-1")}>Cancelar</button>
				<button type="submit" disabled={!valido} className={cn(btn.primary, "flex-1 disabled:pointer-events-none disabled:opacity-50")}>
					<Check className="size-4" /> Guardar
				</button>
			</div>
		</form>
	);
}

// ── Página ─────────────────────────────────────────────────────────

export default function FinanzasPage() {
	const [periodo, setPeriodo] = useState<Periodo>("mes");
	const [movs, setMovs] = useState<Movimiento[]>(MOVIMIENTOS);
	const [filtro, setFiltro] = useState<FiltroTipo>("todos");
	const [cats, setCats] = useState<string[]>([]);
	const [rangoFecha, setRangoFecha] = useState<RangoFecha[]>([]);
	const [rangoMonto, setRangoMonto] = useState<RangoMonto[]>([]);
	const [q, setQ] = useState("");
	const [abierto, setAbierto] = useState(false);
	const [nuevoId, setNuevoId] = useState<number | null>(null);

	const suma = (t: Tipo, c?: string) => movs.filter((m) => m.tipo === t && (!c || m.categoria === c)).reduce((a, m) => a + m.monto, 0);
	const ingMes = suma("ingreso");
	const egrMes = suma("egreso");
	const base = BASE_PERIODO[periodo];
	const ingresos = base.ingresos + ingMes;
	const egresos = base.egresos + egrMes;
	const saldo = SALDO_INICIAL + ingMes - egrMes;
	const honorarios = Math.round(base.ingresos * 0.86) + suma("ingreso", "Honorarios");
	const aportes = base.aportes + suma("ingreso", "Aportes");

	const barras = useMemo(() => {
		const m = meses();
		m[m.length - 1] = { ...m[m.length - 1], ingresos: ingMes, egresos: egrMes };
		return m;
	}, [ingMes, egrMes]);

	const partes = CATEGORIAS.egreso.map((c) => ({ nombre: c.nombre, tone: c.tone as string, monto: movs.filter((m) => m.tipo === "egreso" && m.categoria === c.nombre).reduce((a, m) => a + m.monto, 0) })).filter((p) => p.monto > 0);

	const lista = useMemo(() => {
		const t = q.trim().toLowerCase();
		const dias = RANGOS_FECHA.find((r) => r.value === rangoFecha[0])?.dias;
		return movs
			.filter(
				(m) =>
					(filtro === "todos" || m.tipo === filtro) &&
					(cats.length === 0 || cats.includes(m.categoria)) &&
					(!t || `${m.descripcion} ${m.categoria}`.toLowerCase().includes(t)) &&
					(dias === undefined || diasDesde(m.fecha) < dias) &&
					(rangoMonto.length === 0 || RANGOS_MONTO.some((r) => rangoMonto.includes(r.value) && r.test(m.monto))),
			)
			.sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id);
	}, [movs, filtro, cats, q, rangoFecha, rangoMonto]);

	const categoriasVisibles = filtro === "todos" ? [...CATEGORIAS.ingreso, ...CATEGORIAS.egreso] : CATEGORIAS[filtro];
	const columnas = useMemo(() => columnasMovimientos(nuevoId), [nuevoId]);
	const totalLista = lista.reduce((a, m) => a + (m.tipo === "ingreso" ? m.monto : -m.monto), 0);

	const limpiar = () => {
		setFiltro("todos");
		setCats([]);
		setQ("");
		setRangoFecha([]);
		setRangoMonto([]);
	};
	const chips = [
		...(q.trim() ? [{ id: "q", label: `“${q.trim()}”`, quitar: () => setQ("") }] : []),
		...(filtro !== "todos" ? [{ id: "tipo", label: filtro === "ingreso" ? "Solo ingresos" : "Solo egresos", quitar: () => setFiltro("todos") }] : []),
		...cats.map((c) => ({ id: `c-${c}`, label: c, quitar: () => setCats(cats.filter((x) => x !== c)) })),
		...rangoFecha.map((r) => ({ id: `f-${r}`, label: RANGOS_FECHA.find((x) => x.value === r)?.label ?? r, quitar: () => setRangoFecha([]) })),
		...rangoMonto.map((r) => ({ id: `m-${r}`, label: RANGOS_MONTO.find((x) => x.value === r)?.label ?? r, quitar: () => setRangoMonto(rangoMonto.filter((x) => x !== r)) })),
	];

	return (
		<div className="flex flex-col gap-6">
			<PageHeader
				icon={Wallet}
				tone="teal"
				title="Finanzas"
				description="La caja del estudio: lo que entra, lo que sale y lo que falta cobrar."
				actions={
					<>
						<Tabs<Periodo> value={periodo} onChange={setPeriodo} options={[{ value: "mes", label: "Este mes" }, { value: "trimestre", label: "Trimestre" }, { value: "anio", label: "Año" }]} />
						<button type="button" className={btn.primary} onClick={() => setAbierto(true)}>
							<Plus className="size-4" /> Registrar movimiento
						</button>
					</>
				}
			/>

			<motion.section
				initial={{ opacity: 0, y: 16, scale: 0.98 }}
				animate={{ opacity: 1, y: 0, scale: 1 }}
				transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
				className="relative overflow-hidden rounded-3xl bg-[#0B6E7A] p-6 text-white shadow-xl shadow-[#0B6E7A]/25 md:p-8"
			>
				<motion.span aria-hidden className="absolute -right-16 -top-20 size-64 rounded-full bg-white/10" animate={{ scale: [1, 1.06, 1] }} transition={{ duration: 6, repeat: Infinity }} />
				<span aria-hidden className="absolute -bottom-24 right-24 size-56 rounded-full bg-[#09A4B5]/40" />
				<span aria-hidden className="absolute -left-10 bottom-0 size-32 rounded-full bg-white/5" />
				<div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
					<div>
						<p className="flex items-center gap-2 text-sm font-semibold text-white/85"><Wallet className="size-4" /> Saldo de caja</p>
						<p className="mt-2 text-4xl font-bold tabular-nums tracking-tight md:text-5xl">
							<CountUp value={saldo} format={ars} />
						</p>
						<span className="mt-3 inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-sm font-semibold">
							<ArrowUpRight className="size-4" /> +{base.variacion}% vs. período anterior
						</span>
					</div>
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						<div className="rounded-2xl bg-white/10 px-4 py-3 backdrop-blur">
							<p className="flex items-center gap-1.5 text-sm text-white/85"><ArrowUpRight className="size-4 text-emerald-300" /> Ingresos del período</p>
							<p className="text-2xl font-bold tabular-nums"><CountUp key={`i-${periodo}`} value={ingresos} format={ars} /></p>
						</div>
						<div className="rounded-2xl bg-white/10 px-4 py-3 backdrop-blur">
							<p className="flex items-center gap-1.5 text-sm text-white/85"><ArrowDownRight className="size-4 text-rose-300" /> Egresos del período</p>
							<p className="text-2xl font-bold tabular-nums"><CountUp key={`e-${periodo}`} value={egresos} format={ars} /></p>
						</div>
					</div>
				</div>
			</motion.section>

			<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
				<StatCard index={1} label="Honorarios cobrados" value={honorarios} format={ars} icon={Briefcase} tone="emerald" />
				<StatCard index={2} label="Gastos operativos" value={egresos} format={ars} icon={Receipt} tone="rose" />
				<StatCard index={3} label="Por cobrar" value={base.porCobrar} format={ars} icon={Clock} tone="amber" hint="Acuerdos y cuotas pendientes" />
				<StatCard index={4} label="Aportes" value={aportes} format={ars} icon={HandCoins} tone="violet" />
			</div>

			<div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
				<Card index={5} className="lg:col-span-3">
					<CardTitle icon={BarChart3} tone="teal" action={<Chip tone="teal">Últimos 6 meses</Chip>}>Ingresos vs. egresos</CardTitle>
					<Barras datos={barras} />
				</Card>
				<Card index={6} className="lg:col-span-2">
					<CardTitle icon={PieChart} tone="rose">Gastos por categoría</CardTitle>
					{partes.length ? <Dona partes={partes} /> : <EmptyState text="Todavía no hay gastos cargados." />}
				</Card>
			</div>

			<Card index={7} className="flex flex-col gap-4">
				<CardTitle
					icon={Receipt}
					tone="blue"
					action={
						<span className="text-sm text-slate-600">
							{lista.length} movimientos · saldo{" "}
							<b className={cn("tabular-nums", totalLista >= 0 ? "text-emerald-700" : "text-rose-700")}>
								{totalLista >= 0 ? "+" : "−"} {ars(Math.abs(totalLista))}
							</b>
						</span>
					}
				>
					Movimientos
				</CardTitle>
				<TablaDatos
					id="finanzas-movimientos"
					columnas={columnas}
					filas={lista}
					clave={(m) => m.id}
					porPagina={10}
					vacio="No hay movimientos con esos filtros."
					herramientas={
						<>
							<SearchInput value={q} onChange={setQ} placeholder="Buscá un movimiento" className="w-full sm:w-64" />
							<div className="ml-auto flex flex-wrap items-center gap-2">
								<Tabs<FiltroTipo>
									value={filtro}
									onChange={(v) => {
										setFiltro(v);
										setCats((cs) => (v === "todos" ? cs : cs.filter((c) => CATEGORIAS[v].some((x) => x.nombre === c))));
									}}
									options={[
										{ value: "todos", label: "Todos", count: movs.length },
										{ value: "ingreso", label: "Ingresos", count: movs.filter((m) => m.tipo === "ingreso").length },
										{ value: "egreso", label: "Egresos", count: movs.filter((m) => m.tipo === "egreso").length },
									]}
								/>
								<BotonFiltros
									onLimpiar={() => {
										setCats([]);
										setRangoFecha([]);
										setRangoMonto([]);
									}}
									grupos={[
										{
											id: "categoria",
											label: "Categoría",
											opciones: categoriasVisibles.map((c) => ({ value: c.nombre, label: c.nombre, hint: movs.filter((m) => m.categoria === c.nombre).length })),
											valor: cats,
											onChange: setCats,
										},
										{ id: "fecha", label: "Fecha", multiple: false, todos: "Cualquier fecha", opciones: RANGOS_FECHA.map((r) => ({ value: r.value, label: r.label })), valor: rangoFecha, onChange: (v) => setRangoFecha(v as RangoFecha[]) },
										{ id: "monto", label: "Monto", opciones: RANGOS_MONTO.map((r) => ({ value: r.value, label: r.label })), valor: rangoMonto, onChange: (v) => setRangoMonto(v as RangoMonto[]) },
									]}
								/>
							</div>
						</>
					}
					activos={<FiltrosActivos chips={chips} onLimpiar={limpiar} />}
				/>
			</Card>

			<Drawer open={abierto} onClose={() => setAbierto(false)} title="Registrar movimiento">
				<FormMovimiento
					onClose={() => setAbierto(false)}
					onSave={(m) => {
						const id = Math.max(0, ...movs.map((x) => x.id)) + 1;
						setMovs((prev) => [{ ...m, id }, ...prev]);
						setNuevoId(id);
						setFiltro("todos");
						setCats([]);
						setQ("");
						setAbierto(false);
						toast.success(`${m.tipo === "ingreso" ? "Ingreso" : "Egreso"} de ${ars(m.monto)} registrado`);
					}}
				/>
			</Drawer>
		</div>
	);
}
