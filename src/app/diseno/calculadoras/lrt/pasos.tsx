"use client";

/** Las tres pestañas de la calculadora LRT (Parámetros, Remuneraciones, Resultado). */
import { motion } from "framer-motion";
import { BarChart3, Cake, Calendar, Copy, Download, FileText, PercentCircle, Save, TrendingUp } from "lucide-react";
import type React from "react";
import { type ColumnaTabla, TablaDatos } from "@/components/nuevo/TablaDatos";
import { btn, Card, CardTitle, Chip } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { type FilaVariacion, formatFecha, type InteresAnual, type RipteMensual } from "@/lib/lrt/calculo";
import { BloqueIntereses, Campo, Fila, inputCls, Interruptor, Numero, Total } from "../comun";
import { pesos } from "../datos";

export interface FilaRemu {
	periodo: string;
	haberes: string;
	ripteDelMes: number | null;
	haber_ajustado: number | null;
}

const num2 = (n: number) => n.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const etiquetaRipte = (r: RipteMensual) => `${r.month} ${r.year} - $${Number(r.value).toLocaleString("es-AR", { minimumFractionDigits: 2 })}`;

function SelectRipte({ riptes, value, onChange, vacio }: { riptes: RipteMensual[]; value: RipteMensual | null; onChange: (r: RipteMensual | null) => void; vacio: string }) {
	return (
		<select value={value?.id ?? ""} onChange={(e) => onChange(riptes.find((r) => r.id === Number.parseInt(e.target.value)) ?? null)} className={inputCls}>
			<option value="">{vacio}</option>
			{[...riptes].reverse().map((r) => (
				<option key={r.id} value={r.id}>
					{etiquetaRipte(r)}
				</option>
			))}
		</select>
	);
}

// ── 1. Parámetros ───────────────────────────────────────────────────

export function PasoParametros(p: {
	edad: number | null;
	setEdad: (n: number | null) => void;
	edadBloqueada: boolean;
	incapacidad: number | null;
	setIncapacidad: (n: number | null) => void;
	fechaAccidente: string;
	setFechaAccidente: (s: string) => void;
	fechaHasta: string;
	setHasta: (s: string) => void;
	riptes: RipteMensual[];
	ripte: RipteMensual | null;
	setRipte: (r: RipteMensual | null) => void;
	ripteHasta: RipteMensual | null;
	setRipteHasta: (r: RipteMensual | null) => void;
}) {
	return (
		<div className="grid gap-5 lg:grid-cols-2">
			<Card>
				<CardTitle icon={BarChart3}>Datos del cálculo</CardTitle>
				<div className="grid gap-4 sm:grid-cols-2">
					<Campo label="Edad" icon={Cake} hint={p.edadBloqueada ? "Sale de la fecha de nacimiento, a la fecha del accidente." : undefined}>
						<Numero value={p.edad} onChange={(v) => p.setEdad(v === null ? null : Math.trunc(v))} disabled={p.edadBloqueada} placeholder="Edad" step="1" entero />
					</Campo>
					<Campo label="Incapacidad (%)" icon={PercentCircle}>
						<Numero value={p.incapacidad} onChange={p.setIncapacidad} placeholder="%" />
					</Campo>
					<Campo label="Fecha del accidente" icon={Calendar}>
						<input type="date" value={p.fechaAccidente} onChange={(e) => p.setFechaAccidente(e.target.value)} className={inputCls} />
					</Campo>
					<Campo label="Hasta" icon={Calendar} hint="Para los intereses. Vacío = hoy.">
						<input type="date" value={p.fechaHasta} onChange={(e) => p.setHasta(e.target.value)} className={inputCls} />
					</Campo>
				</div>
			</Card>
			<Card index={1}>
				<CardTitle icon={TrendingUp} tone="blue">RIPTE</CardTitle>
				<div className="grid gap-4 sm:grid-cols-[1fr_9rem]">
					<Campo label="Vigente al accidente" icon={TrendingUp}>
						{p.riptes.length > 0 ? <SelectRipte riptes={p.riptes} value={p.ripte} onChange={p.setRipte} vacio="Elegí un RIPTE" /> : <input disabled value={p.fechaAccidente ? "Cargando..." : "Ingresá la fecha"} className={inputCls} />}
					</Campo>
					<Campo label="IBM" icon={BarChart3}>
						<select className={inputCls} defaultValue="mensual">
							<option value="mensual">Mensual</option>
							<option value="anual">Anual</option>
						</select>
					</Campo>
				</div>
				<div className="mt-5 rounded-2xl bg-slate-50 p-4">
					<p className="mb-3 text-sm font-bold text-slate-800">Tasa de variación de RIPTES</p>
					<div className="grid gap-3 sm:grid-cols-2">
						<Campo label="Desde">
							<SelectRipte riptes={p.riptes} value={p.ripte} onChange={p.setRipte} vacio="RIPTE desde" />
						</Campo>
						<Campo label="Hasta">
							<SelectRipte riptes={p.riptes} value={p.ripteHasta} onChange={p.setRipteHasta} vacio="RIPTE hasta" />
						</Campo>
					</div>
				</div>
			</Card>
		</div>
	);
}

// ── 2. Remuneraciones ───────────────────────────────────────────────

export function PasoRemuneraciones(p: {
	remuneraciones: FilaRemu[];
	onHaber: (i: number, v: string) => void;
	onReplicar: () => void;
	hayHaberes: boolean;
	totalHaberes: number;
	totalAjustados: number;
	promedio: number;
	porcentajes: FilaVariacion[];
	onPorcentaje: (i: number, v: string) => void;
}) {
	const filasR = p.remuneraciones.map((r, i) => ({ ...r, i }));
	const colsR: ColumnaTabla<(typeof filasR)[number]>[] = [
		{ id: "periodo", label: "Período", fija: true, render: (r) => <span className="font-semibold text-slate-900">{r.periodo}</span> },
		{
			id: "haberes",
			label: "Haberes",
			fija: true,
			className: "min-w-[150px]",
			render: (r) => <input value={r.haberes} onChange={(e) => p.onHaber(r.i, e.target.value)} placeholder="0.00" inputMode="decimal" aria-label={`Haber de ${r.periodo}`} className={cn(inputCls, "h-9 text-right tabular-nums")} />,
		},
		{ id: "ripte", label: "RIPTE mes", align: "right", render: (r) => <span className="tabular-nums text-slate-600">{r.ripteDelMes ? `$${num2(r.ripteDelMes)}` : "-"}</span> },
		{ id: "ajustado", label: "Ajustado", align: "right", render: (r) => <span className="font-semibold tabular-nums text-slate-900">{r.haber_ajustado ? `$${num2(r.haber_ajustado)}` : "-"}</span> },
	];
	const filasP = p.porcentajes.map((r, i) => ({ ...r, i }));
	const colsP: ColumnaTabla<(typeof filasP)[number]>[] = [
		{ id: "periodo", label: "Período", fija: true, render: (r) => <span className="font-semibold text-slate-900">{r.mesPeriodo}</span> },
		{ id: "atras", label: "3M atrás", render: (r) => <span className="text-slate-600">{r.mesCorriendo}</span> },
		{
			id: "pct",
			label: "%",
			fija: true,
			className: "w-28",
			render: (r) => (
				<input value={r.riptePercentage ?? ""} onChange={(e) => p.onPorcentaje(r.i, e.target.value)} placeholder="0.00" inputMode="decimal" aria-label={`Porcentaje de ${r.mesPeriodo}`} className={cn(inputCls, "h-9 text-right tabular-nums", r.editado && "border-amber-300 bg-amber-50")} />
			),
		},
	];
	return (
		<div className="grid gap-5 xl:grid-cols-[3fr_2fr]">
			<Card>
				<CardTitle
					icon={TrendingUp}
					action={
						p.hayHaberes && (
							<button type="button" onClick={p.onReplicar} className={cn(btn.secondary, "h-10")} title="Copia el primer haber en todos los meses">
								<Copy className="size-4" /> Replicar
							</button>
						)
					}
				>
					Tabla de remuneraciones
				</CardTitle>
				{p.remuneraciones.length > 0 ? (
					<>
						<TablaDatos id="lrt-remuneraciones" columnas={colsR} filas={filasR} clave={(r) => r.periodo} paginar={false} />
						<div className="mt-3 rounded-2xl bg-slate-50 px-4 py-1">
							<Fila label="Total haberes" value={`$${num2(p.totalHaberes)}`} />
							<Fila label="Total ajustado" value={`$${num2(p.totalAjustados)}`} />
						</div>
						<Total label="Promedio (IBM con RIPTE)" value={p.promedio} />
					</>
				) : (
					<p className="rounded-2xl bg-slate-50 p-6 text-center text-sm text-slate-500">Elegí un RIPTE vigente para armar la tabla.</p>
				)}
			</Card>
			<Card index={1}>
				<CardTitle icon={PercentCircle} tone="blue">% RIPTE (DNU 669/19)</CardTitle>
				{p.porcentajes.length > 0 ? (
					<>
						<TablaDatos id="lrt-porcentajes" columnas={colsP} filas={filasP} clave={(r) => r.mesPeriodo} paginar={false} />
						<div className="mt-3 flex items-center justify-between rounded-2xl bg-blue-50 px-4 py-2.5 text-sm font-bold text-blue-900">
							<span>Total</span>
							<span className="tabular-nums">{p.porcentajes.reduce((s, r) => s + (r.riptePercentage || 0), 0).toFixed(2)}</span>
						</div>
						<p className="mt-2 text-xs text-slate-500">Los porcentajes cargados a mano quedan en ámbar y se conservan aunque cambie el rango.</p>
					</>
				) : (
					<p className="rounded-2xl bg-slate-50 p-6 text-center text-sm text-slate-500">Elegí el rango de RIPTE.</p>
				)}
			</Card>
		</div>
	);
}

// ── 3. Resultado ────────────────────────────────────────────────────

export function PasoResultado(p: {
	promedio: number;
	tasaVariacion: number;
	ibmTotal: number;
	incapacidad: number | null;
	edad: number | null;
	coefEdad: number;
	totalFormula: number;
	activar20: boolean;
	setActivar20: (b: boolean) => void;
	veinte: number;
	totalIndem: number;
	fechaAccidente: string;
	fechaHasta: string;
	tasa: number;
	setTasa: (n: number) => void;
	intereses: InteresAnual[];
	totalIntereses: number;
	totalConIntereses: number;
	piso: number | null;
	setPiso: (n: number | null) => void;
	totalPiso: number;
	activarPiso: boolean;
	setActivarPiso: (b: boolean) => void;
	veintePiso: number;
	totalPisoFinal: number;
	ripte: RipteMensual | null;
	puedeGuardar: boolean;
	guardadas: number;
	onPDF: () => void;
	onGuardar: () => void;
	onVerGuardadas: () => void;
	generando: boolean;
	guardando: boolean;
}) {
	const resumen: [string, React.ReactNode][] = [
		["F. accidente", p.fechaAccidente ? formatFecha(p.fechaAccidente) : "No def."],
		["Edad", p.edad !== null ? `${p.edad} años` : "No def."],
		["Incapacidad", p.incapacidad !== null ? `${p.incapacidad}%` : "No def."],
		["RIPTE", p.ripte ? `${p.ripte.month} ${p.ripte.year} - $${Number(p.ripte.value).toLocaleString("es-AR")}` : "No sel."],
		["IBM prom.", pesos(p.promedio)],
	];
	return (
		<div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
			<Card>
				<CardTitle icon={BarChart3}>Cálculo final</CardTitle>
				<Fila label="IBM con RIPTE" value={pesos(p.promedio)} />
				<Fila label="Tasa de variación (acumulada)" value={`${p.tasaVariacion.toFixed(2)}%`} />
				<Fila label="IBM total" value={pesos(p.ibmTotal)} fuerte />
				<Fila label="% incapacidad" value={p.incapacidad !== null ? `${p.incapacidad}%` : "0%"} />
				<Fila label="Coef. edad (65 / edad)" value={p.edad !== null ? p.coefEdad.toFixed(2) : "0"} />
				<Total label="Total fórmula" value={p.totalFormula} tone="blue" />
				<div className="mt-3">
					<Interruptor checked={p.activar20} onChange={p.setActivar20} label="Activar 20%" descripcion="Adicional del art. 3 de la Ley 26.773" extra={p.activar20 ? pesos(p.veinte) : undefined} />
				</div>
				<Total label={`Total indemnización ${p.activar20 ? "(+20%)" : ""}`} value={p.totalIndem} tone={p.activar20 ? "emerald" : "teal"} grande />
				{p.fechaAccidente && p.totalIndem > 0 && <BloqueIntereses hasta={formatFecha(p.fechaHasta)} tasa={p.tasa} onTasa={p.setTasa} filas={p.intereses} total={p.totalIntereses} totalCon={p.totalConIntereses} />}

				<div className="mt-5 border-t border-slate-100 pt-4">
					<div className="flex flex-wrap items-end gap-3">
						<Campo label="Piso mínimo" className="min-w-[12rem] flex-1">
							<Numero value={p.piso} onChange={p.setPiso} placeholder="Ingresá el piso" />
						</Campo>
						<div className="pb-2 text-right">
							<span className="block text-xs text-slate-500">Piso × incapacidad</span>
							<span className="text-base font-bold tabular-nums text-slate-900">{pesos(p.totalPiso)}</span>
						</div>
					</div>
					<div className="mt-3">
						<Interruptor checked={p.activarPiso} onChange={p.setActivarPiso} label="Activar piso 20%" extra={p.activarPiso ? pesos(p.veintePiso) : undefined} />
					</div>
					{p.activarPiso && <Total label="Total piso (+20%)" value={p.totalPisoFinal} tone="violet" />}
				</div>
			</Card>

			<div className="flex flex-col gap-4">
				<Card index={1}>
					<CardTitle icon={FileText} tone="slate">Resumen</CardTitle>
					<dl className="grid gap-2">
						{resumen.map(([k, v]) => (
							<div key={k} className="flex justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2 text-sm">
								<dt className="text-slate-500">{k}</dt>
								<dd className="text-right font-semibold text-slate-900">{v}</dd>
							</div>
						))}
					</dl>
				</Card>
				<motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-inset ring-amber-200">
					<strong>Nota:</strong> cálculos según LRT. Verificá el coeficiente de edad.
				</motion.p>
				<div className="grid gap-2">
					<button type="button" onClick={p.onPDF} disabled={p.generando || !p.totalFormula} className={cn(btn.secondary, "w-full border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-50")}>
						<Download className="size-4" /> {p.generando ? "Generando..." : "Descargar PDF"}
					</button>
					<button type="button" onClick={p.onGuardar} disabled={p.guardando || !p.totalFormula || !p.puedeGuardar} className={cn(btn.primary, "w-full disabled:opacity-50 disabled:hover:translate-y-0")}>
						<Save className="size-4" /> {p.guardando ? "Guardando..." : "Guardar en la causa"}
					</button>
					<button type="button" onClick={p.onVerGuardadas} disabled={!p.puedeGuardar} className={cn(btn.secondary, "w-full disabled:opacity-50")}>
						<FileText className="size-4" /> Ver guardadas <Chip tone="teal" className="py-0">{p.guardadas}</Chip>
					</button>
				</div>
			</div>
		</div>
	);
}
