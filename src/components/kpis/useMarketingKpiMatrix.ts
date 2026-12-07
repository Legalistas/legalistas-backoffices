"use client";

import { useSession } from "next-auth/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { MANUAL_KPIS_ENDPOINT } from "@/constant/api-endpoints";
import type {
	KpiMatrixRow,
	KpiMatrixSection,
	ManualKpiEntry,
} from "@/types/kpi";
import { porcentaje, promedio, type Serie, sumar, ultimo } from "./marketingTotals";
import {
	blankFuturePeriods,
	buildPeriodAxis,
	type PeriodMode,
} from "./periodMode";

// DPTO. MARKETING as in "Sección Marketing en BackOffice — Especificación
// para Sistemas" v2 (03/12/2026): one tab per business with the same table,
// rows in the spec's order. Every figure is loaded by Marketing with the
// pencil (manual KPIs); the calculated rows are worked out here.

/** Mirrors MARKETING_NEGOCIOS in backend constants/manual-kpis.ts. */
export const MARKETING_NEGOCIOS = [
	{ id: "legalistas", label: "Legalistas", prefix: "mkt_" },
	{ id: "taller", label: "Taller Andereggen", prefix: "mkt_taller_" },
	{ id: "brixar", label: "Brixar", prefix: "mkt_brixar_" },
] as const;

export type MarketingNegocio = (typeof MARKETING_NEGOCIOS)[number]["id"];

const CANALES_ORGANICOS = [
	["wa", "WhatsApp"],
	["fb", "Facebook"],
	["ig", "Instagram"],
	["tt", "TikTok"],
	["form", "Formularios"],
] as const;

async function fetchJson<T>(url: string, token: string): Promise<T | null> {
	try {
		const res = await fetch(url, {
			headers: { Authorization: `Bearer ${token}` },
		});
		if (!res.ok) return null;
		return (await res.json()) as T;
	} catch {
		return null;
	}
}

export interface UseMarketingKpiMatrixResult {
	sections: KpiMatrixSection[];
	loading: boolean;
	error: string | null;
	refresh: () => void;
	periodLabels: string[];
}

export function useMarketingKpiMatrix(
	year: number,
	mode: PeriodMode = { type: "year" },
	negocio: MarketingNegocio = "legalistas",
): UseMarketingKpiMatrixResult {
	const { data: session } = useSession();
	const [sections, setSections] = useState<KpiMatrixSection[]>([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const axis = useMemo(() => buildPeriodAxis(year, mode), [year, mode]);

	const load = useCallback(async () => {
		const token = session?.user?.accessToken;
		if (!token) return;

		setLoading(true);
		setError(null);

		try {
			const resp = await fetchJson<{ entries: ManualKpiEntry[] }>(
				`${MANUAL_KPIS_ENDPOINT}?area=marketing&from=${axis.from}&to=${axis.to}`,
				token,
			);
			// Without the figures the table would read as all empty months.
			if (!resp) throw new Error("manual-kpis");

			const prefix =
				MARKETING_NEGOCIOS.find((n) => n.id === negocio)?.prefix ?? "mkt_";
			const byKey = new Map<string, Serie>();
			for (const entry of resp.entries) {
				// FIX timezone: parseo directo del string YYYY-MM-DD para no caer
				// en el bug de `new Date(str).getMonth()` que en ART shift a mes previo.
				const m = axis.bucketIndex(String(entry.periodStart).slice(0, 10));
				if (m < 0) continue;
				const serie =
					byKey.get(entry.metricKey) ?? new Array<number | null>(axis.size).fill(null);
				serie[m] = (serie[m] ?? 0) + Number(entry.value ?? 0);
				byKey.set(entry.metricKey, serie);
			}
			const manual = (campo: string): Serie =>
				byKey.get(`${prefix}${campo}`) ?? new Array(axis.size).fill(null);

			/** A pencil row; `accumulated` only where the total is not a sum. */
			const editable = (
				campo: string,
				label: string,
				extra: Partial<KpiMatrixRow> = {},
			): KpiMatrixRow => ({
				key: campo,
				label,
				format: "number",
				editable: true,
				sourceKey: `${prefix}${campo}`,
				monthlyValues: manual(campo),
				...extra,
			});
			const seguidores = (campo: string, label: string) =>
				editable(campo, label, { accumulated: ultimo(manual(campo)) });
			const promedioMensual = (campo: string, label: string) =>
				editable(campo, label, { accumulated: promedio(manual(campo), 0) });
			const tasa = (campo: string, label: string) =>
				editable(campo, label, {
					format: "percent",
					accumulated: promedio(manual(campo)),
				});

			const organico = (tipo: "consultas" | "factibles" | "ventas") =>
				sumar(...CANALES_ORGANICOS.map(([c]) => manual(`org_${c}_${tipo}`)));
			const consultasOrganicas = organico("consultas");
			const factiblesOrganicas = organico("factibles");

			const matrix: KpiMatrixSection[] = [
				{
					key: "produccion-contenido",
					label: "1. Producción de contenido",
					subSections: [
						{
							key: "contenido-publicado",
							label: "Contenido publicado",
							rows: [
								editable("reels", "Reels"),
								editable("posteos", "Diseño (posteos y carruseles)"),
								editable("historia", "Historias"),
								{
									key: "contenido-total",
									label: "TOTAL contenido",
									format: "number",
									monthlyValues: sumar(
										manual("reels"),
										manual("posteos"),
										manual("historia"),
									),
								},
							],
						},
					],
				},
				{
					key: "consultas-organicas",
					label: "2. Consultas orgánicas",
					subSections: [
						...CANALES_ORGANICOS.map(([c, canal]) => ({
							key: `org-${c}`,
							label: canal,
							rows: [
								editable(`org_${c}_consultas`, `Consultas ${canal}`),
								editable(`org_${c}_factibles`, `Factibles ${canal}`),
								editable(`org_${c}_ventas`, `Ventas ${canal}`),
							],
						})),
						{
							key: "org-total",
							label: "Total orgánico",
							rows: [
								{
									key: "org-consultas-total",
									label: "Consultas orgánicas totales",
									format: "number",
									monthlyValues: consultasOrganicas,
								},
								{
									key: "org-factibles-total",
									label: "Factibles orgánicas totales",
									format: "number",
									monthlyValues: factiblesOrganicas,
								},
								{
									key: "org-ventas-total",
									label: "Ventas orgánicas totales",
									format: "number",
									monthlyValues: organico("ventas"),
								},
								{
									key: "org-factibilidad",
									label: "% Factibilidad orgánica",
									format: "percent",
									...porcentaje(factiblesOrganicas, consultasOrganicas),
								},
							],
						},
					],
				},
				{
					key: "consultas-pagas",
					label: "3. Consultas pagas (SEM / pauta)",
					subSections: [
						{
							key: "pagas-resultados",
							label: "Resultados",
							rows: [
								editable("consultas_pagas", "Consultas pagas"),
								editable("factibles_pagas", "Factibles pagas"),
								editable("ventas_pagas", "Ventas pagas"),
								{
									key: "pagas-factibilidad",
									label: "% Factibilidad",
									format: "percent",
									...porcentaje(manual("factibles_pagas"), manual("consultas_pagas")),
								},
							],
						},
					],
				},
				{
					key: "estadisticas-rrss",
					label: "4. Estadísticas RRSS",
					subSections: [
						{
							key: "rrss-instagram",
							label: "Instagram",
							rows: [
								seguidores("ig_seguidores", "Seguidores Instagram"),
								promedioMensual("ig_alcance", "Alcance Instagram"),
								editable("ig_interacciones", "Interacciones Instagram"),
								tasa("ig_engagement", "Engagement rate Instagram"),
								editable("ig_visitas_perfil", "Visitas al perfil Instagram"),
								tasa("ig_retencion", "% Retención Instagram"),
							],
						},
						{
							key: "rrss-facebook",
							label: "Facebook",
							rows: [
								seguidores("fb_seguidores", "Seguidores Facebook"),
								promedioMensual("fb_alcance", "Espectadores Facebook"),
								editable("fb_interacciones", "Interacciones Facebook"),
								editable("fb_visualizaciones", "Visualizaciones Facebook"),
								tasa("fb_engagement", "Engagement rate Facebook"),
								editable("fb_visitas_perfil", "Visitas al perfil Facebook"),
								tasa("fb_retencion", "% Retención Facebook"),
							],
						},
						{
							key: "rrss-tiktok",
							label: "TikTok",
							rows: [
								seguidores("tt_seguidores", "Seguidores TikTok"),
								promedioMensual("tt_alcance", "Espectadores TikTok"),
								editable("tt_interacciones", "Interacciones TikTok"),
								editable("tt_visualizaciones", "Visualizaciones TikTok"),
								tasa("tt_engagement", "Engagement rate TikTok"),
								editable("tt_visitas_perfil", "Visitas al perfil TikTok"),
							],
						},
					],
				},
				{
					key: "seo",
					label: "5. SEO",
					subSections: [
						{
							key: "seo-google-web",
							label: "Google y sitio web",
							rows: [
								editable("seo_posicion_google", "Posición media en Google", {
									accumulated: promedio(manual("seo_posicion_google"), 1),
								}),
								editable("seo_impresiones", "Impresiones totales"),
								editable("seo_clics_totales", "Clics totales"),
								{
									key: "seo-ctr",
									label: "CTR frío",
									format: "percent",
									...porcentaje(manual("seo_clics_totales"), manual("seo_impresiones")),
								},
								editable("seo_visitas", "Visitas"),
								editable("seo_usuarios_nuevos", "Usuarios nuevos"),
								editable("blog_articulos", "Blog (artículos publicados)"),
								editable("seo_usuarios_canal", "Usuarios por canal"),
							],
						},
					],
				},
			];

			setSections(blankFuturePeriods(matrix, axis.elapsed));
		} catch (err) {
			console.error("Error loading Marketing KPI matrix:", err);
			setSections([]);
			setError("No se pudieron cargar los KPIs de Marketing");
		} finally {
			setLoading(false);
		}
	}, [session?.user?.accessToken, axis, negocio]);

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
