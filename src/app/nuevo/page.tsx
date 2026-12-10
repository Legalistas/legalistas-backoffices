"use client";

import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import InicioView, { type DashData } from "@/components/nuevo/InicioView";
import { DASHBOARD_LEGAL_STATS_ENDPOINT } from "@/constant/api-endpoints";

export default function NuevoInicio() {
	const { data: session } = useSession();
	const [data, setData] = useState<DashData | null>(null);
	const [loading, setLoading] = useState(true);
	const [filter, setFilter] = useState<"all" | "mine">("mine");

	const load = useCallback(async () => {
		const token = session?.user?.accessToken;
		if (!token) return;
		setLoading(true);
		try {
			const res = await fetch(`${DASHBOARD_LEGAL_STATS_ENDPOINT}?filter=${filter}`, {
				headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
			});
			if (res.ok) setData(await res.json());
		} catch (err) {
			console.error("Error cargando el inicio:", err);
		} finally {
			setLoading(false);
		}
	}, [session?.user?.accessToken, filter]);

	useEffect(() => {
		load();
	}, [load]);

	return (
		<InicioView
			data={data}
			loading={loading}
			firstName={session?.user?.name?.split(" ")[0] ?? ""}
			filter={filter}
			setFilter={setFilter}
			onRefresh={load}
		/>
	);
}
