"use client";

import { Loader2, Phone, Video } from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DASHBOARD_PENDING_VIDEO_CALLS_ENDPOINT } from "@/constant/api-endpoints";
import { apiErrorMessage } from "@/lib/api-error";

// Panel de Ventas (04/12/2026, reemplaza "Eventos por confirmar"): las
// videollamadas de todo el equipo que todavía no se hicieron, de hoy en
// adelante, con horario, abogado y vendedora.

interface Videollamada {
	id: number;
	fecha: string;
	confirmada: boolean;
	leadId: number;
	cliente: string;
	telefono: string | null;
	vendedora: string;
	abogado: string;
}

const TZ = "America/Argentina/Buenos_Aires";

const horario = (iso: string) =>
	new Date(iso).toLocaleString("es-AR", {
		weekday: "short",
		day: "2-digit",
		month: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		timeZone: TZ,
	});

function diasHasta(iso: string): number {
	const dia = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: TZ });
	return Math.round(
		(new Date(dia(new Date(iso))).getTime() - new Date(dia(new Date())).getTime()) / 86_400_000,
	);
}

export default function VideollamadasPendientes() {
	const { data: session } = useSession();
	const token = session?.user?.accessToken;
	const [llamadas, setLlamadas] = useState<Videollamada[] | null>(null);

	useEffect(() => {
		if (!token) return;
		let vigente = true;
		fetch(DASHBOARD_PENDING_VIDEO_CALLS_ENDPOINT, { headers: { Authorization: `Bearer ${token}` } })
			.then(async (res) => {
				if (!res.ok) throw new Error(await apiErrorMessage(res, "Error al cargar las videollamadas"));
				return (await res.json()) as { data: Videollamada[] };
			})
			.then((json) => vigente && setLlamadas(json.data))
			.catch((err) => {
				if (!vigente) return;
				toast.error(err instanceof Error ? err.message : "Error al cargar las videollamadas");
				setLlamadas([]);
			});
		return () => {
			vigente = false;
		};
	}, [token]);

	return (
		<Card>
			<CardHeader className="pb-3">
				<CardTitle className="flex items-center gap-2 text-base">
					<Video className="h-5 w-5 text-primary" aria-hidden />
					Videollamadas pendientes
					{llamadas && llamadas.length > 0 && (
						<span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-700">
							{llamadas.length}
						</span>
					)}
				</CardTitle>
				<p className="text-xs text-muted-foreground">
					Todo el equipo, de hoy en adelante. Salen de la lista cuando se marcan como realizadas o se cancelan.
				</p>
			</CardHeader>
			<CardContent>
				{llamadas === null ? (
					<div className="flex justify-center py-8">
						<Loader2 className="h-5 w-5 animate-spin text-primary" />
					</div>
				) : llamadas.length === 0 ? (
					<p className="py-6 text-center text-sm text-muted-foreground">
						No hay videollamadas pendientes.
					</p>
				) : (
					<ul className="max-h-[28rem] divide-y divide-border overflow-y-auto">
						{llamadas.map((v) => {
							const dias = diasHasta(v.fecha);
							return (
								<li key={v.id} className="py-3">
									<div className="flex flex-wrap items-center gap-2">
										<Link href={`/admin/crm/leads/${v.leadId}`} className="truncate font-medium hover:underline">
											{v.cliente}
										</Link>
										<span
											className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
												dias <= 0 ? "bg-red-100 text-red-700" : "bg-muted text-muted-foreground"
											}`}
										>
											{dias <= 0 ? "Hoy" : dias === 1 ? "Mañana" : `En ${dias} días`} · {horario(v.fecha)}
										</span>
										<span
											className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
												v.confirmada ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
											}`}
										>
											{v.confirmada ? "Confirmada" : "Sin confirmar"}
										</span>
									</div>
									<div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
										<span>Abogado: {v.abogado}</span>
										<span>Vendedora: {v.vendedora}</span>
										{v.telefono && (
											<span className="inline-flex items-center gap-1">
												<Phone className="h-3 w-3" aria-hidden />
												{v.telefono}
											</span>
										)}
									</div>
								</li>
							);
						})}
					</ul>
				)}
			</CardContent>
		</Card>
	);
}
