"use client";

// Configuración → Conexiones → Asistente por WhatsApp (requerimientos agente v1.5, 2.1): cada
// persona del equipo vincula su número pidiendo un código y mandándolo desde
// su teléfono al número del agente. El mensaje llega con su número, así que
// queda confirmado que es suyo.

import { Bot, CheckCircle2, Copy, Loader2, RefreshCw } from "lucide-react";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AGENTE_MI_VINCULO_ENDPOINT } from "@/constant/api-endpoints";
import { apiErrorMessage } from "@/lib/api-error";
import type { CodigoVinculo, MiVinculo } from "./types";

const waLink = (numero: string, texto: string) =>
	`https://wa.me/${numero.replace(/\D/g, "")}?text=${encodeURIComponent(texto)}`;

export default function AgenteWhatsappSection() {
	const { data: session } = useSession();
	const token = session?.user?.accessToken;
	const [estado, setEstado] = useState<MiVinculo | null>(null);
	const [cargando, setCargando] = useState(true);
	const [enviando, setEnviando] = useState(false);

	const cargar = useCallback(async () => {
		if (!token) return;
		try {
			const res = await fetch(AGENTE_MI_VINCULO_ENDPOINT, {
				headers: { Authorization: `Bearer ${token}` },
			});
			if (!res.ok) throw new Error(await apiErrorMessage(res, "No se pudo cargar el asistente"));
			setEstado(await res.json());
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "No se pudo cargar el asistente");
		} finally {
			setCargando(false);
		}
	}, [token]);

	useEffect(() => {
		cargar();
	}, [cargar]);

	// Mientras hay un código pendiente, se fija cada 5 s si ya llegó el mensaje.
	const pendiente = !!estado?.codigo;
	useEffect(() => {
		if (!pendiente) return;
		const t = setInterval(cargar, 5000);
		return () => clearInterval(t);
	}, [pendiente, cargar]);

	const accion = async (ruta: "codigo" | "desactivar") => {
		if (!token) return;
		setEnviando(true);
		try {
			const res = await fetch(`${AGENTE_MI_VINCULO_ENDPOINT}/${ruta}`, {
				method: "POST",
				headers: { Authorization: `Bearer ${token}` },
			});
			if (!res.ok) throw new Error(await apiErrorMessage(res, "No se pudo completar"));
			if (ruta === "codigo") {
				const c: CodigoVinculo = await res.json();
				setEstado((e) => (e ? { ...e, codigo: { codigo: c.codigo, expira: c.expira } } : e));
			} else {
				setEstado(await res.json());
				toast.success("Tu número dejó de estar vinculado al asistente");
			}
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "No se pudo completar");
		} finally {
			setEnviando(false);
		}
	};

	if (cargando) {
		return (
			<div className="flex justify-center py-10">
				<Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
			</div>
		);
	}
	if (!estado) return null;

	const activo = estado.vinculos.find((v) => v.activo);
	const mensaje = estado.codigo ? `vincular ${estado.codigo.codigo}` : "";

	return (
		<div className="space-y-5 max-w-xl">
			<div className="flex items-start gap-3">
				<Bot className="h-8 w-8 text-primary shrink-0" />
				<p className="text-sm text-muted-foreground">
					Escribile o mandale audios al asistente por WhatsApp para ver tus tareas y tu agenda, crear
					tareas, buscar causas o cargar notas. También te manda el resumen del día a las 7:00 y te
					avisa 30 minutos antes de cada audiencia o evento.
				</p>
			</div>

			{estado.modo === "apagado" && (
				<p className="text-sm rounded-md border border-border bg-muted/40 p-3">
					El asistente todavía no está habilitado.
				</p>
			)}

			{activo && (
				<div className="rounded-lg border border-border p-4 space-y-3">
					<div className="flex items-center gap-2">
						<CheckCircle2 className="h-5 w-5 text-green-600" />
						<span className="text-sm font-medium">Vinculado al {activo.telefono}</span>
						<Badge variant="outline" className="text-[10px]">
							Activo
						</Badge>
					</div>
					{estado.numero && (
						<p className="text-sm text-muted-foreground">
							El asistente te responde desde el{" "}
							<a
								className="text-primary underline"
								href={waLink(estado.numero, "Hola")}
								target="_blank"
								rel="noreferrer"
							>
								{estado.numero}
							</a>
							. Agendalo como contacto.
						</p>
					)}
					<div className="flex gap-2 flex-wrap">
						<Button
							variant="outline"
							size="sm"
							disabled={enviando}
							onClick={() => accion("codigo")}
						>
							Cambié de teléfono
						</Button>
						<Button
							variant="ghost"
							size="sm"
							className="text-destructive"
							disabled={enviando}
							onClick={() => accion("desactivar")}
						>
							Desvincular
						</Button>
					</div>
				</div>
			)}

			{estado.modo !== "apagado" && estado.codigo && (
				<div className="rounded-lg border border-primary/40 bg-primary/5 p-4 space-y-3">
					<p className="text-sm font-medium">
						Mandá este mensaje por WhatsApp desde tu teléfono
						{estado.numero ? ` al ${estado.numero}` : " al número del asistente"}:
					</p>
					<div className="flex items-center gap-2">
						<code className="rounded bg-background border border-border px-3 py-2 text-lg font-semibold tracking-wider">
							{mensaje}
						</code>
						<Button
							variant="ghost"
							size="icon"
							title="Copiar"
							onClick={() => {
								navigator.clipboard.writeText(mensaje);
								toast.success("Copiado");
							}}
						>
							<Copy className="h-4 w-4" />
						</Button>
					</div>
					<div className="flex gap-2 flex-wrap items-center">
						{estado.numero && (
							<Button asChild size="sm">
								<a href={waLink(estado.numero, mensaje)} target="_blank" rel="noreferrer">
									Abrir WhatsApp
								</a>
							</Button>
						)}
						<Button variant="ghost" size="sm" disabled={enviando} onClick={() => accion("codigo")}>
							<RefreshCw className="h-4 w-4 mr-1" /> Otro código
						</Button>
						<span className="text-xs text-muted-foreground flex items-center gap-1">
							<Loader2 className="h-3 w-3 animate-spin" /> Esperando el mensaje · vence a las{" "}
							{new Date(estado.codigo.expira).toLocaleTimeString("es-AR", {
								hour: "2-digit",
								minute: "2-digit",
							})}
						</span>
					</div>
				</div>
			)}

			{estado.modo !== "apagado" && !activo && !estado.codigo && (
				<Button disabled={enviando} onClick={() => accion("codigo")}>
					{enviando && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
					Vincular mi WhatsApp
				</Button>
			)}
		</div>
	);
}
