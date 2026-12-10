"use client";

import { AnimatePresence, motion } from "framer-motion";
import { BarChart3, Briefcase, Calendar, Copy, DollarSign, Download, FileText, Info, Shield } from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { btn, Card, CardTitle, Tabs } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { BloqueIntereses, CabeceraCalc, Campo, fechaAR, Fila, inputCls, Interruptor, Numero, Pasos, Total, usePasoInicial, VincularCausa } from "../comun";
import { CAUSAS, type CausaDemo, type ExpedienteDemo, pesos } from "../datos";
import { calcularDespido, formatAntiguedad, interesesSimples, TIPO_DESPIDO_OPTIONS, type TipoDespido } from "../formulas";

type Tab = "parametros" | "rubros" | "resultado";
const CAUSAS_DESPIDO = CAUSAS.filter((c) => c.tipo === "Despido");

export default function DespidosPage() {
	const inicial = CAUSAS_DESPIDO[0];
	const [causa, setCausa] = useState<CausaDemo | null>(inicial);
	const [exp, setExp] = useState<ExpedienteDemo | null>(inicial.files[0]);
	const [tab, setTab] = useState<Tab>("parametros");
	usePasoInicial<Tab>(setTab, ["parametros", "rubros", "resultado"]);
	const [fechaIngreso, setFechaIngreso] = useState("2019-03-04");
	const [fechaEgreso, setFechaEgreso] = useState("2026-10-15");
	const [mejorRem, setMejorRem] = useState<number | null>(1_350_000);
	const [topeCCT, setTopeCCT] = useState<number | null>(null);
	const [tipo, setTipo] = useState<TipoDespido>("sin_causa");
	const [art2, setArt2] = useState(true);
	const [art1, setArt1] = useState(false);
	const [art80, setArt80] = useState(false);
	const [doble, setDoble] = useState(false);
	const [tasa, setTasa] = useState(8);
	const [generando, setGenerando] = useState(false);

	const d = calcularDespido({ fechaIngreso, fechaEgreso, mejorRemuneracion: mejorRem, topeCCT, tipoDespido: tipo, activarArt2_25323: art2, activarArt1_25323: art1, activarArt80: art80, activarDobleIndem: doble });
	// Intereses desde el egreso hasta hoy, como el original.
	const intereses = useMemo(() => (fechaEgreso ? interesesSimples(d.totalGeneral, tasa, fechaEgreso) : []), [fechaEgreso, d.totalGeneral, tasa]);
	const totalIntereses = intereses.reduce((s, i) => s + i.interesDelAño, 0);
	const totalConIntereses = d.totalGeneral + totalIntereses;
	const antig = formatAntiguedad(d.antiguedad);
	const per = `${d.antiguedad.yearsForCalc} período${d.antiguedad.yearsForCalc > 1 ? "s" : ""}`;
	const preavisoTxt = d.antiguedad.totalMonths < 3 ? "15 días" : d.antiguedad.totalMonths < 60 ? "1 mes" : "2 meses";
	const integracionTxt = d.diasIntegracion === null ? "—" : d.diasIntegracion === 0 ? "último día" : `${d.diasIntegracion} días`;
	const tipoLabel = TIPO_DESPIDO_OPTIONS.find((t) => t.value === tipo)?.label ?? tipo;

	const limpiar = () => {
		setFechaIngreso("");
		setFechaEgreso("");
		setMejorRem(null);
		setTopeCCT(null);
		setTipo("sin_causa");
		setArt2(false);
		setArt1(false);
		setArt80(false);
		setDoble(false);
		setTasa(8);
		toast("Datos de la calculadora limpiados");
	};
	const onPDF = () => {
		setGenerando(true);
		setTimeout(() => {
			setGenerando(false);
			toast.success("PDF generado", { description: `Liquidacion_Despido_${causa?.customer.name || "calculadora"}.pdf (en la demo no se descarga)` });
		}, 700);
	};
	const onCopiar = () => {
		const l = [
			"CALCULADORA DE DESPIDOS",
			"",
			causa ? `Cliente: ${causa.customer.name}` : "",
			exp?.cuij ? `CUIJ: ${exp.cuij}` : "",
			`Fecha ingreso: ${fechaIngreso ? fechaAR(fechaIngreso) : "No def."}`,
			`Fecha egreso: ${fechaEgreso ? fechaAR(fechaEgreso) : "No def."}`,
			`Antigüedad: ${antig}`,
			`Mejor remuneración: ${mejorRem ? pesos(mejorRem) : "No def."}`,
			`Tipo: ${tipoLabel}`,
			"",
			"─── LIQUIDACIÓN FINAL ───",
			`Días trabajados: ${pesos(d.montoDiasTrabajados)}`,
			`SAC proporcional: ${pesos(d.sacProporcional)}`,
			`Vacaciones proporcionales: ${pesos(d.vacaciones)}`,
			`SAC s/vacaciones: ${pesos(d.sacSobreVacaciones)}`,
			`Subtotal: ${pesos(d.totalLiquidacionFinal)}`,
		];
		if (d.esIndemnizable) l.push("", "─── INDEMNIZACIÓN ───", `Preaviso: ${pesos(d.preaviso)}`, `SAC s/preaviso: ${pesos(d.sacSobrePreaviso)}`, `Integración: ${pesos(d.integracion)}`, `SAC s/integración: ${pesos(d.sacSobreIntegracion)}`, `Art. 245 (Antigüedad): ${pesos(d.art245)}`, `Subtotal: ${pesos(d.totalIndemnizacion)}`);
		if (d.totalMultas > 0) {
			l.push("", "─── MULTAS ───");
			if (d.multaArt2_25323 > 0) l.push(`Art. 2 Ley 25.323: ${pesos(d.multaArt2_25323)}`);
			if (d.multaArt1_25323 > 0) l.push(`Art. 1 Ley 25.323: ${pesos(d.multaArt1_25323)}`);
			if (d.multaArt80 > 0) l.push(`Art. 80 LCT: ${pesos(d.multaArt80)}`);
			if (d.dobleIndem > 0) l.push(`Doble indemnización: ${pesos(d.dobleIndem)}`);
			l.push(`Subtotal: ${pesos(d.totalMultas)}`);
		}
		l.push("", `TOTAL: ${pesos(d.totalGeneral)}`, totalIntereses > 0 ? `TOTAL INTERESES (${tasa}%): ${pesos(totalIntereses)}` : "", totalIntereses > 0 ? `TOTAL CON INTERESES: ${pesos(totalConIntereses)}` : "");
		navigator.clipboard?.writeText(l.filter(Boolean).join("\n")).catch(() => {});
		toast.success("Resultado copiado al portapapeles");
	};

	const multas: { label: string; desc: string; on: boolean; set: (b: boolean) => void; monto: number }[] = [
		{ label: "Art. 2 Ley 25.323", desc: "50% de (preaviso + integración + Art. 245) por falta de pago en plazo", on: art2, set: setArt2, monto: art2 ? (d.preaviso + d.integracion + d.art245) * 0.5 : 0 },
		{ label: "Art. 1 Ley 25.323", desc: "Duplica Art. 245 si el trabajador no estaba registrado", on: art1, set: setArt1, monto: art1 ? d.art245 : 0 },
		{ label: "Art. 80 LCT", desc: "3 × MRMNH por falta de entrega de certificados", on: art80, set: setArt80, monto: art80 ? (mejorRem || 0) * 3 : 0 },
		{ label: "Doble indemnización", desc: "Duplica Art. 245 (decreto vigente)", on: doble, set: setDoble, monto: doble ? d.art245 : 0 },
	];
	const resumen: [string, React.ReactNode][] = [
		["Tipo", tipoLabel],
		["F. ingreso", fechaIngreso ? fechaAR(fechaIngreso) : "No def."],
		["F. egreso", fechaEgreso ? fechaAR(fechaEgreso) : "No def."],
		["Antigüedad", antig],
		["MRMNH", mejorRem ? pesos(mejorRem) : "No def."],
		...(topeCCT ? ([["Tope CCT", pesos(topeCCT)]] as [string, React.ReactNode][]) : []),
	];

	return (
		<div className="flex flex-col gap-5">
			<CabeceraCalc icon={Briefcase} titulo="Calculadora de Despidos" descripcion="Liquidación final e indemnización por despido" expediente={exp ? exp.cuij || `Exp. #${exp.id}` : null} onLimpiar={limpiar} clase="from-amber-600 to-[#7A3E0B]" />
			<VincularCausa causas={CAUSAS_DESPIDO} causa={causa} expediente={exp} onElegir={(c, f) => { setCausa(c); setExp(f); }} onQuitar={() => { setCausa(null); setExp(null); }} />
			<div>
				<Tabs value={tab} onChange={setTab} options={[{ value: "parametros", label: "1 · Parámetros" }, { value: "rubros", label: "2 · Rubros" }, { value: "resultado", label: "3 · Resultado" }]} />
			</div>

			<motion.div key={tab} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }} className="flex flex-col gap-5">
				{tab === "parametros" && (
					<>
						<div className="grid gap-5 lg:grid-cols-2">
							<Card>
								<CardTitle icon={Calendar} tone="amber">Datos laborales</CardTitle>
								<div className="grid gap-4 sm:grid-cols-2">
									<Campo label="Fecha de ingreso" icon={Calendar}>
										<input type="date" value={fechaIngreso} onChange={(e) => setFechaIngreso(e.target.value)} className={inputCls} />
									</Campo>
									<Campo label="Fecha de egreso" icon={Calendar}>
										<input type="date" value={fechaEgreso} onChange={(e) => setFechaEgreso(e.target.value)} className={inputCls} />
									</Campo>
								</div>
								<AnimatePresence>
									{fechaIngreso && fechaEgreso && (
										<motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-4 overflow-hidden rounded-2xl bg-amber-50 px-4 py-3 ring-1 ring-inset ring-amber-200">
											<p className="text-xs font-semibold uppercase tracking-wider text-amber-800">Antigüedad</p>
											<p className="text-lg font-bold text-amber-950">
												{antig} <span className="text-sm font-medium text-amber-800">({per} Art. 245)</span>
											</p>
										</motion.div>
									)}
								</AnimatePresence>
								<Campo label="Tipo de despido" icon={Briefcase} className="mt-4">
									<select value={tipo} onChange={(e) => setTipo(e.target.value as TipoDespido)} className={inputCls}>
										{TIPO_DESPIDO_OPTIONS.map((o) => (
											<option key={o.value} value={o.value}>
												{o.label}
											</option>
										))}
									</select>
								</Campo>
								{!d.esIndemnizable && (
									<p className="mt-3 flex items-start gap-2 rounded-2xl bg-blue-50 px-3 py-2.5 text-sm text-blue-900">
										<Info className="mt-0.5 size-4 shrink-0" />
										{tipo === "con_causa" ? "Despido con causa: solo se liquidan conceptos de liquidación final." : "Renuncia: solo se liquidan conceptos de liquidación final."}
									</p>
								)}
							</Card>
							<Card index={1}>
								<CardTitle icon={DollarSign} tone="amber">Remuneración</CardTitle>
								<Campo label="Mejor remuneración mensual" icon={DollarSign} hint="MRMNH — Mejor Remuneración Mensual, Normal y Habitual">
									<Numero value={mejorRem} onChange={setMejorRem} placeholder="$0.00" />
								</Campo>
								{d.esIndemnizable && (
									<Campo label="Tope CCT (Art. 245)" icon={Shield} hint="3 veces el promedio del CCT aplicable. Dejalo vacío si no corresponde." className="mt-4">
										<Numero value={topeCCT} onChange={setTopeCCT} placeholder="Sin tope" />
									</Campo>
								)}
								{!!mejorRem && (
									<div className="mt-4 rounded-2xl bg-slate-50 px-4 py-1">
										<Fila label="Salario diario" value={pesos(d.salarioDiario)} />
										{topeCCT && d.esIndemnizable && <Fila label="Base Art. 245 (con tope)" value={pesos(Math.min(mejorRem, topeCCT))} />}
									</div>
								)}
							</Card>
						</div>
						<Pasos adelante={{ label: "Siguiente", onClick: () => setTab("rubros") }} />
					</>
				)}

				{tab === "rubros" && (
					<>
						<div className="grid gap-5 lg:grid-cols-2">
							<Card>
								<CardTitle icon={FileText} tone="teal">Liquidación final</CardTitle>
								<p className="-mt-2 mb-2 text-sm text-slate-500">Conceptos que corresponden en todos los casos</p>
								<Fila label={`Días trabajados (${d.diasTrabajadosMes} días)`} value={pesos(d.montoDiasTrabajados)} />
								<Fila label="SAC proporcional" value={pesos(d.sacProporcional)} />
								<Fila label="Vacaciones proporcionales" value={pesos(d.vacaciones)} />
								<Fila label="SAC s/vacaciones" value={pesos(d.sacSobreVacaciones)} sub />
								<Total label="Subtotal liq. final" value={d.totalLiquidacionFinal} />
							</Card>
							{d.esIndemnizable && (
								<Card index={1}>
									<CardTitle icon={Briefcase} tone="amber">Indemnización por despido</CardTitle>
									<p className="-mt-2 mb-2 text-sm text-slate-500">Conceptos indemnizatorios (Art. 232, 233, 245 LCT)</p>
									<Fila label={`Preaviso (${preavisoTxt})`} value={pesos(d.preaviso)} />
									<Fila label="SAC s/preaviso" value={pesos(d.sacSobrePreaviso)} sub />
									<Fila label={`Integración mes de despido (${integracionTxt})`} value={pesos(d.integracion)} />
									<Fila label="SAC s/integración" value={pesos(d.sacSobreIntegracion)} sub />
									<Fila label={`Art. 245 — Antigüedad (${per}${topeCCT ? " c/tope" : ""})`} value={pesos(d.art245)} />
									<Total label="Subtotal indemnización" value={d.totalIndemnizacion} tone="amber" />
								</Card>
							)}
						</div>
						{d.esIndemnizable && (
							<Card index={2}>
								<CardTitle icon={Shield} tone="rose">Multas</CardTitle>
								<p className="-mt-2 mb-3 text-sm text-slate-500">Activá las multas que correspondan al caso</p>
								<div className="grid gap-2 md:grid-cols-2">
									{multas.map((m) => (
										<Interruptor key={m.label} checked={m.on} onChange={m.set} label={m.label} descripcion={m.desc} extra={pesos(m.monto)} />
									))}
								</div>
								{d.totalMultas > 0 && <Total label="Subtotal multas" value={d.totalMultas} tone="rose" />}
							</Card>
						)}
						<Total label="Total general" value={d.totalGeneral} tone="emerald" grande />
						<Pasos atras={{ label: "Anterior", onClick: () => setTab("parametros") }} adelante={{ label: "Siguiente", onClick: () => setTab("resultado") }} />
					</>
				)}

				{tab === "resultado" && (
					<>
						<div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
							<Card>
								<CardTitle icon={BarChart3} tone="amber">Cálculo final</CardTitle>
								<h4 className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-500">Liquidación final</h4>
								<Fila label={`Días trabajados (${d.diasTrabajadosMes}d)`} value={pesos(d.montoDiasTrabajados)} />
								<Fila label="SAC proporcional" value={pesos(d.sacProporcional)} />
								<Fila label="Vacaciones prop." value={pesos(d.vacaciones)} />
								<Fila label="SAC s/vacaciones" value={pesos(d.sacSobreVacaciones)} sub />
								<Total label="Subtotal liq. final" value={d.totalLiquidacionFinal} />
								{d.esIndemnizable && (
									<>
										<h4 className="mb-1 mt-5 text-xs font-bold uppercase tracking-wider text-slate-500">Indemnización</h4>
										<Fila label="Preaviso" value={pesos(d.preaviso)} />
										<Fila label="SAC s/preaviso" value={pesos(d.sacSobrePreaviso)} sub />
										<Fila label="Integración" value={pesos(d.integracion)} />
										<Fila label="SAC s/integración" value={pesos(d.sacSobreIntegracion)} sub />
										<Fila label="Art. 245" value={pesos(d.art245)} />
										<Total label="Subtotal indem." value={d.totalIndemnizacion} tone="amber" />
									</>
								)}
								{d.totalMultas > 0 && (
									<>
										<h4 className="mb-1 mt-5 text-xs font-bold uppercase tracking-wider text-slate-500">Multas</h4>
										{d.multaArt2_25323 > 0 && <Fila label="Art. 2 Ley 25.323" value={pesos(d.multaArt2_25323)} />}
										{d.multaArt1_25323 > 0 && <Fila label="Art. 1 Ley 25.323" value={pesos(d.multaArt1_25323)} />}
										{d.multaArt80 > 0 && <Fila label="Art. 80 LCT" value={pesos(d.multaArt80)} />}
										{d.dobleIndem > 0 && <Fila label="Doble indem." value={pesos(d.dobleIndem)} />}
										<Total label="Subtotal multas" value={d.totalMultas} tone="rose" />
									</>
								)}
								<div className="mt-4 border-t border-slate-100 pt-2">
									<Total label="Total general" value={d.totalGeneral} tone="emerald" grande />
								</div>
								{fechaEgreso && d.totalGeneral > 0 && <BloqueIntereses hasta="hoy" tasa={tasa} onTasa={setTasa} filas={intereses} total={totalIntereses} totalCon={totalConIntereses} />}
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
								<p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-inset ring-amber-200">
									<strong>Nota:</strong> los cálculos son orientativos y se basan en la LCT. Verificá el tope CCT aplicable y las normas vigentes al momento del despido.
								</p>
								<div className="grid gap-2">
									<button type="button" onClick={onPDF} disabled={generando || d.totalGeneral <= 0} className={cn(btn.secondary, "w-full border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-50")}>
										<Download className="size-4" /> {generando ? "Generando..." : "Descargar PDF"}
									</button>
									<button type="button" onClick={onCopiar} disabled={d.totalGeneral <= 0} className={cn(btn.secondary, "w-full disabled:opacity-50")}>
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
