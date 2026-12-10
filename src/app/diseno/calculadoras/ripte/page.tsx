"use client";

import { motion } from "framer-motion";
import { Info, LineChart, Percent, Plus, TriangleAlert } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { BotonFiltros, type ColumnaTabla, FiltrosActivos, TablaDatos } from "@/components/nuevo/TablaDatos";
import { btn, Card, CardTitle, HeroDecor } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import type { RipteMensual } from "@/lib/lrt/calculo";
import { Campo, inputCls, Modal, VolverCalculadoras } from "../comun";
import { ars, MESES, RIPTES } from "../datos";

type Celda = { value: number; percentage: number | null };
type FilaAnio = { year: number; meses: Partial<Record<string, Celda>> };

function agrupar(riptes: RipteMensual[]): FilaAnio[] {
	const map = new Map<number, FilaAnio>();
	for (const r of riptes) {
		const y = Number(r.year);
		if (!map.has(y)) map.set(y, { year: y, meses: {} });
		const p = r.percentage;
		(map.get(y) as FilaAnio).meses[r.month] = { value: Number(r.value), percentage: p == null || p === "" ? null : Number(p) };
	}
	return [...map.values()].sort((a, b) => b.year - a.year);
}

const faltantesDe = (f: FilaAnio | undefined) => MESES.filter((m) => !f?.meses[m]);

function Faltante() {
	return <span className="inline-flex rounded-full bg-orange-50 px-2 py-1 text-xs font-bold text-orange-700 ring-1 ring-inset ring-orange-200">Faltante</span>;
}

function colorPct(p: number) {
	return p > 5 ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : p > 2 ? "bg-amber-50 text-amber-900 ring-amber-200" : "bg-blue-50 text-blue-800 ring-blue-200";
}

/** Una de las dos tablas (valores o porcentajes), con su propio filtro de año como el original. */
function TablaRipte({ id, filas, modo, onCelda }: { id: string; filas: FilaAnio[]; modo: "valor" | "pct"; onCelda: (year: number, month: string) => void }) {
	const [anios, setAnios] = useState<string[]>([]);
	const visibles = anios.length ? filas.filter((f) => anios.includes(String(f.year))) : filas;
	const elegido = anios.length === 1 ? filas.find((f) => String(f.year) === anios[0]) : undefined;
	const faltan = elegido ? faltantesDe(elegido) : [];

	const columnas: ColumnaTabla<FilaAnio>[] = [
		{ id: "anio", label: "Año", fija: true, orden: (f) => f.year, render: (f) => <span className="font-bold tabular-nums text-slate-900">{f.year}</span>, className: "sticky left-0 z-[1] bg-inherit" },
		...MESES.map<ColumnaTabla<FilaAnio>>((m) => ({
			id: m,
			label: m.slice(0, 3),
			align: "center",
			className: "whitespace-nowrap",
			render: (f) => {
				const c = f.meses[m];
				return (
					<button type="button" onClick={() => onCelda(f.year, m)} title={c ? "Editar" : "Cargar"} className="rounded-lg px-1 py-0.5 transition hover:bg-[#F0FAFB]">
						{!c ? (
							<Faltante />
						) : modo === "valor" ? (
							<span className="tabular-nums text-slate-700">{ars(c.value)}</span>
						) : c.percentage == null ? (
							<Faltante />
						) : (
							<span className={cn("inline-flex rounded-full px-2 py-1 text-xs font-semibold tabular-nums ring-1 ring-inset", colorPct(c.percentage))}>{c.percentage.toFixed(2)}%</span>
						)}
					</button>
				);
			},
		})),
	];

	return (
		<TablaDatos
			id={`ripte-${id}`}
			columnas={columnas}
			filas={visibles}
			clave={(f) => f.year}
			porPagina={10}
			herramientas={
				<div className="flex w-full flex-wrap items-center gap-2">
					{faltan.length > 0 && (
						<motion.span initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="inline-flex items-center gap-1.5 rounded-xl bg-orange-50 px-3 py-2 text-sm font-medium text-orange-800">
							<TriangleAlert className="size-4" /> Faltan {faltan.length} meses: {faltan.join(", ")}
						</motion.span>
					)}
					<div className="ml-auto flex items-center gap-2">
						<FiltrosActivos chips={anios.map((a) => ({ id: a, label: `Año ${a}`, quitar: () => setAnios(anios.filter((x) => x !== a)) }))} onLimpiar={() => setAnios([])} />
						<BotonFiltros
							grupos={[{ id: "anio", label: "Año", opciones: filas.map((f) => ({ value: String(f.year), label: String(f.year), hint: faltantesDe(f).length ? `${faltantesDe(f).length} faltan` : undefined })), valor: anios, onChange: setAnios, multiple: false, todos: "Todos los años" }]}
							onLimpiar={() => setAnios([])}
						/>
					</div>
				</div>
			}
		/>
	);
}

export default function RiptePage() {
	const [riptes, setRiptes] = useState<RipteMensual[]>(RIPTES);
	const [abierto, setAbierto] = useState(false);
	const [form, setForm] = useState({ month: "Enero", year: 2026, value: "", percentage: "" });
	const filas = useMemo(() => agrupar(riptes), [riptes]);
	const faltan = faltantesDe(filas.find((f) => f.year === form.year));

	const abrir = (year = 2026, month?: string) => {
		const fila = filas.find((f) => f.year === year);
		const mes = month ?? faltantesDe(fila)[0] ?? "Enero";
		const c = fila?.meses[mes];
		setForm({ month: mes, year, value: c ? String(c.value) : "", percentage: c?.percentage != null ? String(c.percentage) : "" });
		setAbierto(true);
	};
	const cambiarAnio = (year: number) => {
		const f = faltantesDe(filas.find((x) => x.year === year));
		// Como el original: si el mes elegido no está cargado ese año, salta al primer faltante.
		setForm((x) => ({ ...x, year, month: f.length && f.includes(x.month as (typeof MESES)[number]) ? f[0] : x.month }));
	};
	const guardar = (e: React.FormEvent) => {
		e.preventDefault();
		const value = Number.parseFloat(form.value);
		if (Number.isNaN(value)) return;
		const percentage = form.percentage ? Number.parseFloat(form.percentage) : null;
		setRiptes((rs) => {
			const i = rs.findIndex((r) => r.month === form.month && Number(r.year) === form.year);
			if (i >= 0) return rs.map((r, k) => (k === i ? { ...r, value, percentage: percentage ?? r.percentage } : r));
			return [...rs, { id: Math.max(...rs.map((r) => r.id)) + 1, month: form.month, year: form.year, value, percentage }];
		});
		toast.success(`RIPTE de ${form.month} ${form.year} guardado`);
		setAbierto(false);
	};

	return (
		<div className="flex flex-col gap-6">
			<VolverCalculadoras />
			<motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-700 to-[#0B4F7A] p-6 text-white shadow-lg shadow-blue-900/20 md:p-7">
				<HeroDecor icon={LineChart} />
				<div className="relative flex flex-wrap items-end justify-between gap-4">
					<div>
						<h1 className="text-3xl font-bold tracking-tight">RIPTE</h1>
						<p className="mt-1 text-[15px] text-white/80">Remuneración Imponible Promedio de los Trabajadores Estables</p>
					</div>
					<button type="button" onClick={() => abrir()} className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-blue-800 shadow-lg transition hover:-translate-y-0.5">
						<Plus className="size-4" /> Agregar RIPTE
					</button>
				</div>
			</motion.section>

			<Card index={1}>
				<CardTitle icon={LineChart} tone="blue">Valores mensuales</CardTitle>
				<TablaRipte id="valores" filas={filas} modo="valor" onCelda={abrir} />
			</Card>
			<Card index={2}>
				<CardTitle icon={Percent} tone="violet">Variaciones porcentuales</CardTitle>
				<TablaRipte id="porcentajes" filas={filas} modo="pct" onCelda={abrir} />
			</Card>

			<Modal open={abierto} onClose={() => setAbierto(false)} title="Agregar o editar RIPTE" description="Si el mes ya está cargado, se actualiza.">
				<form onSubmit={guardar} className="flex flex-col gap-4">
					{faltan.length > 0 && (
						<div className="rounded-2xl bg-blue-50 p-3 text-sm text-blue-900">
							<p className="flex items-center gap-1.5 font-semibold"><Info className="size-4" /> Meses faltantes de {form.year}</p>
							<div className="mt-2 flex flex-wrap gap-1.5">
								{faltan.map((m) => (
									<button key={m} type="button" onClick={() => setForm({ ...form, month: m })} className={cn("h-8 rounded-lg px-2.5 text-xs font-semibold transition", form.month === m ? "bg-blue-600 text-white" : "bg-white text-blue-800 ring-1 ring-inset ring-blue-200 hover:bg-blue-100")}>
										{m}
									</button>
								))}
							</div>
						</div>
					)}
					<div className="grid gap-4 sm:grid-cols-2">
						<Campo label="Mes *">
							<select value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} className={inputCls} required>
								{MESES.map((m) => (
									<option key={m} value={m}>
										{m} {faltan.includes(m) ? "· faltante" : ""}
									</option>
								))}
							</select>
						</Campo>
						<Campo label="Año *">
							<input type="number" min={2000} max={2100} required value={form.year} onChange={(e) => cambiarAnio(Number.parseInt(e.target.value) || 2026)} className={inputCls} />
						</Campo>
					</div>
					<Campo label="Valor (ARS) *">
						<input type="number" step="0.01" required value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} placeholder="Ej: 167811.87" className={cn(inputCls, "tabular-nums")} />
					</Campo>
					<Campo label="Variación % (opcional)" hint="Ingresá solo el número, sin el símbolo %.">
						<input type="number" step="0.01" value={form.percentage} onChange={(e) => setForm({ ...form, percentage: e.target.value })} placeholder="Ej: 2.80" className={cn(inputCls, "tabular-nums")} />
					</Campo>
					<div className="flex gap-2 pt-2">
						<button type="button" onClick={() => setAbierto(false)} className={cn(btn.secondary, "flex-1")}>Cancelar</button>
						<button type="submit" className={cn(btn.primary, "flex-1")}>Guardar</button>
					</div>
				</form>
			</Modal>
		</div>
	);
}
