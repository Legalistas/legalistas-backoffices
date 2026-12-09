"use client";

// Destino del marcador "Enviar a Legalistas": recibe el token del SISFE en el
// fragmento (#token=…), que no viaja a ningún servidor, y lo pasa al backend.

import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { SISFE_CONEXION_ENDPOINT } from "@/constant/api-endpoints";
import { apiErrorMessage } from "@/lib/api-error";
import type { EstadoSisfe } from "./SisfeConexionCard";

type Paso =
	| { tipo: "conectando" }
	| { tipo: "listo"; estado: EstadoSisfe }
	| { tipo: "error"; mensaje: string };

export default function SisfeConectar() {
	const { data: session, status } = useSession();
	const [paso, setPaso] = useState<Paso>({ tipo: "conectando" });
	const enviado = useRef(false);

	useEffect(() => {
		if (status === "loading" || enviado.current) return;
		const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
		// Saca el token de la barra de direcciones y del historial.
		window.history.replaceState(null, "", window.location.pathname);
		if (!token) {
			setPaso({
				tipo: "error",
				mensaje: "No llegó la sesión del SISFE. Usá el marcador estando dentro del SISFE.",
			});
			return;
		}
		const accessToken = session?.user?.accessToken;
		if (!accessToken) {
			setPaso({ tipo: "error", mensaje: "Iniciá sesión en la plataforma y volvé a tocar el marcador." });
			return;
		}
		enviado.current = true;
		(async () => {
			try {
				const res = await fetch(SISFE_CONEXION_ENDPOINT, {
					method: "POST",
					headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
					body: JSON.stringify({ token }),
				});
				if (!res.ok) throw new Error(await apiErrorMessage(res, "No se pudo conectar el SISFE"));
				setPaso({ tipo: "listo", estado: await res.json() });
			} catch (err) {
				setPaso({
					tipo: "error",
					mensaje: err instanceof Error ? err.message : "No se pudo conectar el SISFE",
				});
			}
		})();
	}, [status, session?.user?.accessToken]);

	return (
		<div className="flex min-h-[60vh] items-center justify-center p-6">
			<div className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-center space-y-4">
				{paso.tipo === "conectando" && (
					<>
						<Loader2 className="mx-auto h-10 w-10 animate-spin text-primary" />
						<p className="text-sm font-medium">Conectando el SISFE…</p>
					</>
				)}
				{paso.tipo === "listo" && (
					<>
						<CheckCircle2 className="mx-auto h-10 w-10 text-green-600" />
						<div>
							<p className="text-base font-semibold">SISFE conectado</p>
							<p className="text-sm text-muted-foreground mt-1">
								{paso.estado.conexion?.nombre ? `Cuenta de ${paso.estado.conexion.nombre}. ` : ""}
								Se están sincronizando los expedientes; los abogados reciben aviso de las novedades.
								{paso.estado.conexion?.venceEl &&
									` La sesión vence a las ${new Date(paso.estado.conexion.venceEl).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })}.`}
							</p>
						</div>
						<p className="text-xs text-muted-foreground">Ya podés cerrar esta pestaña.</p>
					</>
				)}
				{paso.tipo === "error" && (
					<>
						<XCircle className="mx-auto h-10 w-10 text-destructive" />
						<p className="text-sm">{paso.mensaje}</p>
					</>
				)}
				{paso.tipo !== "conectando" && (
					<Button asChild variant="outline" size="sm">
						<Link href="/admin/profile?tab=connections">Ver en Configuración</Link>
					</Button>
				)}
			</div>
		</div>
	);
}
