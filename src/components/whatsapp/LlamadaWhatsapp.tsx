"use client";

import type { Call, Device } from "@twilio/voice-sdk";
import { Mic, MicOff, Phone, PhoneOff } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { WHATSAPP_ENDPOINT } from "@/constant/api-endpoints";

// WhatsApp calls from the inbox (voice only: Meta has no video yet). The
// browser is a Twilio Voice SDK client; every open inbox rings for an incoming
// call and the first to answer takes it. Outgoing calls need the client's
// permission first ("Pedir permiso"). Backend: modules/whatsapp/llamadas.ts.

type Fase = "entrante" | "conectando" | "en-curso";

interface LlamadaActual {
	fase: Fase;
	nombre: string;
	numero: string;
	inicio: number | null;
	silenciado: boolean;
}

const tokenDeVoz = async (accessToken: string) => {
	const res = await fetch(`${WHATSAPP_ENDPOINT}/llamadas/token`, {
		headers: { Authorization: `Bearer ${accessToken}` },
	});
	const body = await res.json().catch(() => ({}));
	if (!res.ok) throw new Error(body.error || body.message || `Error ${res.status}`);
	return (body as { data: { token: string; habilitadas?: boolean } }).data;
};

/** Meta has not enabled calling on the number yet (backend: llamadasHabilitadas). */
const SIN_HABILITAR =
	"WhatsApp todavía no habilitó las llamadas en nuestro número: Meta pide un límite de 2.000 conversaciones por día. Por ahora solo se puede escribir.";

/** Readable text for a Voice SDK error instead of "ConnectionError (31005): …". */
const motivoLlamada = (err: { code?: number; message?: string }) => {
	if (err.code === 31005 || err.code === 31003)
		return "La llamada no se pudo conectar. Puede que el cliente no haya dado permiso para que lo llamemos, o que WhatsApp todavía no tenga habilitadas las llamadas en el número.";
	if (err.code === 31401 || err.code === 31208) return "El navegador no tiene permiso para usar el micrófono.";
	if (err.code === 31000 || err.code === 31009) return "Se cortó la conexión con el servidor de llamadas. Probá de nuevo.";
	return err.message ?? "Error de la llamada.";
};

/** Twilio Voice device of the inbox: places, receives and controls one call at a time. */
export function useLlamadas(accessToken: string | undefined) {
	const deviceRef = useRef<Device | null>(null);
	const callRef = useRef<Call | null>(null);
	const [actual, setActual] = useState<LlamadaActual | null>(null);
	/** null = ready; text = why calls are not available (e.g. not configured on the server). */
	const [noDisponible, setNoDisponible] = useState<string | null>("Conectando el teléfono…");

	const terminar = useCallback(() => {
		callRef.current = null;
		setActual(null);
	}, []);

	const seguir = useCallback(
		(call: Call) => {
			callRef.current = call;
			call.on("accept", () => setActual((a) => (a ? { ...a, fase: "en-curso", inicio: Date.now() } : a)));
			call.on("disconnect", terminar);
			call.on("cancel", terminar);
			call.on("reject", terminar);
			call.on("error", (err: { code?: number; message?: string }) => {
				console.error("[llamadas]", err.code, err.message);
				toast.error(motivoLlamada(err));
				terminar();
			});
		},
		[terminar],
	);

	useEffect(() => {
		if (!accessToken) return;
		let cancelado = false;
		(async () => {
			try {
				const [{ Device: TwilioDevice, Call: TwilioCall }, voz] = await Promise.all([
					import("@twilio/voice-sdk"),
					tokenDeVoz(accessToken),
				]);
				if (cancelado) return;
				if (voz.habilitadas === false) {
					setNoDisponible(SIN_HABILITAR);
					return;
				}
				const device = new TwilioDevice(voz.token, {
					codecPreferences: [TwilioCall.Codec.Opus, TwilioCall.Codec.PCMU],
					closeProtection: "Hay una llamada en curso. ¿Salir igual?",
				});
				device.on("tokenWillExpire", () => {
					tokenDeVoz(accessToken)
						.then((v) => device.updateToken(v.token))
						.catch(() => {});
				});
				device.on("incoming", (call: Call) => {
					// Busy: this inbox lets it go; another one can answer it.
					if (callRef.current) {
						call.ignore();
						return;
					}
					const numero = call.customParameters.get("waId") ?? call.parameters.From?.replace(/\D/g, "") ?? "";
					setActual({
						fase: "entrante",
						nombre: call.customParameters.get("nombre") || `+${numero}`,
						numero,
						inicio: null,
						silenciado: false,
					});
					seguir(call);
				});
				device.on("error", (err: { message?: string }) => console.error("[llamadas]", err.message));
				await device.register();
				deviceRef.current = device;
				setNoDisponible(null);
			} catch (err) {
				if (!cancelado) setNoDisponible((err as Error).message);
			}
		})();
		return () => {
			cancelado = true;
			deviceRef.current?.destroy();
			deviceRef.current = null;
		};
	}, [accessToken, seguir]);

	const llamar = useCallback(
		async (waId: string, nombre: string) => {
			const device = deviceRef.current;
			if (!device || callRef.current) return;
			setActual({ fase: "conectando", nombre, numero: waId, inicio: null, silenciado: false });
			try {
				seguir(await device.connect({ params: { To: waId } }));
			} catch (err) {
				toast.error(motivoLlamada(err as { code?: number; message?: string }));
				terminar();
			}
		},
		[seguir, terminar],
	);

	const atender = () => callRef.current?.accept();
	const rechazar = () => {
		callRef.current?.reject();
		terminar();
	};
	const colgar = () => {
		callRef.current?.disconnect();
		terminar();
	};
	const silenciar = () => {
		const call = callRef.current;
		if (!call) return;
		call.mute(!call.isMuted());
		setActual((a) => (a ? { ...a, silenciado: call.isMuted() } : a));
	};

	return { actual, noDisponible, llamar, atender, rechazar, colgar, silenciar };
}

const duracion = (desde: number) => {
	const s = Math.floor((Date.now() - desde) / 1000);
	return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** Floating bar with the incoming or ongoing call. */
export function BarraLlamada({ llamadas }: { llamadas: ReturnType<typeof useLlamadas> }) {
	const { actual, atender, rechazar, colgar, silenciar } = llamadas;
	const [, tic] = useState(0);
	useEffect(() => {
		if (actual?.fase !== "en-curso") return;
		const i = setInterval(() => tic((n) => n + 1), 1000);
		return () => clearInterval(i);
	}, [actual?.fase]);
	if (!actual) return null;

	return (
		<div
			role="status"
			aria-live="polite"
			className="fixed bottom-4 right-4 z-50 flex w-[calc(100%-2rem)] max-w-sm items-center gap-3 rounded-xl border border-border bg-card p-3 shadow-lg"
		>
			<span
				className={
					actual.fase === "entrante"
						? "flex h-10 w-10 shrink-0 animate-pulse items-center justify-center rounded-full bg-green-600 text-white"
						: "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-600 text-white"
				}
			>
				<Phone className="h-5 w-5" />
			</span>
			<div className="min-w-0 flex-1">
				<p className="truncate text-sm font-semibold text-foreground">{actual.nombre}</p>
				<p className="text-xs text-muted-foreground">
					{actual.fase === "entrante"
						? "Llamada de WhatsApp entrante"
						: actual.fase === "conectando"
							? "Llamando por WhatsApp…"
							: `En llamada · ${actual.inicio ? duracion(actual.inicio) : "0:00"}`}
				</p>
			</div>
			{actual.fase === "entrante" ? (
				<>
					<Button size="icon" variant="destructive" aria-label="Rechazar" title="Rechazar" onClick={rechazar}>
						<PhoneOff className="h-4 w-4" />
					</Button>
					<Button
						size="icon"
						className="bg-green-600 text-white hover:bg-green-700"
						aria-label="Atender"
						title="Atender"
						onClick={atender}
					>
						<Phone className="h-4 w-4" />
					</Button>
				</>
			) : (
				<>
					{actual.fase === "en-curso" && (
						<Button
							size="icon"
							variant="outline"
							aria-label={actual.silenciado ? "Activar micrófono" : "Silenciar"}
							title={actual.silenciado ? "Activar micrófono" : "Silenciar"}
							onClick={silenciar}
						>
							{actual.silenciado ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
						</Button>
					)}
					<Button size="icon" variant="destructive" aria-label="Colgar" title="Colgar" onClick={colgar}>
						<PhoneOff className="h-4 w-4" />
					</Button>
				</>
			)}
		</div>
	);
}
