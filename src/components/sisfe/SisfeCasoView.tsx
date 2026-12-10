"use client";

// Pestaña SISFE de la causa: por cada expediente con CUIJ, sus novedades en el
// SISFE (las trae la sincronización; ver Configuración → Conexiones).

import { AlertTriangle, Bell, FileText, Gavel, Loader2, Scale } from "lucide-react";
import { PJ_MOVIMIENTO_EVENTO } from "@/components/notification-provider";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { SISFE_CASO_ENDPOINT } from "@/constant/api-endpoints";
import { apiErrorMessage } from "@/lib/api-error";

interface NovedadSisfe {
	id: number;
	fecha: string | null;
	tabla: string | null;
	esResolucion: boolean;
	esNotificacion: boolean;
	novedad: string;
	observacion: string | null;
	createdAt: string;
}

interface ExpedienteSisfe {
	fileId: number;
	titulo: string | null;
	cuij: string | null;
	/** Lo que se busca en el SISFE ("CUIJ …" o "expediente 1234/2024"), o null. */
	referencia: string | null;
	sisfe: {
		idSisfe: number | null;
		caratula: string | null;
		organismo: string | null;
		sincronizadoEl: string | null;
		error: string | null;
		novedades: NovedadSisfe[];
	} | null;
}

const fecha = (iso: string | null) =>
	iso ? new Date(iso).toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" }) : "—";

// Novedades que llegaron en los últimos 3 días: se marcan como nuevas.
const RECIENTE_MS = 3 * 24 * 60 * 60 * 1000;

export function SisfeCasoView({ caseId }: { caseId: number | string }) {
	const { data: session } = useSession();
	const token = session?.user?.accessToken;
	const [expedientes, setExpedientes] = useState<ExpedienteSisfe[] | null>(null);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (!token) return;
		let cancelado = false;
		const cargar = async () => {
			try {
				const res = await fetch(SISFE_CASO_ENDPOINT(caseId), {
					headers: { Authorization: `Bearer ${token}` },
				});
				if (!res.ok) throw new Error(await apiErrorMessage(res, "No se pudo cargar el SISFE"));
				const data = await res.json();
				if (!cancelado) {
					setExpedientes(data);
					setError(null);
				}
			} catch (err) {
				if (!cancelado) setError(err instanceof Error ? err.message : "No se pudo cargar el SISFE");
			}
		};
		cargar();
		// Se actualiza sola: cuando llega el aviso de un movimiento y, por si este
		// usuario no recibe los avisos del caso, cada 2 minutos con la pestaña a la vista.
		const intervalo = setInterval(() => {
			if (document.visibilityState === "visible") cargar();
		}, 2 * 60_000);
		window.addEventListener(PJ_MOVIMIENTO_EVENTO, cargar);
		return () => {
			cancelado = true;
			clearInterval(intervalo);
			window.removeEventListener(PJ_MOVIMIENTO_EVENTO, cargar);
		};
	}, [caseId, token]);

	if (error) return <p className="p-4 text-sm text-destructive">{error}</p>;
	if (!expedientes) {
		return (
			<div className="flex justify-center py-12">
				<Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
			</div>
		);
	}

	const conCuij = expedientes.filter((e) => e.cuij?.trim());
	if (!conCuij.length) {
		return (
			<div className="p-6 text-center text-sm text-muted-foreground">
				Ningún expediente de esta causa tiene CUIJ. Cargalo en Expedientes para
				traer sus novedades del SISFE.
			</div>
		);
	}

	return (
		<div className="space-y-6 p-4">
			{conCuij.map((e) => (
				<div key={e.fileId} className="rounded-xl border border-border">
					<div className="flex flex-wrap items-start justify-between gap-2 border-b border-border p-4">
						<div>
							<p className="text-sm font-semibold text-foreground">
								{e.sisfe?.caratula || e.titulo || "Expediente"}
							</p>
							<p className="text-xs text-muted-foreground mt-0.5">
								{e.referencia ?? `CUIJ ${e.cuij}`}
								{e.sisfe?.organismo ? ` · ${e.sisfe.organismo}` : ""}
							</p>
						</div>
						<p className="text-xs text-muted-foreground">
							{e.sisfe?.sincronizadoEl
								? `Sincronizado el ${new Date(e.sisfe.sincronizadoEl).toLocaleString("es-AR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}`
								: "Todavía no sincronizado"}
						</p>
					</div>

					{!e.referencia ? (
						<Aviso>
							El campo CUIJ no tiene un CUIJ (11 dígitos) ni un número/año: corregilo en Expedientes para
							buscarlo en el SISFE.
						</Aviso>
					) : e.sisfe?.error ? (
						<Aviso>{e.sisfe.error}</Aviso>
					) : !e.sisfe ? (
						<p className="p-4 text-sm text-muted-foreground">
							Se va a traer en la próxima sincronización. Si el SISFE no está conectado, conectalo en{" "}
							<Link href="/admin/profile?tab=connections" className="text-primary hover:underline">
								Configuración → Conexiones
							</Link>
							.
						</p>
					) : e.sisfe.novedades.length === 0 ? (
						<p className="p-4 text-sm text-muted-foreground">Sin novedades en el SISFE.</p>
					) : (
						<ul className="divide-y divide-border">
							{e.sisfe.novedades.map((n) => {
								const reciente = Date.now() - new Date(n.createdAt).getTime() < RECIENTE_MS;
								const Icono = n.esNotificacion ? Bell : n.esResolucion ? Gavel : n.tabla === "CARGO" ? FileText : Scale;
								return (
									<li key={n.id} className="flex gap-3 p-4">
										<Icono
											className={`h-4 w-4 mt-0.5 shrink-0 ${n.esNotificacion ? "text-destructive" : "text-muted-foreground"}`}
										/>
										<div className="min-w-0 flex-1">
											<div className="flex flex-wrap items-center gap-2">
												<span className="text-xs text-muted-foreground tabular-nums">{fecha(n.fecha)}</span>
												<span className="text-sm font-medium text-foreground">{n.novedad}</span>
												{n.esNotificacion && (
													<span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-semibold text-destructive">
														Notificación
													</span>
												)}
												{reciente && (
													<span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
														Nueva
													</span>
												)}
											</div>
											{n.observacion && (
												<p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{n.observacion}</p>
											)}
										</div>
									</li>
								);
							})}
						</ul>
					)}
				</div>
			))}
		</div>
	);
}

function Aviso({ children }: { children: React.ReactNode }) {
	return (
		<p className="flex items-start gap-2 p-4 text-sm text-amber-700 dark:text-amber-400">
			<AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
			{children}
		</p>
	);
}
