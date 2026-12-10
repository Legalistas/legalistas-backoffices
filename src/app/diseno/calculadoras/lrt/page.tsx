"use client";

import { motion } from "framer-motion";
import { BarChart3, Calculator, Download, HardHat, TrendingUp } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { btn, EmptyState, Tabs } from "@/components/nuevo/ui";
import {
	ajustarHaber,
	buscarRipte,
	edadALaFecha,
	type FilaVariacion,
	fechaISO,
	filasVariacion,
	formatFecha,
	hoyISO,
	interesesPorAnio,
	mesDeRipte,
	parseFecha,
	periodosIBM,
	type RipteMensual,
	variacionAcumulada,
} from "@/lib/lrt/calculo";
import { CabeceraCalc, Modal, Pasos, usePasoInicial, VincularCausa } from "../comun";
import { CAUSAS, type CausaDemo, EJEMPLO_HABERES, type ExpedienteDemo, LIQUIDACIONES, type LiquidacionGuardada, RIPTES } from "../datos";
import { type FilaRemu, PasoParametros, PasoRemuneraciones, PasoResultado } from "./pasos";

type Tab = "parametros" | "remuneraciones" | "resultado";

// Como el original: solo expedientes con fecha de accidente y clientes con fecha de nacimiento.
const CAUSAS_LRT = CAUSAS.filter((c) => c.customer.birthDate && c.files.some((f) => f.accidentDate)).map((c) => ({ ...c, files: c.files.filter((f) => f.accidentDate) }));
const RIPTE_ANIO_ACTUAL = RIPTES.filter((r) => Number(r.year) === 2026).at(-1) ?? null;

/** Limpia el haber como el original: sin espacios ni separadores de miles. */
function limpiarHaber(value: string) {
	let v = value.replace(/\s/g, "");
	const parts = v.split(".");
	if (parts.length > 2) v = `${parts.slice(0, -1).join("")}.${parts[parts.length - 1]}`;
	return v.replace(/,(?!\d{1,2}$)/g, "");
}

export default function LrtPage() {
	// Arranca con una causa de ejemplo vinculada para que la demo muestre números.
	const inicial = CAUSAS_LRT.find((c) => c.id === 102) as CausaDemo;
	const [causa, setCausa] = useState<CausaDemo | null>(inicial);
	const [exp, setExp] = useState<ExpedienteDemo | null>(inicial.files[0]);
	const [tab, setTab] = useState<Tab>("parametros");
	const [accidentDate, setAccidentDate] = useState(fechaISO(inicial.files[0].accidentDate));
	const [customerAge, setCustomerAge] = useState<number | null>(null);
	const [incapacidad, setIncapacidad] = useState<number | null>(inicial.files[0].disabilityPercentage);
	const [dateUntil, setDateUntil] = useState("");
	const [ripte, setRipte] = useState<RipteMensual | null>(null);
	const [ripteHasta, setRipteHasta] = useState<RipteMensual | null>(RIPTE_ANIO_ACTUAL);
	const [remu, setRemu] = useState<FilaRemu[]>([]);
	const [pcts, setPcts] = useState<FilaVariacion[]>([]);
	const [activar20, setActivar20] = useState(true);
	const [piso, setPiso] = useState<number | null>(null);
	const [activarPiso, setActivarPiso] = useState(false);
	const [tasa, setTasa] = useState(8);
	const [guardadas, setGuardadas] = useState<LiquidacionGuardada[]>(LIQUIDACIONES);
	const [verGuardadas, setVerGuardadas] = useState(false);
	const [generando, setGenerando] = useState(false);
	const [guardando, setGuardando] = useState(false);
	const [haberesPendientes, setHaberesPendientes] = useState<string[] | null>(EJEMPLO_HABERES);
	usePasoInicial<Tab>(setTab, ["parametros", "remuneraciones", "resultado"]);

	// RIPTE vigente: el del mes y año del accidente (fecha literal).
	useEffect(() => {
		const f = parseFecha(accidentDate);
		if (!f) return;
		const r = buscarRipte(RIPTES, f.anio, f.mes);
		if (r) setRipte(r);
	}, [accidentDate]);

	// Edad a la fecha del accidente (art. 14), no a hoy.
	const birthDate = causa?.customer.birthDate ?? null;
	useEffect(() => {
		if (birthDate) setCustomerAge(edadALaFecha(birthDate, accidentDate));
	}, [birthDate, accidentDate]);

	// Tabla de remuneraciones: los 12 meses anteriores al del RIPTE vigente; conserva los haberes por período.
	useEffect(() => {
		if (!ripte) {
			setRemu([]);
			return;
		}
		const { anio, mes } = mesDeRipte(ripte);
		const vigente = Number(ripte.value);
		setRemu((prev) => {
			const haberes = new Map(prev.map((r) => [r.periodo, r.haberes]));
			return periodosIBM(anio, mes).map((p, i) => {
				const r = buscarRipte(RIPTES, p.anio, p.mes);
				const ripteDelMes = r ? Number(r.value) : null;
				const haber = haberesPendientes?.[i] ?? haberes.get(p.periodo) ?? "";
				return { periodo: p.periodo, haberes: haber, ripteDelMes, haber_ajustado: ajustarHaber(haber, vigente, ripteDelMes) };
			});
		});
		setHaberesPendientes(null);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ripte, exp?.id]);

	// Variación del RIPTE (DNU 669/19) de "Desde" a "Hasta"; conserva lo cargado a mano.
	useEffect(() => {
		if (!ripte || !ripteHasta) {
			setPcts([]);
			return;
		}
		const filas = filasVariacion(RIPTES, mesDeRipte(ripte), mesDeRipte(ripteHasta));
		setPcts((prev) => {
			const editados = new Map(prev.filter((r) => r.editado).map((r) => [r.mesPeriodo, r.riptePercentage]));
			return filas.map((f) => (editados.has(f.mesPeriodo) ? { ...f, riptePercentage: editados.get(f.mesPeriodo) ?? null, editado: true } : f));
		});
	}, [ripte, ripteHasta, exp?.id]);

	const ajustar = (i: number, haber: string) => (ripte ? ajustarHaber(haber, Number(ripte.value), remu[i]?.ripteDelMes ?? null) : null);
	const onHaber = (i: number, value: string) => {
		const v = limpiarHaber(value);
		setRemu((rs) => rs.map((r, k) => (k === i ? { ...r, haberes: v, haber_ajustado: v && !Number.isNaN(Number.parseFloat(v)) ? ajustar(i, v) : null } : r)));
	};
	const onReplicar = () => {
		const primero = remu[0]?.haberes;
		if (!primero) return;
		setRemu((rs) => rs.map((r, i) => ({ ...r, haberes: primero, haber_ajustado: ajustar(i, primero) })));
	};
	const onPorcentaje = (i: number, value: string) => setPcts((ps) => ps.map((r, k) => (k === i ? { ...r, riptePercentage: value !== "" ? Number.parseFloat(value) : null, editado: true } : r)));

	// ── Cálculo (idéntico al original) ──
	const hayHaberes = remu.some((r) => r.haberes && r.haberes !== "");
	const totalHaberes = remu.reduce((s, r) => s + (Number.isNaN(Number.parseFloat(r.haberes)) ? 0 : Number.parseFloat(r.haberes)), 0);
	const totalAjustados = remu.reduce((s, r) => s + (r.haber_ajustado || 0), 0);
	const promedio = remu.length > 0 ? totalAjustados / remu.length : 0;
	const tasaVariacion = variacionAcumulada(pcts.map((r) => r.riptePercentage));
	const ibmTotal = promedio * (tasaVariacion / 100) + promedio;
	const coefEdad = customerAge !== null && customerAge > 0 ? 65 / customerAge : 0;
	const totalFormula = (53 * ibmTotal * (incapacidad || 0) * coefEdad) / 100;
	const veinte = activar20 ? totalFormula * 0.2 : 0;
	const totalIndem = totalFormula + veinte;
	const totalPiso = piso && incapacidad ? (piso * incapacidad) / 100 : 0;
	const veintePiso = activarPiso ? totalPiso * 0.2 : 0;
	const fechaHasta = dateUntil || hoyISO();
	const intereses = useMemo(() => interesesPorAnio(totalIndem, tasa, accidentDate, fechaHasta), [totalIndem, tasa, accidentDate, fechaHasta]);
	const totalIntereses = intereses.reduce((s, i) => s + i.interesDelAño, 0);

	const elegir = (c: CausaDemo, f: ExpedienteDemo) => {
		setCausa(c);
		setExp(f);
		setRemu([]);
		setPcts([]);
		setDateUntil("");
		setActivar20(false);
		setPiso(null);
		setActivarPiso(false);
		setAccidentDate(fechaISO(f.accidentDate));
		setIncapacidad(f.disabilityPercentage ?? null);
		if (!c.customer.birthDate) setCustomerAge(null);
	};
	const limpiarDatos = () => {
		setAccidentDate("");
		setCustomerAge(null);
		setIncapacidad(null);
		setDateUntil("");
		setRipte(null);
		setRipteHasta(null);
		setRemu([]);
		setPcts([]);
		setActivar20(false);
		setPiso(null);
		setActivarPiso(false);
		toast("Datos de la calculadora limpiados");
	};
	const quitar = () => {
		limpiarDatos();
		setCausa(null);
		setExp(null);
		setRipteHasta(RIPTE_ANIO_ACTUAL);
	};
	const nombreArchivo = (ext: string) => `Liquidacion_LRT_${causa?.customer.name || "calculadora"}_${formatFecha(hoyISO()).replace(/\//g, "-")}.${ext}`;
	const onPDF = () => {
		setGenerando(true);
		setTimeout(() => {
			setGenerando(false);
			toast.success("PDF generado", { description: `${nombreArchivo("pdf")} (en la demo no se descarga)` });
		}, 700);
	};
	const onGuardar = () => {
		if (!causa || !exp) return void toast.error("Seleccioná la causa y el expediente primero");
		if (!hayHaberes) return void toast.error("Cargá los haberes antes de guardar la liquidación");
		setGuardando(true);
		setTimeout(() => {
			setGuardadas((g) => [{ id: Date.now(), caseId: exp.caseId, fileId: exp.id, fileName: nombreArchivo("json"), uploadedAt: hoyISO(), uploadedBy: "Vos", haberes: remu.map((r) => r.haberes), activar20Porciento: activar20, tasaInteresAnual: tasa }, ...g]);
			setGuardando(false);
			toast.success("Liquidación guardada en la causa", { description: "Quedó en la carpeta 5_LIQUIDACIONES como versión nueva." });
		}, 700);
	};
	const cargar = (l: LiquidacionGuardada) => {
		setRemu((rs) => rs.map((r, i) => ({ ...r, haberes: l.haberes[i] ?? "", haber_ajustado: ajustar(i, l.haberes[i] ?? "") })));
		setPcts((ps) => ps.map((r) => ({ ...r, editado: true })));
		setActivar20(l.activar20Porciento);
		setTasa(l.tasaInteresAnual);
		setVerGuardadas(false);
		toast.success("Liquidación cargada");
	};
	const delCaso = guardadas.filter((g) => g.caseId === exp?.caseId);

	return (
		<div className="flex flex-col gap-5">
			<CabeceraCalc icon={HardHat} titulo="Calculadora LRT" descripcion="Accidentes de trabajo" expediente={exp ? exp.cuij || `Exp. #${exp.id}` : null} onLimpiar={limpiarDatos} />
			<VincularCausa causas={CAUSAS_LRT} causa={causa} expediente={exp} edad={customerAge} incapacidad={incapacidad} onElegir={elegir} onQuitar={quitar} />

			<div>
			<Tabs
				value={tab}
				onChange={setTab}
				options={[
					{ value: "parametros", label: "1 · Parámetros" },
					{ value: "remuneraciones", label: "2 · Remuneraciones" },
					{ value: "resultado", label: "3 · Resultado" },
				]}
			/>
			</div>

			<motion.div key={tab} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }} className="flex flex-col gap-5">
					{tab === "parametros" && (
						<>
							<PasoParametros
								edad={customerAge}
								setEdad={setCustomerAge}
								edadBloqueada={!!birthDate}
								incapacidad={incapacidad}
								setIncapacidad={setIncapacidad}
								fechaAccidente={accidentDate}
								setFechaAccidente={setAccidentDate}
								fechaHasta={fechaHasta}
								setHasta={setDateUntil}
								riptes={RIPTES}
								ripte={ripte}
								setRipte={setRipte}
								ripteHasta={ripteHasta}
								setRipteHasta={setRipteHasta}
							/>
							<Pasos adelante={{ label: "Siguiente", onClick: () => setTab("remuneraciones") }} />
						</>
					)}
					{tab === "remuneraciones" && (
						<>
							<PasoRemuneraciones remuneraciones={remu} onHaber={onHaber} onReplicar={onReplicar} hayHaberes={hayHaberes} totalHaberes={totalHaberes} totalAjustados={totalAjustados} promedio={promedio} porcentajes={pcts} onPorcentaje={onPorcentaje} />
							<Pasos atras={{ label: "Anterior", onClick: () => setTab("parametros") }} adelante={{ label: "Siguiente", onClick: () => setTab("resultado") }} />
						</>
					)}
					{tab === "resultado" && (
						<>
							<PasoResultado
								promedio={promedio}
								tasaVariacion={tasaVariacion}
								ibmTotal={ibmTotal}
								incapacidad={incapacidad}
								edad={customerAge}
								coefEdad={coefEdad}
								totalFormula={totalFormula}
								activar20={activar20}
								setActivar20={setActivar20}
								veinte={veinte}
								totalIndem={totalIndem}
								fechaAccidente={accidentDate}
								fechaHasta={fechaHasta}
								tasa={tasa}
								setTasa={setTasa}
								intereses={intereses}
								totalIntereses={totalIntereses}
								totalConIntereses={totalIndem + totalIntereses}
								piso={piso}
								setPiso={setPiso}
								totalPiso={totalPiso}
								activarPiso={activarPiso}
								setActivarPiso={setActivarPiso}
								veintePiso={veintePiso}
								totalPisoFinal={totalPiso + veintePiso}
								ripte={ripte}
								puedeGuardar={!!exp}
								guardadas={delCaso.length}
								onPDF={onPDF}
								onGuardar={onGuardar}
								onVerGuardadas={() => setVerGuardadas(true)}
								generando={generando}
								guardando={guardando}
							/>
							<Pasos atras={{ label: "Anterior", onClick: () => setTab("remuneraciones") }} />
						</>
					)}
			</motion.div>

			<Modal open={verGuardadas} onClose={() => setVerGuardadas(false)} title="Liquidaciones guardadas" description="Elegí una liquidación para cargarla." ancho="max-w-2xl">
				{delCaso.length === 0 ? (
					<EmptyState text="No hay liquidaciones guardadas en esta causa." icon={Calculator} />
				) : (
					<ul className="grid gap-2">
						{delCaso.map((l) => (
							<li key={l.id} className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3 transition hover:border-[#09A4B5]">
								<span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F5F7] text-[#07808E]">
									{l.activar20Porciento ? <TrendingUp className="size-5" /> : <BarChart3 className="size-5" />}
								</span>
								<div className="min-w-0 flex-1">
									<p className="truncate text-sm font-semibold text-slate-900">{l.fileName}</p>
									<p className="text-xs text-slate-500">
										{formatFecha(l.uploadedAt)} · {l.uploadedBy} · {l.activar20Porciento ? "con 20%" : "sin 20%"} · tasa {l.tasaInteresAnual}%
									</p>
								</div>
								<button type="button" onClick={() => cargar(l)} className={btn.secondary}>
									<Download className="size-4" /> Cargar
								</button>
							</li>
						))}
					</ul>
				)}
			</Modal>
		</div>
	);
}
