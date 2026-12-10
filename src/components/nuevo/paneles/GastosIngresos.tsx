"use client";

/**
 * Gastos e ingresos (panel Contable y RR.HH.): resumen por categoría,
 * últimos movimientos y carga rápida. Datos de ejemplo, nada se guarda.
 */
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Plus, Wallet } from "lucide-react";
import Link from "next/link";
import type React from "react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { type ColumnaTabla, TablaDatos } from "@/components/nuevo/TablaDatos";
import { Card, CardTitle, Chip, Tabs, type Tone, TONES, useTo } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";

const plata = (n: number) =>
	new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(n);

type Tipo = "ingreso" | "egreso";
interface Mov {
	id: number;
	tipo: Tipo;
	categoria: string;
	detalle: string;
	monto: number;
	dias: number; // hace cuántos días
}

const CATEGORIAS: Record<Tipo, { nombre: string; tone: Tone }[]> = {
	ingreso: [
		{ nombre: "Honorarios", tone: "emerald" },
		{ nombre: "Cuota litis", tone: "teal" },
		{ nombre: "Consultas", tone: "blue" },
		{ nombre: "Otros ingresos", tone: "slate" },
	],
	egreso: [
		{ nombre: "Sueldos", tone: "rose" },
		{ nombre: "Alquiler y servicios", tone: "amber" },
		{ nombre: "Publicidad", tone: "violet" },
		{ nombre: "Gastos de causas", tone: "blue" },
		{ nombre: "Otros gastos", tone: "slate" },
	],
};

const INICIALES: Mov[] = [
	{ id: 1, tipo: "ingreso", categoria: "Honorarios", detalle: "Gómez c/ Aseguradora · acuerdo", monto: 2_850_000, dias: 0 },
	{ id: 2, tipo: "egreso", categoria: "Publicidad", detalle: "Pauta Meta · diciembre", monto: 640_000, dias: 0 },
	{ id: 3, tipo: "ingreso", categoria: "Cuota litis", detalle: "Molina c/ Empleador", monto: 1_420_000, dias: 1 },
	{ id: 4, tipo: "egreso", categoria: "Gastos de causas", detalle: "Tasa de justicia · Ferreyra", monto: 96_500, dias: 1 },
	{ id: 5, tipo: "ingreso", categoria: "Consultas", detalle: "8 consultas pagas", monto: 240_000, dias: 2 },
	{ id: 6, tipo: "egreso", categoria: "Alquiler y servicios", detalle: "Alquiler oficina", monto: 1_150_000, dias: 3 },
	{ id: 7, tipo: "egreso", categoria: "Sueldos", detalle: "Anticipo quincena", monto: 2_300_000, dias: 4 },
	{ id: 8, tipo: "ingreso", categoria: "Honorarios", detalle: "Suárez c/ ART · regulación", monto: 3_100_000, dias: 5 },
	{ id: 9, tipo: "ingreso", categoria: "Otros ingresos", detalle: "Reintegro de gastos", monto: 180_000, dias: 6 },
	{ id: 10, tipo: "egreso", categoria: "Otros gastos", detalle: "Librería y papelería", monto: 58_000, dias: 7 },
];

const cuando = (d: number) => (d === 0 ? "Hoy" : d === 1 ? "Ayer" : `Hace ${d} días`);

const COLUMNAS_MOV: ColumnaTabla<Mov>[] = [
	{
		id: "detalle",
		label: "Detalle",
		fija: true,
		orden: (m) => m.detalle,
		className: "min-w-[200px]",
		render: (m) => (
			<span className="flex items-center gap-2.5">
				<span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", m.tipo === "ingreso" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700")}>
					{m.tipo === "ingreso" ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
				</span>
				<span className="font-semibold text-slate-900">{m.detalle}</span>
			</span>
		),
	},
	{
		id: "categoria",
		label: "Categoría",
		orden: (m) => m.categoria,
		className: "whitespace-nowrap",
		render: (m) => <Chip tone={CATEGORIAS[m.tipo].find((c) => c.nombre === m.categoria)?.tone ?? "slate"}>{m.categoria}</Chip>,
	},
	{ id: "cuando", label: "Cuándo", orden: (m) => m.dias, className: "whitespace-nowrap", render: (m) => <span className="text-slate-600">{cuando(m.dias)}</span> },
	{ id: "tipo", label: "Tipo", oculta: true, orden: (m) => m.tipo, className: "whitespace-nowrap", render: (m) => (m.tipo === "ingreso" ? "Ingreso" : "Gasto") },
	{
		id: "monto",
		label: "Monto",
		fija: true,
		align: "right",
		orden: (m) => (m.tipo === "ingreso" ? m.monto : -m.monto),
		className: "w-[1%] whitespace-nowrap",
		render: (m) => (
			<span className={cn("font-bold tabular-nums", m.tipo === "ingreso" ? "text-emerald-700" : "text-rose-700")}>
				{m.tipo === "ingreso" ? "+" : "−"}
				{plata(m.monto)}
			</span>
		),
	},
];

export default function GastosIngresos({ index = 0 }: { index?: number }) {
	const to = useTo();
	const [movs, setMovs] = useState<Mov[]>(INICIALES);
	const [filtro, setFiltro] = useState<"todos" | Tipo>("todos");
	const [cargando, setCargando] = useState(false);
	const [nuevo, setNuevo] = useState({ tipo: "egreso" as Tipo, categoria: "Otros gastos", detalle: "", monto: "" });

	const totales = useMemo(() => {
		const ing = movs.filter((m) => m.tipo === "ingreso").reduce((a, m) => a + m.monto, 0);
		const egr = movs.filter((m) => m.tipo === "egreso").reduce((a, m) => a + m.monto, 0);
		return { ing, egr, neto: ing - egr };
	}, [movs]);

	const porCategoria = (tipo: Tipo) => {
		const total = movs.filter((m) => m.tipo === tipo).reduce((a, m) => a + m.monto, 0) || 1;
		return CATEGORIAS[tipo]
			.map((c) => {
				const monto = movs.filter((m) => m.tipo === tipo && m.categoria === c.nombre).reduce((a, m) => a + m.monto, 0);
				return { ...c, monto, pct: (monto / total) * 100 };
			})
			.filter((c) => c.monto > 0)
			.sort((a, b) => b.monto - a.monto);
	};

	const lista = movs.filter((m) => filtro === "todos" || m.tipo === filtro).slice(0, 7);
	const maxBarra = Math.max(totales.ing, totales.egr, 1);

	const guardar = (e: React.FormEvent) => {
		e.preventDefault();
		const monto = Number(nuevo.monto.replace(/\D/g, ""));
		if (!monto || !nuevo.detalle.trim()) return;
		setMovs((m) => [{ id: Date.now(), tipo: nuevo.tipo, categoria: nuevo.categoria, detalle: nuevo.detalle.trim(), monto, dias: 0 }, ...m]);
		setNuevo((n) => ({ ...n, detalle: "", monto: "" }));
		setCargando(false);
		toast.success(nuevo.tipo === "ingreso" ? "Ingreso registrado" : "Gasto registrado", { description: "Vista previa: no se guardó en el sistema." });
	};

	const inputCls = "h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#09A4B5] focus:ring-4 focus:ring-[#09A4B5]/15";

	return (
		<Card index={index}>
			<CardTitle
				icon={Wallet}
				tone="emerald"
				action={
					<div className="flex items-center gap-2">
						<button
							type="button"
							onClick={() => setCargando((c) => !c)}
							className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
						>
							<motion.span animate={{ rotate: cargando ? 45 : 0 }} className="flex">
								<Plus className="size-4" />
							</motion.span>
							{cargando ? "Cerrar" : "Cargar"}
						</button>
						<Link href={to("/admin/accounting")} className="hidden items-center gap-1 text-sm font-semibold text-[#07707C] hover:text-[#055A63] sm:inline-flex">
							Ver todo <ArrowRight className="size-3.5" />
						</Link>
					</div>
				}
			>
				Gastos e ingresos
			</CardTitle>

			{/* Carga rápida */}
			<AnimatePresence initial={false}>
				{cargando && (
					<motion.form
						onSubmit={guardar}
						initial={{ opacity: 0, height: 0 }}
						animate={{ opacity: 1, height: "auto" }}
						exit={{ opacity: 0, height: 0 }}
						className="overflow-hidden"
					>
						<div className="mb-4 grid grid-cols-1 gap-3 rounded-2xl bg-slate-50 p-3 sm:grid-cols-2 lg:grid-cols-5">
							<div className="flex gap-1 rounded-xl bg-white p-1 ring-1 ring-slate-200 lg:col-span-1">
								{(["ingreso", "egreso"] as const).map((t) => (
									<button
										key={t}
										type="button"
										onClick={() => setNuevo((n) => ({ ...n, tipo: t, categoria: CATEGORIAS[t][0].nombre }))}
										className={cn(
											"relative h-9 flex-1 rounded-lg text-sm font-semibold",
											nuevo.tipo === t ? (t === "ingreso" ? "text-emerald-800" : "text-rose-800") : "text-slate-500",
										)}
									>
										{nuevo.tipo === t && (
											<motion.span layoutId="gi-tipo" className={cn("absolute inset-0 rounded-lg", t === "ingreso" ? "bg-emerald-100" : "bg-rose-100")} />
										)}
										<span className="relative">{t === "ingreso" ? "Ingreso" : "Gasto"}</span>
									</button>
								))}
							</div>
							<label className="sr-only" htmlFor="gi-cat">Categoría</label>
							<select id="gi-cat" value={nuevo.categoria} onChange={(e) => setNuevo((n) => ({ ...n, categoria: e.target.value }))} className={inputCls}>
								{CATEGORIAS[nuevo.tipo].map((c) => (
									<option key={c.nombre}>{c.nombre}</option>
								))}
							</select>
							<label className="sr-only" htmlFor="gi-det">Detalle</label>
							<input id="gi-det" placeholder="Detalle" value={nuevo.detalle} onChange={(e) => setNuevo((n) => ({ ...n, detalle: e.target.value }))} className={cn(inputCls, "lg:col-span-1")} />
							<label className="sr-only" htmlFor="gi-monto">Monto</label>
							<input id="gi-monto" inputMode="numeric" placeholder="Monto $" value={nuevo.monto} onChange={(e) => setNuevo((n) => ({ ...n, monto: e.target.value }))} className={inputCls} />
							<button type="submit" className="h-11 rounded-xl bg-[#07808E] text-sm font-semibold text-white transition hover:bg-[#066B77]">
								Guardar
							</button>
						</div>
					</motion.form>
				)}
			</AnimatePresence>

			<div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
				{/* Resumen + categorías */}
				<div className="flex flex-col gap-4 lg:col-span-2">
					<div className="flex flex-col gap-2.5 rounded-2xl bg-slate-50 p-4">
						{[
							{ l: "Ingresos", v: totales.ing, c: "bg-emerald-500", t: "text-emerald-700", I: ArrowUpRight },
							{ l: "Gastos", v: totales.egr, c: "bg-rose-500", t: "text-rose-700", I: ArrowDownRight },
						].map((r) => (
							<div key={r.l}>
								<div className="mb-1 flex items-center justify-between text-sm">
									<span className={cn("flex items-center gap-1 font-semibold", r.t)}>
										<r.I className="size-4" /> {r.l}
									</span>
									<motion.span key={r.v} initial={{ scale: 1.15 }} animate={{ scale: 1 }} className="font-bold tabular-nums text-slate-900">
										{plata(r.v)}
									</motion.span>
								</div>
								<div className="h-2.5 overflow-hidden rounded-full bg-slate-200">
									<motion.div className={cn("h-full rounded-full", r.c)} initial={{ width: 0 }} animate={{ width: `${(r.v / maxBarra) * 100}%` }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} />
								</div>
							</div>
						))}
						<div className="mt-1 flex items-center justify-between border-t border-slate-200 pt-2.5 text-sm">
							<span className="font-semibold text-slate-600">Resultado</span>
							<span className={cn("font-bold tabular-nums", totales.neto >= 0 ? "text-emerald-700" : "text-rose-700")}>
								{totales.neto >= 0 ? "+" : "−"}
								{plata(Math.abs(totales.neto))}
							</span>
						</div>
					</div>

					{(["ingreso", "egreso"] as const).map((tipo) => (
						<div key={tipo}>
							<p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{tipo === "ingreso" ? "Ingresos por categoría" : "Gastos por categoría"}</p>
							<div className="flex h-3 overflow-hidden rounded-full bg-slate-100">
								{porCategoria(tipo).map((c, i) => (
									<motion.div
										key={c.nombre}
										title={`${c.nombre}: ${plata(c.monto)}`}
										className={cn("h-full", TONES[c.tone].dot)}
										initial={{ width: 0 }}
										animate={{ width: `${c.pct}%` }}
										transition={{ duration: 0.7, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
									/>
								))}
							</div>
							<ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
								{porCategoria(tipo).map((c) => (
									<li key={c.nombre} className="flex items-center gap-1.5 text-xs text-slate-600">
										<span className={cn("size-2 rounded-full", TONES[c.tone].dot)} />
										{c.nombre} <span className="font-semibold text-slate-800">{Math.round(c.pct)}%</span>
									</li>
								))}
							</ul>
						</div>
					))}
				</div>

				{/* Últimos movimientos */}
				<div className="flex flex-col gap-3 lg:col-span-3">
					<TablaDatos
						id="contable-movimientos"
						columnas={COLUMNAS_MOV}
						filas={lista}
						clave={(m) => m.id}
						paginar={false}
						vacio="No hay movimientos."
						herramientas={
							<Tabs
								value={filtro}
								onChange={setFiltro}
								options={[
									{ value: "todos", label: "Todos" },
									{ value: "ingreso", label: "Ingresos" },
									{ value: "egreso", label: "Gastos" },
								]}
							/>
						}
					/>
				</div>
			</div>
		</Card>
	);
}
