"use client";

import { AnimatePresence, motion } from "framer-motion";
import { BarChart3, Cake, Calendar, Car, Copy, DollarSign, Download, FileText, Percent, PercentCircle, Plus, Trash2, TrendingUp } from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Segmentado } from "@/components/nuevo/controles";
import { btn, Card, CardTitle, Chip, Tabs } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { BloqueIntereses, CabeceraCalc, Campo, edadHoy, fechaAR, Fila, inputCls, Interruptor, Numero, Pasos, Total, usePasoInicial, VincularCausa } from "../comun";
import { CAUSAS, type CausaDemo, type ExpedienteDemo, pesos } from "../datos";
import { calcularTransito, type Formula, FORMULAS, interesesSimples, type Rubro, RUBROS_DEFAULT } from "../formulas";

type Tab = "parametros" | "rubros" | "resultado";
const CAUSAS_TRANSITO = CAUSAS.filter((c) => c.tipo === "Acc. de tránsito");
const nombreFormula = (f: Formula) => FORMULAS.find((x) => x.value === f)?.label ?? f;

export default function TransitoPage() {
	const inicial = CAUSAS_TRANSITO[0];
	const [causa, setCausa] = useState<CausaDemo | null>(inicial);
	const [exp, setExp] = useState<ExpedienteDemo | null>(inicial.files[0]);
	const [tab, setTab] = useState<Tab>("parametros");
	usePasoInicial<Tab>(setTab, ["parametros", "rubros", "resultado"]);
	const [accidentDate, setAccidentDate] = useState(inicial.files[0].accidentDate ?? "");
	const [sentenceDate, setSentenceDate] = useState("");
	const [customerAge, setCustomerAge] = useState<number | null>(edadHoy(inicial.customer.birthDate));
	const [incapacidad, setIncapacidad] = useState<number | null>(inicial.files[0].disabilityPercentage);
	const [monthlyIncome, setMonthlyIncome] = useState<number | null>(950000);
	const [includeSAC, setIncludeSAC] = useState(true);
	const [formula, setFormula] = useState<Formula>("vuotto");
	const [tasaPura, setTasaPura] = useState(6);
	const [retirementAge, setRetirementAge] = useState(65);
	const [activar20, setActivar20] = useState(false);
	const [tasa, setTasa] = useState(8);
	const [rubrosBase, setRubrosBase] = useState<Rubro[]>(() => RUBROS_DEFAULT.map((r) => (r.id === "dano_moral" ? { ...r, monto: 8_000_000 } : r.id === "gastos_medicos" ? { ...r, monto: 450_000 } : r)));
	const [generando, setGenerando] = useState(false);

	const calc = calcularTransito({ monthlyIncome, includeSAC, customerAge, retirementAge, disabilityPercentage: incapacidad, pureInterestRate: tasaPura, formulaType: formula, activar20Porciento: activar20 });
	// El rubro "Incapacidad sobreviniente" siempre trae el capital calculado (+20% si corresponde).
	const rubros = rubrosBase.map((r) => (r.id === "incapacidad" ? { ...r, monto: calc.totalIncapacidadConAdicional } : r));
	const totalRubros = rubros.reduce((s, r) => s + (r.monto || 0), 0);
	const intereses = useMemo(() => (accidentDate ? interesesSimples(totalRubros, tasa, accidentDate, sentenceDate || undefined) : []), [accidentDate, sentenceDate, totalRubros, tasa]);
	const totalIntereses = intereses.reduce((s, i) => s + i.interesDelAño, 0);
	const totalConIntereses = totalRubros + totalIntereses;

	const elegir = (c: CausaDemo, f: ExpedienteDemo) => {
		setCausa(c);
		setExp(f);
		setAccidentDate(f.accidentDate ? f.accidentDate.split("T")[0] : "");
		setCustomerAge(edadHoy(c.customer.birthDate));
		setIncapacidad(f.disabilityPercentage ?? null);
	};
	const quitar = () => {
		setCausa(null);
		setExp(null);
		setAccidentDate("");
		setCustomerAge(null);
		setIncapacidad(null);
		setMonthlyIncome(null);
	};
	const limpiar = () => {
		setAccidentDate("");
		setSentenceDate("");
		setCustomerAge(null);
		setIncapacidad(null);
		setMonthlyIncome(null);
		setIncludeSAC(true);
		setFormula("vuotto");
		setTasaPura(6);
		setRetirementAge(65);
		setActivar20(false);
		setTasa(8);
		setRubrosBase(RUBROS_DEFAULT);
		toast("Datos de la calculadora limpiados");
	};
	const setRubro = (id: string, p: Partial<Rubro>) => setRubrosBase((rs) => rs.map((r) => (r.id === id && !r.esCalculado ? { ...r, ...p } : r)));

	const onPDF = () => {
		setGenerando(true);
		setTimeout(() => {
			setGenerando(false);
			toast.success("PDF generado", { description: `Liquidacion_Transito_${causa?.customer.name || "calculadora"}_${new Date().toLocaleDateString("es-AR").replace(/\//g, "-")}.pdf (en la demo no se descarga)` });
		}, 700);
	};
	const onCopiar = () => {
		const lineas = [
			"CALCULADORA ACC. DE TRÁNSITO",
			"",
			causa ? `Cliente: ${causa.customer.name}` : "",
			exp?.cuij ? `CUIJ: ${exp.cuij}` : "",
			`Fecha accidente: ${accidentDate ? fechaAR(accidentDate) : "No def."}`,
			`Edad: ${customerAge !== null ? `${customerAge} años` : "No def."}`,
			`Incapacidad: ${incapacidad !== null ? `${incapacidad}%` : "No def."}`,
			`Ingreso mensual: ${monthlyIncome ? pesos(monthlyIncome) : "No def."}`,
			`Fórmula: ${nombreFormula(formula)}`,
			`Tasa pura: ${tasaPura}%`,
			`Edad jubilatoria: ${retirementAge} años`,
			"",
			"─── RUBROS ───",
			...rubros.filter((r) => r.monto).map((r) => `${r.nombre}: ${pesos(r.monto as number)}`),
			"",
			`TOTAL RUBROS: ${pesos(totalRubros)}`,
			totalIntereses > 0 ? `TOTAL INTERESES (${tasa}%): ${pesos(totalIntereses)}` : "",
			totalIntereses > 0 ? `TOTAL CON INTERESES: ${pesos(totalConIntereses)}` : "",
		]
			.filter(Boolean)
			.join("\n");
		navigator.clipboard?.writeText(lineas).catch(() => {});
		toast.success("Resultado copiado al portapapeles");
	};

	const resumen: [string, React.ReactNode][] = [
		["F. accidente", accidentDate ? fechaAR(accidentDate) : "No def."],
		["F. sentencia", sentenceDate ? fechaAR(sentenceDate) : "Hoy"],
		["Edad", customerAge !== null ? `${customerAge} años` : "No def."],
		["Incapacidad", incapacidad !== null ? `${incapacidad}%` : "No def."],
		["Ingreso", monthlyIncome ? `${pesos(monthlyIncome)}${includeSAC ? " +SAC" : ""}` : "No def."],
		["Fórmula", nombreFormula(formula)],
		["Tasa pura", `${tasaPura}%`],
		["Edad jub.", `${retirementAge} años`],
	];

	return (
		<div className="flex flex-col gap-5">
			<CabeceraCalc icon={Car} titulo="Calculadora Acc. de Tránsito" descripcion="Indemnización por accidente de tránsito" expediente={exp ? exp.cuij || `Exp. #${exp.id}` : null} onLimpiar={limpiar} clase="from-violet-700 to-[#3B1F7A]" />
			<VincularCausa causas={CAUSAS_TRANSITO} causa={causa} expediente={exp} edad={customerAge} incapacidad={incapacidad} onElegir={elegir} onQuitar={quitar} />
			<div>
				<Tabs value={tab} onChange={setTab} options={[{ value: "parametros", label: "1 · Parámetros" }, { value: "rubros", label: "2 · Rubros" }, { value: "resultado", label: "3 · Resultado" }]} />
			</div>

			<motion.div key={tab} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }} className="flex flex-col gap-5">
				{tab === "parametros" && (
					<>
						<div className="grid gap-5 lg:grid-cols-2">
							<Card>
								<CardTitle icon={Cake} tone="violet">Datos del actor</CardTitle>
								<div className="grid gap-4 sm:grid-cols-2">
									<Campo label="Edad" icon={Cake} hint={causa?.customer.birthDate ? "Sale de la fecha de nacimiento." : undefined}>
										<Numero value={customerAge} onChange={(v) => setCustomerAge(v === null ? null : Math.trunc(v))} disabled={!!causa?.customer.birthDate} placeholder="Edad" step="1" entero />
									</Campo>
									<Campo label="Incapacidad (%)" icon={PercentCircle}>
										<Numero value={incapacidad} onChange={setIncapacidad} placeholder="%" />
									</Campo>
									<Campo label="Ingreso mensual" icon={DollarSign} className="sm:col-span-2">
										<Numero value={monthlyIncome} onChange={setMonthlyIncome} placeholder="$0.00" />
									</Campo>
								</div>
								<div className="mt-4">
									<Interruptor checked={includeSAC} onChange={setIncludeSAC} label="Incluir SAC" descripcion="Anualiza con 13 sueldos en lugar de 12" />
								</div>
							</Card>
							<Card index={1}>
								<CardTitle icon={TrendingUp} tone="violet">Fechas y fórmula</CardTitle>
								<div className="grid gap-4 sm:grid-cols-2">
									<Campo label="Fecha del accidente" icon={Calendar}>
										<input type="date" value={accidentDate} onChange={(e) => setAccidentDate(e.target.value)} className={inputCls} />
									</Campo>
									<Campo label="Fecha de sentencia" icon={Calendar} hint="Vacío = hoy">
										<input type="date" value={sentenceDate} onChange={(e) => setSentenceDate(e.target.value)} className={inputCls} />
									</Campo>
									<Campo label="Fórmula" icon={TrendingUp}>
										<select value={formula} onChange={(e) => setFormula(e.target.value as Formula)} className={inputCls}>
											{FORMULAS.map((f) => (
												<option key={f.value} value={f.value}>
													{f.label}
												</option>
											))}
										</select>
									</Campo>
									<Campo label="Tasa pura (%)" icon={Percent}>
										<Numero value={tasaPura} onChange={(v) => setTasaPura(v ?? 0)} step="0.5" />
									</Campo>
								</div>
								<div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3">
									<span className="text-sm font-semibold text-slate-700">Edad jubilatoria</span>
									<Segmentado label="Edad jubilatoria" value={retirementAge} onChange={setRetirementAge} options={[{ value: 65, label: "65" }, { value: 75, label: "75" }]} />
								</div>
							</Card>
						</div>
						<AnimatePresence>
							{calc.capitalIncapacidad > 0 && (
								<motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-violet-200 bg-violet-50 px-5 py-4">
									<p className="text-sm text-violet-900">
										<strong>{nombreFormula(formula)}:</strong> <span className="text-lg font-bold tabular-nums">{pesos(calc.capitalIncapacidad)}</span>
										{activar20 && <span className="ml-2 text-violet-700">(+20%: {pesos(calc.totalIncapacidadConAdicional)})</span>}
									</p>
									<div className="w-48">
										<Interruptor checked={activar20} onChange={setActivar20} label="+20%" />
									</div>
								</motion.div>
							)}
						</AnimatePresence>
						<Pasos adelante={{ label: "Siguiente", onClick: () => setTab("rubros") }} />
					</>
				)}

				{tab === "rubros" && (
					<>
						<Card>
							<CardTitle
								icon={DollarSign}
								tone="violet"
								action={
									<button type="button" onClick={() => setRubrosBase((rs) => [...rs, { id: `custom_${Date.now()}`, nombre: "Nuevo rubro", monto: null, esCalculado: false }])} className={cn(btn.secondary, "h-10")}>
										<Plus className="size-4" /> Agregar rubro
									</button>
								}
							>
								Rubros indemnizatorios
							</CardTitle>
							<ul className="flex flex-col gap-2">
								<AnimatePresence initial={false}>
									{rubros.map((r) => (
										<motion.li key={r.id} layout initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 20 }} className={cn("flex flex-wrap items-center gap-3 rounded-2xl border p-3", r.esCalculado ? "border-blue-200 bg-blue-50/60" : "border-slate-200 bg-white")}>
											{r.esCalculado ? (
												<div className="min-w-0 flex-1">
													<p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
														{r.nombre} <Chip tone="blue" className="py-0.5 text-[10px]">calculado</Chip>
													</p>
													<p className="text-xs text-slate-500">
														{nombreFormula(formula)} · {incapacidad || 0}% incap. · {calc.anosRestantes} años restantes{activar20 && " · +20%"}
													</p>
												</div>
											) : (
												<input value={r.nombre} onChange={(e) => setRubro(r.id, { nombre: e.target.value })} aria-label="Nombre del rubro" className={cn(inputCls, "min-w-[12rem] flex-1 font-medium")} />
											)}
											{r.esCalculado ? (
												<span className="w-44 text-right text-base font-bold tabular-nums text-blue-900">{r.monto ? pesos(r.monto) : "$0,00"}</span>
											) : (
												<label className="flex w-44 items-center gap-1">
													<span className="text-sm text-slate-500">$</span>
													<input type="number" step="0.01" value={r.monto ?? ""} onChange={(e) => setRubro(r.id, { monto: e.target.value ? Number.parseFloat(e.target.value) : null })} placeholder="0.00" aria-label={`Monto de ${r.nombre}`} className={cn(inputCls, "text-right tabular-nums")} />
												</label>
											)}
											{r.esCalculado ? (
												<span className="w-10" />
											) : (
												<button type="button" onClick={() => setRubrosBase((rs) => rs.filter((x) => x.id !== r.id || x.esCalculado))} aria-label={`Quitar ${r.nombre}`} className={cn(btn.icon, "hover:bg-rose-50 hover:text-rose-600")}>
													<Trash2 className="size-4" />
												</button>
											)}
										</motion.li>
									))}
								</AnimatePresence>
							</ul>
							<Total label="Total rubros" value={totalRubros} tone="violet" grande />
						</Card>
						<Pasos atras={{ label: "Anterior", onClick: () => setTab("parametros") }} adelante={{ label: "Siguiente", onClick: () => setTab("resultado") }} />
					</>
				)}

				{tab === "resultado" && (
					<>
						<div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
							<Card>
								<CardTitle icon={BarChart3} tone="violet">Cálculo final</CardTitle>
								<Fila label="Fórmula" value={nombreFormula(formula)} />
								<Fila label="Ingreso mensual" value={monthlyIncome ? pesos(monthlyIncome) : "$0,00"} />
								{includeSAC && <Fila label="Ingreso c/ SAC" value={pesos(calc.ingresoMensualAjustado)} sub />}
								<Fila label="% incapacidad" value={incapacidad !== null ? `${incapacidad}%` : "0%"} />
								<Fila label="Años restantes" value={`${calc.anosRestantes} (${retirementAge} - ${customerAge || 0})`} />
								<Fila label="Tasa pura" value={`${tasaPura}%`} />
								<Total label="Incapacidad sobreviniente" value={calc.capitalIncapacidad} tone="blue" />
								{activar20 && (
									<>
										<Fila label="20% adicional" value={pesos(calc.veintePorCiento)} sub />
										<Total label="Incapacidad (+20%)" value={calc.totalIncapacidadConAdicional} tone="emerald" />
									</>
								)}
								<h4 className="mb-1 mt-5 text-xs font-bold uppercase tracking-wider text-slate-500">Rubros</h4>
								{rubros
									.filter((r) => r.monto && r.monto > 0)
									.map((r) => (
										<Fila key={r.id} label={r.nombre} value={pesos(r.monto as number)} />
									))}
								<Total label="Total rubros" value={totalRubros} tone="violet" grande />
								{accidentDate && totalRubros > 0 && <BloqueIntereses hasta={sentenceDate ? fechaAR(sentenceDate) : "hoy"} tasa={tasa} onTasa={setTasa} filas={intereses} total={totalIntereses} totalCon={totalConIntereses} />}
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
								<div className="rounded-2xl bg-blue-50 px-4 py-3 text-sm text-blue-900 ring-1 ring-inset ring-blue-200">
									<strong>Fórmula {nombreFormula(formula)}:</strong> C = A × (1 - V<sup>n</sup>) / i × incap.
									<br />
									Donde V = 1/(1+i), n = {retirementAge} - edad, i = {tasaPura}%
								</div>
								<div className="grid gap-2">
									<button type="button" onClick={onPDF} disabled={generando || totalRubros <= 0} className={cn(btn.secondary, "w-full border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-50")}>
										<Download className="size-4" /> {generando ? "Generando..." : "Descargar PDF"}
									</button>
									<button type="button" onClick={onCopiar} disabled={totalRubros <= 0} className={cn(btn.secondary, "w-full disabled:opacity-50")}>
										<Copy className="size-4" /> Copiar resultado
									</button>
								</div>
							</div>
						</div>
						<Pasos atras={{ label: "Anterior", onClick: () => setTab("rubros") }} />
					</>
				)}
			</motion.div>
		</div>
	);
}
