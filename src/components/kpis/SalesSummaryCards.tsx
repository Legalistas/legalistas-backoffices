"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { StatsCards } from "@/components/reports/sales";
import type { SalesStatsCard } from "@/components/reports/sales";
import { Skeleton } from "@/components/ui/skeleton";
import { STATISTICS_CRM_ALL_ENDPOINT } from "@/constant/api-endpoints";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Summary cards at the top of the sales KPIs (requerimiento de Ventas,
 * 02/12/2026; they came from the old "Análisis de ventas" report). Same
 * calculation as before; the period is the board's: the year, or the month
 * in the weekly view, compared with the previous one.
 */
export default function SalesSummaryCards({
	year,
	month,
}: {
	year: number;
	month?: number;
}) {
	const { data: session } = useSession();
	// undefined = loading, null = could not load.
	const [stats, setStats] = useState<SalesStatsCard | null | undefined>();

	useEffect(() => {
		const token = session?.user?.accessToken;
		if (!token) return;
		const desde = month ? `${year}-${pad(month)}-01` : `${year}-01-01`;
		const hasta = month
			? `${year}-${pad(month)}-${pad(new Date(year, month, 0).getDate())}`
			: `${year}-12-31`;
		let vigente = true;
		setStats(undefined);
		fetch(`${STATISTICS_CRM_ALL_ENDPOINT}?startDate=${desde}&endDate=${hasta}`, {
			headers: { Authorization: `Bearer ${token}` },
		})
			.then((res) => (res.ok ? res.json() : null))
			.then((json) => vigente && setStats(json?.statsCard ?? null))
			.catch(() => vigente && setStats(null));
		return () => {
			vigente = false;
		};
	}, [session?.user?.accessToken, year, month]);

	if (stats === null) return null;
	if (stats === undefined) {
		return (
			<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
				{[0, 1, 2, 3].map((i) => (
					<Skeleton key={i} className="h-28" />
				))}
			</div>
		);
	}
	return <StatsCards data={stats} />;
}
