"use client";

import { useSession } from "next-auth/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
	KPI_LEGAL_ENDPOINT,
	MANUAL_KPIS_ENDPOINT,
} from "@/constant/api-endpoints";
import type {
	KpiLegalData,
	KpiMatrixRow,
	KpiMatrixSection,
	KpiResponse,
	ManualKpiEntry,
} from "@/types/kpi";
import {
	blankFuturePeriods,
	buildPeriodAxis,
	type PeriodMode,
} from "./periodMode";

// ─── Helpers ──────────────────────────────────────────────────────────

async function fetchJson<T>(url: string, token: string): Promise<T | null> {
	try {
		const res = await fetch(url, {
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${token}`,
			},
		});
		if (!res.ok) return null;
		return (await res.json()) as T;
	} catch {
		return null;
	}
}

// ─── Hook ─────────────────────────────────────────────────────────────

export interface UseKpiMatrixDataResult {
	sections: KpiMatrixSection[];
	loading: boolean;
	error: string | null;
	refresh: () => void;
	/** Labels de las columnas de período. */
	periodLabels: string[];
}

export function useKpiMatrixData(
	year: number,
	mode: PeriodMode = { type: "year" },
): UseKpiMatrixDataResult {
	const { data: session } = useSession();
	const [sections, setSections] = useState<KpiMatrixSection[]>([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	// Memoizamos para estabilizar identidad — sin esto el useCallback abajo
	// se regenera en cada render y dispara refetch infinito.
	const axis = useMemo(() => buildPeriodAxis(year, mode), [year, mode]);
	const ZEROS = axis.zeros;

	const load = useCallback(async () => {
		const token = session?.user?.accessToken;
		if (!token) return;

		setLoading(true);
		setError(null);

		try {
			// N llamadas paralelas a /kpis/legal (una por columna de período) +
			// 1 a /manual-kpis para todo el rango.
			const legalPromises = axis.queries.map((qs) =>
				fetchJson<KpiResponse<KpiLegalData>>(
					`${KPI_LEGAL_ENDPOINT}?${qs}`,
					token,
				),
			);

			const manualPromise = fetchJson<{ entries: ManualKpiEntry[] }>(
				`${MANUAL_KPIS_ENDPOINT}?from=${axis.from}&to=${axis.to}`,
				token,
			);

			const [legalResults, manualResp] = await Promise.all([
				Promise.all(legalPromises),
				manualPromise,
			]);
			const manualEntries = manualResp?.entries ?? [];

			// ── Extraer valores mensuales del backend ───────────────────
			// Las métricas estratégicas, y de las operativas solo lo que sale de
			// ellas o de la DB (planilla de Legales, 02/12/2026): el resto se carga a mano.
			const cierres = ZEROS();
			const cierresReps = ZEROS();
			const capitalTotal = ZEROS();
			const capitalReps = ZEROS();
			// Users with the representative role, by the month they were created.
			const repsNuevos = ZEROS();

			// Abogados internos (para las sub-filas por abogado).
			const internalLawyerNames = new Map<number, string>();

			for (let i = 0; i < axis.size; i++) {
				const result = legalResults[i];
				if (!result?.data) continue;
				const d = result.data;

				cierres[i] = d.cierres.total;
				cierresReps[i] = d.cierres.representantes;
				capitalTotal[i] = d.cierres.capitalTotal;
				capitalReps[i] = d.cierres.capitalRepresentantes;
				repsNuevos[i] = d.representantes.nuevosDelPeriodo;

				for (const lawyer of d.porAbogadoInterno) {
					internalLawyerNames.set(lawyer.userId, lawyer.name);
				}
			}

			// ── Manuales (catálogo MANUAL_KPIS del backend) ─────────────
			const manualByKey = new Map<string, (number | null)[]>();
			const manualByKeyUser = new Map<
				string,
				Map<number, { name: string; monthly: (number | null)[] }>
			>();

			for (const entry of manualEntries) {
				// FIX timezone: `new Date("2026-07-01").getMonth()` en ART (UTC-3)
				// devuelve Junio en vez de Julio porque Node/browser parsea el
				// string como UTC medianoche → 21:00 ART del día anterior.
				// Parseo directo del string YYYY-MM-DD sin conversión de TZ.
				const iso = String(entry.periodStart).slice(0, 10);
				// En year → índice del mes; en month-weeks → índice de la semana.
				const m = axis.bucketIndex(iso);
				if (m < 0) continue; // fuera del rango visible
				const value = Number(entry.value ?? 0);

				if (!manualByKey.has(entry.metricKey)) {
					manualByKey.set(entry.metricKey, ZEROS());
				}
				const arr = manualByKey.get(entry.metricKey);
				if (arr) arr[m] = (arr[m] ?? 0) + value;

				if (entry.userId && entry.user) {
					if (!manualByKeyUser.has(entry.metricKey)) {
						manualByKeyUser.set(entry.metricKey, new Map());
					}
					const userMap = manualByKeyUser.get(entry.metricKey);
					if (!userMap) continue;
					if (!userMap.has(entry.userId)) {
						userMap.set(entry.userId, {
							name: entry.user.name,
							monthly: ZEROS(),
						});
					}
					const userEntry = userMap.get(entry.userId);
					if (!userEntry) continue;
					userEntry.monthly[m] = (userEntry.monthly[m] ?? 0) + value;
				}
			}

			const manual = (key: string) => manualByKey.get(key) ?? ZEROS();

			// ── Ayudas para las filas calculadas ────────────────────────
			const total = (vs: (number | null)[]) =>
				vs.slice(0, axis.elapsed).reduce<number>((t, v) => t + (v ?? 0), 0);
			const sumar = (filas: (number | null)[][]) =>
				ZEROS().map((_, i) => filas.reduce<number>((t, f) => t + (f[i] ?? 0), 0));
			const restar = (a: (number | null)[], b: (number | null)[]) =>
				a.map((v, i) => (v ?? 0) - (b[i] ?? 0));
			// a / b mes a mes (0 sin denominador), y su acumulado = total(a) / total(b).
			const cociente = (a: (number | null)[], b: (number | null)[], escala = 1) => ({
				monthlyValues: a.map((v, i) => (b[i] ? ((v ?? 0) / (b[i] as number)) * escala : 0)),
				accumulated: total(b) ? (total(a) / total(b)) * escala : 0,
			});

			// Valores del momento (sin movimiento, negociaciones activas, tasa de
			// éxito, causas activas, total de representantes): el acumulado es el
			// último dato, no la suma de los meses.
			const ultimo = (vs: (number | null)[]) =>
				vs.slice(0, axis.elapsed).findLast((v) => v !== null) ?? null;

			// Métricas operativas: manuales (24/11/2026, pedido de Legales). Arrancan
			// en 0 y se cargan en la planilla con las claves "legal_ajuste_<clave>".
			const cargaManual = (clave: string, userId?: number) => {
				const sourceKey = `legal_ajuste_${clave}`;
				return {
					editable: true,
					sourceKey,
					sourceUserId: userId,
					monthlyValues:
						userId === undefined
							? manual(sourceKey)
							: (manualByKeyUser.get(sourceKey)?.get(userId)?.monthly ??
								ZEROS()),
				};
			};
			const mSinMov60 = cargaManual("casos_sin_mov_60");
			const mSinMov90 = cargaManual("casos_sin_mov_90");
			const mNegocActivas = cargaManual("negociaciones_activas");
			const mTasaExito = cargaManual("tasa_exito");
			const mIngJudiciales = cargaManual("ingresos_judiciales");
			const mIngSrt = cargaManual("ingresos_srt");
			const mIngReps = cargaManual("ingresos_reps");
			const mCobradasInterno = cargaManual("cobradas_interno");
			const mCobradasReps = cargaManual("cobradas_reps");
			const mRepsTotal = cargaManual("reps_total");
			// Ingresos del período = judiciales + SRT (la planilla los desglosa así).
			const ingresosTotal = sumar([
				mIngJudiciales.monthlyValues,
				mIngSrt.monthlyValues,
			]);

			// ── Por abogado ──────────────────────────────────────────────
			// Abogados internos activos + quien tenga datos cargados en la clave
			// (los que dejaron el estudio en el año siguen con sus meses).
			const personas = (...claves: string[]) => {
				// The "REPRESENTANTES" user (asistente_legal, a group placeholder) would
				// duplicate the Representantes row each group already has.
				const map = new Map(
					[...internalLawyerNames].filter(
						([, name]) => name.trim().toLowerCase() !== "representantes",
					),
				);
				for (const k of claves) {
					for (const [id, u] of manualByKeyUser.get(k) ?? []) map.set(id, u.name);
				}
				return Array.from(map, ([userId, name]) => ({ userId, name })).sort(
					(a, b) => a.name.localeCompare(b.name),
				);
			};
			const dePersona = (sourceKey: string, userId: number) =>
				manualByKeyUser.get(sourceKey)?.get(userId)?.monthly ?? ZEROS();
			const abog = (campo: string) => `legal_ajuste_abogado_${campo}`;
			const filasPersonas = (
				sourceKey: string,
				format: "number" | "currency" = "number",
				foto = false,
			): KpiMatrixRow[] =>
				personas(sourceKey).map(({ userId, name }) => {
					const monthlyValues = dePersona(sourceKey, userId);
					return {
						key: `${sourceKey}-${userId}`,
						label: name,
						indentLevel: 2,
						format,
						editable: true,
						sourceKey,
						sourceUserId: userId,
						monthlyValues,
						...(foto && { accumulated: ultimo(monthlyValues) }),
					};
				});
			// "Representantes" va primero en cada grupo, como en la planilla.
			const filaReps = (
				key: string,
				fila: Omit<KpiMatrixRow, "key" | "label">,
			): KpiMatrixRow => ({ key, label: "Representantes", indentLevel: 2, ...fila });

			const reunionesReps = cargaManual("reps_reunionesRealizadas");
			const ventasReps = cargaManual("reps_cierres");
			const reunionesSub = [
				filaReps("reuniones-reps", { format: "number", ...reunionesReps }),
				...filasPersonas(abog("reunionesRealizadas")),
			];
			const ventasSub = [
				filaReps("ventas-reps", { format: "number", ...ventasReps }),
				...filasPersonas(abog("cierres")),
			];
			const reunionesTotal = sumar(reunionesSub.map((f) => f.monthlyValues));
			const ventasTotal = sumar(ventasSub.map((f) => f.monthlyValues));
			// Tasa de conversión = ventas (poderes) / reuniones (videollamadas).
			const tasaSub: KpiMatrixRow[] = [
				filaReps("tasa-reps", {
					format: "percent",
					...cociente(ventasReps.monthlyValues, reunionesReps.monthlyValues, 100),
				}),
				...personas(abog("reunionesRealizadas"), abog("cierres")).map(
					({ userId, name }): KpiMatrixRow => ({
						key: `tasa-${userId}`,
						label: name,
						indentLevel: 2,
						format: "percent",
						...cociente(
							dePersona(abog("cierres"), userId),
							dePersona(abog("reunionesRealizadas"), userId),
							100,
						),
					}),
				),
			];
			const ingresosSub = [
				filaReps("ingresos-reps", { format: "number", ...mIngReps }),
				...filasPersonas(abog("ingresos")),
			];
			// Ticket por abogado: el acumulado es capital total / cierres totales;
			// los cierres de cada mes salen de capital / ticket.
			const ticketSub: KpiMatrixRow[] = [
				filaReps("ticket-reps", {
					format: "currency",
					...cociente(capitalReps, cierresReps),
				}),
				...filasPersonas(abog("ticketPromedio"), "currency").map((fila) => {
					const capital = dePersona(abog("capitalCerrado"), fila.sourceUserId as number);
					const cierresMes = capital.map((c, i) =>
						fila.monthlyValues[i] ? (c ?? 0) / (fila.monthlyValues[i] as number) : 0,
					);
					return { ...fila, accumulated: cociente(capital, cierresMes).accumulated };
				}),
			];
			const causasActivas = cargaManual("causas_activas");
			const causasActivasReps = cargaManual("reps_causasActivas");

			const telegramasPorTipo: KpiMatrixRow[] = [
				["tel-denuncia", "Denuncia", "legal_telegrams_denuncia"],
				["tel-alta", "Alta", "legal_telegrams_alta"],
				["tel-trat", "Tratamiento", "legal_telegrams_tratamiento"],
				["tel-otros", "Otros (rechazo)", "legal_telegrams_otros"],
			].map(([key, label, sourceKey]) => ({
				key,
				label,
				indentLevel: 2,
				format: "number",
				editable: true,
				sourceKey,
				monthlyValues: manual(sourceKey),
			}));

			// ── Armar secciones ─────────────────────────────────────────
			const matrix: KpiMatrixSection[] = [
				{
					key: "estrategicas",
					label: "Métricas estratégicas",
					subSections: [
						{
							key: "estrategicas-main",
							label: "Estratégicas",
							rows: [
								{
									key: "cierres-total",
									label: "Cantidad de cierres (administrativos y judiciales)",
									format: "number",
									monthlyValues: cierres,
								},
								{
									key: "capitales-cerrados",
									label: "Capitales cerrados",
									format: "currency",
									monthlyValues: capitalTotal,
								},
								{
									key: "cierres-rep",
									label: "Cierres por representantes",
									format: "number",
									monthlyValues: cierresReps,
								},
								{
									key: "capital-rep",
									label: "Capitales representantes",
									format: "currency",
									monthlyValues: capitalReps,
								},
								{
									key: "comentarios-positivos",
									label: "Nuevos comentarios positivos",
									format: "number",
									editable: true,
									sourceKey: "cx_google_reviews_positive",
									monthlyValues: manual("cx_google_reviews_positive"),
								},
								{
									// Loaded by hand (18/11/2026); it used to count the client portal accesses.
									key: "usuarios-app",
									label: "Usuarios de la APP",
									format: "number",
									editable: true,
									sourceKey: "legal_usuarios_app",
									monthlyValues: manual("legal_usuarios_app"),
								},
							],
						},
					],
				},
				{
					key: "operativas",
					label: "Métricas operativas",
					subSections: [
						{
							key: "control-legal",
							label: "Control del sistema legal",
							rows: [
								{
									key: "casos-sin-mov-60",
									label: "Casos sin movimientos por más de 60 días",
									format: "number",
									...mSinMov60,
									accumulated: ultimo(mSinMov60.monthlyValues),
								},
								{
									key: "casos-sin-mov-90",
									label: "Casos sin movimientos por más de 90 días",
									format: "number",
									...mSinMov90,
									accumulated: ultimo(mSinMov90.monthlyValues),
								},
								{
									key: "casos-total",
									label: "Cantidad de casos legalistas (ingresos del período)",
									format: "number",
									monthlyValues: ingresosTotal,
								},
								{
									key: "causas-neg",
									label: "Cantidad de causas en negociación (activas)",
									format: "number",
									...mNegocActivas,
									accumulated: ultimo(mNegocActivas.monthlyValues),
								},
								{
									key: "neg-iniciadas",
									label: "Negociaciones iniciadas en el período",
									format: "number",
									...cargaManual("negociaciones_iniciadas"),
								},
								{
									key: "neg-tasa-exito",
									label: "Tasa de éxito en negociaciones",
									format: "percent",
									...mTasaExito,
									accumulated: ultimo(mTasaExito.monthlyValues),
								},
							],
						},
						{
							key: "impacto-ingresos",
							label: "Impacto en ingresos",
							rows: [
								{
									key: "ing-casos-nuevos",
									label: "Ingresos de casos nuevos",
									format: "number",
									monthlyValues: ingresosTotal,
								},
								{
									key: "ing-judiciales",
									label: "Ingresos judiciales",
									format: "number",
									...mIngJudiciales,
								},
								{
									key: "ing-srt",
									label: "Ingresos SRT",
									format: "number",
									...mIngSrt,
								},
								{
									key: "ing-rafaela",
									label: "Rafaela",
									format: "number",
									...cargaManual("ingresos_rafaela"),
								},
								{
									key: "ing-reps",
									label: "Representantes",
									format: "number",
									...mIngReps,
								},
							],
						},
						{
							key: "impacto-cierres",
							label: "Impacto en cierres",
							rows: [
								{
									key: "c-jud",
									label: "Cierres judiciales",
									format: "number",
									...cargaManual("cierres_judiciales"),
								},
								{
									key: "c-srt",
									label: "Cierres SRT",
									format: "number",
									...cargaManual("cierres_srt"),
								},
								{
									key: "c-extra",
									label: "Cierres extrajudiciales",
									format: "number",
									...cargaManual("cierres_extrajudiciales"),
								},
								{
									// Rafaela = total menos representantes (estratégicas).
									key: "c-rafa",
									label: "Cierres Rafaela",
									format: "number",
									monthlyValues: restar(cierres, cierresReps),
								},
								{
									key: "capital-rafa",
									label: "Capital Rafaela",
									format: "currency",
									monthlyValues: restar(capitalTotal, capitalReps),
								},
								{
									// Total = Interno + Representantes, con lo cargado a mano en cada una.
									key: "cobradas",
									label: "Cantidad de causas cobradas",
									format: "number",
									monthlyValues: sumar([
										mCobradasInterno.monthlyValues,
										mCobradasReps.monthlyValues,
									]),
									subRows: [
										{
											key: "cobradas-interno",
											label: "Interno",
											indentLevel: 2,
											format: "number",
											...mCobradasInterno,
										},
										{
											key: "cobradas-reps",
											label: "Representantes",
											indentLevel: 2,
											format: "number",
											...mCobradasReps,
										},
									],
								},
								{
									key: "pct-cierres-activas",
									label: "Porcentaje de cierres sobre causas activas",
									format: "percent",
									...cargaManual("pct_cierres_activas"),
								},
								{
									// Capitales cerrados / cantidad de cierres.
									key: "ticket-promedio",
									label: "Ticket promedio por cierre",
									format: "currency",
									...cociente(capitalTotal, cierres),
								},
							],
						},
						{
							key: "cx",
							label: "Experiencia de cliente",
							rows: [
								{
									// Incluye los reclamos (la fila de reclamos se sacó).
									key: "consultas-bo",
									label: "Consultas atendidas por BO",
									format: "number",
									...cargaManual("consultas_bo"),
								},
								{
									key: "comentarios-pos-cx",
									label: "Comentarios positivos en Google",
									format: "number",
									editable: true,
									sourceKey: "cx_google_reviews_positive",
									monthlyValues: manual("cx_google_reviews_positive"),
								},
							],
						},
						{
							key: "red-reps",
							label: "Red de Representantes",
							rows: [
								{
									key: "reps-total",
									label: "Total de representantes",
									format: "number",
									...mRepsTotal,
									accumulated: ultimo(mRepsTotal.monthlyValues),
								},
								{
									key: "reps-nuevos",
									label: "Cantidad de representantes nuevos",
									format: "number",
									monthlyValues: repsNuevos,
								},
								{
									key: "reuniones-reps",
									label: "Cantidad de reuniones realizadas con representantes",
									format: "number",
									...cargaManual("reuniones_reps"),
								},
							],
						},
						{
							key: "equipo-interno",
							label: "Equipo interno",
							rows: [
								{
									key: "reuniones-interno",
									label: "Reuniones",
									format: "number",
									monthlyValues: reunionesTotal,
									subRows: reunionesSub,
								},
								{
									key: "ventas-por-abogado",
									label: "Ventas por abogado",
									format: "number",
									monthlyValues: ventasTotal,
									subRows: ventasSub,
								},
								{
									key: "conversion-interno",
									label: "Tasa de conversión",
									format: "percent",
									...cociente(ventasTotal, reunionesTotal, 100),
									subRows: tasaSub,
								},
								{
									key: "ingresos-por-abogado-interno",
									label: "Ingresos por abogado interno",
									format: "number",
									monthlyValues: sumar(ingresosSub.map((f) => f.monthlyValues)),
									subRows: ingresosSub,
								},
								{
									// Sin total: Representantes se superpone con los internos.
									key: "capital-interno",
									label: "Capital cerrado por abogado",
									format: "currency",
									monthlyValues: ZEROS(),
									subRows: [
										filaReps("capital-reps", {
											format: "currency",
											monthlyValues: capitalReps,
										}),
										...filasPersonas(abog("capitalCerrado"), "currency"),
									],
								},
								{
									key: "ticket-interno",
									label: "Ticket promedio por abogado",
									format: "currency",
									monthlyValues: ZEROS(),
									subRows: ticketSub,
								},
								{
									key: "causas-activas-interno",
									label: "Causas activas asignadas",
									format: "number",
									...causasActivas,
									accumulated: ultimo(causasActivas.monthlyValues),
									subRows: [
										filaReps("causas-activas-reps", {
											format: "number",
											...causasActivasReps,
											accumulated: ultimo(causasActivasReps.monthlyValues),
										}),
										...filasPersonas(abog("causasActivas"), "number", true),
									],
								},
								{
									key: "tel-responsables",
									label: "Telegramas responsables",
									format: "number",
									monthlyValues: manual("legal_telegrams_responsables"),
									subRows: filasPersonas("legal_telegrams_responsables"),
								},
								{
									key: "tel-tipo",
									label: "Telegramas por tipo (total)",
									format: "number",
									monthlyValues: sumar(telegramasPorTipo.map((f) => f.monthlyValues)),
									subRows: telegramasPorTipo,
								},
							],
						},
					],
				},
			];

			setSections(blankFuturePeriods(matrix, axis.elapsed));
		} catch (err) {
			console.error("Error loading KPI matrix:", err);
			setError("No se pudieron cargar los KPIs");
		} finally {
			setLoading(false);
		}
	}, [session?.user?.accessToken, axis, ZEROS]);

	useEffect(() => {
		load();
	}, [load]);

	return {
		sections,
		loading,
		error,
		refresh: load,
		periodLabels: axis.labels,
	};
}
