"use client";

// Configuración → Conexiones: la sesión del SISFE del estudio.
// El SISFE pide un CAPTCHA que solo funciona en su propia página, así que no
// se entra desde acá: la persona entra al SISFE como siempre y con el marcador
// "Enviar a Legalistas" le pasa la sesión (un token de 2 horas) a la
// plataforma. La clave del SISFE nunca pasa por la plataforma.

import { Check, Copy, ExternalLink, Loader2, RefreshCw, Scale, Unplug } from "lucide-react";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import Can from "@/components/auth/Can";
import { Button } from "@/components/ui/button";
import { SISFE_CONEXION_ENDPOINT, SISFE_SINCRONIZAR_ENDPOINT } from "@/constant/api-endpoints";
import { SUPERADMIN } from "@/constant/menu";
import { Role } from "@/constant/user";
import { apiErrorMessage } from "@/lib/api-error";

/** Espejo de SISFE_ROLES del backend: toda el área de Legales y la dirección. */
const SISFE_ROLES = [
	...SUPERADMIN,
	Role.GERENTE_GENERAL_COO,
	Role.DIRECTORA_AREA_LEGAL,
	Role.COORDINADOR_LEGAL,
	Role.ABOGADO_REPRESENTANTE,
	Role.ASISTENTE_LEGAL,
	Role.REFERENTES,
];

const SISFE_LOGIN = "https://sisfe.justiciasantafe.gov.ar/login";

export interface EstadoSisfe {
	conectado: boolean;
	sincronizando: boolean;
	conexion: {
		conectadoPor: { id: number; name: string } | null;
		conectadoEl: string;
		venceEl: string;
		matricula: string | null;
		nombre: string | null;
	} | null;
	ultimaSincronizacion: string | null;
	ultimoError: string | null;
	expedientesVinculados: number;
	expedientesConError: number;
}

const hora = (iso: string) =>
	new Date(iso).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
const fechaHora = (iso: string) =>
	new Date(iso).toLocaleString("es-AR", {
		day: "2-digit",
		month: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
	});

/**
 * Código del marcador. Corre en la página del SISFE: lee la sesión que el
 * SISFE guarda en localStorage ("currentUser") y abre la plataforma con el
 * token en el fragmento (#), que no viaja a ningún servidor.
 */
export function codigoMarcador(origen: string) {
	const destino = `${origen}/admin/sisfe/conectar#token=`;
	return `javascript:(()=>{if(location.hostname!=='sisfe.justiciasantafe.gov.ar'){alert('Usá este marcador estando dentro del SISFE.');return}let u=null;try{u=JSON.parse(localStorage.getItem('currentUser')||'null')}catch(e){}if(!u||!u.token){alert('Primero entrá al SISFE con tu usuario.');return}window.open('${destino}'+encodeURIComponent(u.token),'_blank')})()`;
}

export default function SisfeConexionCard() {
	const { data: session } = useSession();
	const token = session?.user?.accessToken;
	const [estado, setEstado] = useState<EstadoSisfe | null>(null);
	const [cargando, setCargando] = useState(true);
	const [accion, setAccion] = useState<"sync" | "off" | null>(null);
	const [copiado, setCopiado] = useState(false);
	const marcadorRef = useRef<HTMLAnchorElement>(null);
	const [codigo, setCodigo] = useState("");

	// React no deja poner un href "javascript:" en JSX: se pone a mano.
	useEffect(() => {
		const c = codigoMarcador(window.location.origin);
		setCodigo(c);
		marcadorRef.current?.setAttribute("href", c);
	}, [estado?.conectado]);

	const cargar = useCallback(async () => {
		if (!token) return;
		try {
			const res = await fetch(SISFE_CONEXION_ENDPOINT, {
				headers: { Authorization: `Bearer ${token}` },
			});
			if (!res.ok) throw new Error(await apiErrorMessage(res, "No se pudo leer el estado del SISFE"));
			setEstado(await res.json());
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "No se pudo leer el estado del SISFE");
		} finally {
			setCargando(false);
		}
	}, [token]);

	useEffect(() => {
		cargar();
	}, [cargar]);

	// Mientras sincroniza, se refresca solo.
	useEffect(() => {
		if (!estado?.sincronizando) return;
		const t = setInterval(cargar, 5000);
		return () => clearInterval(t);
	}, [estado?.sincronizando, cargar]);

	const sincronizar = async () => {
		if (!token) return;
		setAccion("sync");
		try {
			const res = await fetch(SISFE_SINCRONIZAR_ENDPOINT, {
				method: "POST",
				headers: { Authorization: `Bearer ${token}` },
			});
			if (!res.ok) throw new Error(await apiErrorMessage(res, "No se pudo sincronizar"));
			toast.success("Sincronizando el SISFE");
			setEstado((e) => (e ? { ...e, sincronizando: true } : e));
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "No se pudo sincronizar");
		} finally {
			setAccion(null);
		}
	};

	const desconectar = async () => {
		if (!token) return;
		setAccion("off");
		try {
			const res = await fetch(SISFE_CONEXION_ENDPOINT, {
				method: "DELETE",
				headers: { Authorization: `Bearer ${token}` },
			});
			if (!res.ok) throw new Error(await apiErrorMessage(res, "No se pudo desconectar"));
			setEstado(await res.json());
			toast.success("SISFE desconectado");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "No se pudo desconectar");
		} finally {
			setAccion(null);
		}
	};

	const copiar = async () => {
		await navigator.clipboard.writeText(codigo);
		setCopiado(true);
		setTimeout(() => setCopiado(false), 2000);
	};

	const c = estado?.conexion;

	return (
		<div className="rounded-xl border border-border p-4 space-y-4">
			<div className="flex items-center justify-between gap-3">
				<div className="flex items-center gap-3">
					<div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
						<Scale className="h-5 w-5 text-foreground" />
					</div>
					<div>
						<p className="text-sm font-medium text-foreground">SISFE · Poder Judicial de Santa Fe</p>
						<p className="text-xs text-muted-foreground">
							{cargando
								? "Cargando…"
								: estado?.conectado && c
									? `Conectado por ${c.conectadoPor?.name ?? "—"}${c.nombre ? ` con la cuenta de ${c.nombre}` : ""} · vence a las ${hora(c.venceEl)}`
									: "Sin conectar"}
						</p>
					</div>
				</div>
				{!cargando &&
					(estado?.conectado ? (
						<span className="flex items-center gap-1.5 text-xs font-medium text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/30 px-2.5 py-1 rounded-full">
							<div className="h-1.5 w-1.5 rounded-full bg-green-500" />
							Conectado
						</span>
					) : (
						<span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground bg-muted px-2.5 py-1 rounded-full">
							<div className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60" />
							Desconectado
						</span>
					))}
			</div>

			{estado && (
				<div className="grid gap-2 sm:grid-cols-3 text-xs">
					<div className="rounded-lg bg-muted/50 p-2.5">
						<p className="text-muted-foreground">Última sincronización</p>
						<p className="font-medium text-foreground mt-0.5">
							{estado.sincronizando
								? "Sincronizando ahora…"
								: estado.ultimaSincronizacion
									? fechaHora(estado.ultimaSincronizacion)
									: "Nunca"}
						</p>
					</div>
					<div className="rounded-lg bg-muted/50 p-2.5">
						<p className="text-muted-foreground">Expedientes vinculados</p>
						<p className="font-medium text-foreground mt-0.5">{estado.expedientesVinculados}</p>
					</div>
					<div className="rounded-lg bg-muted/50 p-2.5">
						<p className="text-muted-foreground">Sin vincular o con error</p>
						<p className="font-medium text-foreground mt-0.5">{estado.expedientesConError}</p>
					</div>
				</div>
			)}
			{estado?.ultimoError && (
				<p className="text-xs text-destructive">{estado.ultimoError}</p>
			)}

			<Can
				role={SISFE_ROLES}
				fallback={
					<p className="text-xs text-muted-foreground">
						La conexión con el SISFE la maneja el área de Legales.
					</p>
				}
			>
				{estado?.conectado ? (
					<div className="flex flex-wrap gap-2">
						<Button
							variant="outline"
							size="sm"
							onClick={sincronizar}
							disabled={accion !== null || estado.sincronizando}
							className="gap-1.5"
						>
							{accion === "sync" || estado.sincronizando ? (
								<Loader2 className="h-3.5 w-3.5 animate-spin" />
							) : (
								<RefreshCw className="h-3.5 w-3.5" />
							)}
							Sincronizar ahora
						</Button>
						<Button
							variant="outline"
							size="sm"
							onClick={desconectar}
							disabled={accion !== null}
							className="gap-1.5 text-destructive"
						>
							{accion === "off" ? (
								<Loader2 className="h-3.5 w-3.5 animate-spin" />
							) : (
								<Unplug className="h-3.5 w-3.5" />
							)}
							Desconectar
						</Button>
					</div>
				) : (
					<div className="space-y-3 text-sm">
						<p className="font-medium text-foreground">Cómo conectar</p>
						<ol className="list-decimal pl-5 space-y-2 text-muted-foreground">
							<li>
								<span className="text-foreground">La primera vez:</span> arrastrá este botón a la
								barra de marcadores del navegador.
								<div className="mt-2 flex flex-wrap items-center gap-2">
									{/* href "javascript:" puesto en el efecto de arriba */}
									<a
										ref={marcadorRef}
										onClick={(e) => {
											e.preventDefault();
											toast.info("Arrastralo a la barra de marcadores; no se usa desde acá.");
										}}
										className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground cursor-grab"
									>
										<Scale className="h-3.5 w-3.5" />
										Enviar a Legalistas
									</a>
									<Button variant="ghost" size="sm" onClick={copiar} className="gap-1.5 text-xs h-7">
										{copiado ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
										{copiado ? "Copiado" : "Copiar código"}
									</Button>
								</div>
								<p className="text-xs mt-1">
									Si no podés arrastrarlo: creá un marcador nuevo y pegá el código como dirección.
								</p>
							</li>
							<li>
								Entrá al{" "}
								<a
									href={SISFE_LOGIN}
									target="_blank"
									rel="noreferrer"
									className="text-primary underline-offset-2 hover:underline inline-flex items-center gap-0.5"
								>
									SISFE <ExternalLink className="h-3 w-3" />
								</a>{" "}
								con el usuario del estudio, como siempre.
							</li>
							<li>
								Ya adentro, tocá el marcador <span className="text-foreground">Enviar a Legalistas</span>.
								Se abre la plataforma y queda conectado por 2 horas.
							</li>
						</ol>
						<p className="text-xs text-muted-foreground">
							La clave del SISFE no pasa por la plataforma: solo la sesión, que vence sola. Mientras
							está conectado, los expedientes con CUIJ se sincronizan cada hora y los abogados de
							cada caso reciben aviso de las novedades.
						</p>
					</div>
				)}
			</Can>
		</div>
	);
}
