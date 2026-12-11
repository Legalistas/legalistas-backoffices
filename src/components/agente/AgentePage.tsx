"use client";

// Módulo Agente (requerimientos agente v1.5, 1.1), solo superadmin: las
// conversaciones de cada usuario con el agente, al lado lo que ejecutó (en qué
// app y en qué registro), la última gestión de cada uno, y los números vinculados.

import {
	Bot,
	CheckCircle2,
	ExternalLink,
	Loader2,
	Mic,
	Plus,
	RefreshCw,
	XCircle,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
	AGENTE_CONVERSACIONES_ENDPOINT,
	AGENTE_ESTADO_ENDPOINT,
	AGENTE_VINCULOS_ENDPOINT,
	USERS_ENDPOINT,
} from "@/constant/api-endpoints";
import { apiErrorMessage } from "@/lib/api-error";
import {
	type Conversacion,
	type EstadoAgente,
	fechaHora,
	MODO_LABEL,
	NOMBRE_HERRAMIENTA,
	type ResumenConversacion,
	type Vinculo,
} from "./types";

function useApi() {
	const { data: session } = useSession();
	const token = session?.user?.accessToken;
	const pedir = useCallback(
		async <T,>(url: string, init?: RequestInit): Promise<T> => {
			const res = await fetch(url, {
				...init,
				headers: {
					Authorization: `Bearer ${token}`,
					"Content-Type": "application/json",
					...(init?.headers ?? {}),
				},
			});
			if (!res.ok) throw new Error(await apiErrorMessage(res, "No se pudo completar"));
			return res.json();
		},
		[token],
	);
	return { token, pedir };
}

const avisarError = (err: unknown) =>
	toast.error(err instanceof Error ? err.message : "No se pudo completar");

// ── Conversaciones ──────────────────────────────────────────────────────────

function Conversaciones() {
	const { token, pedir } = useApi();
	const [lista, setLista] = useState<ResumenConversacion[] | null>(null);
	const [elegido, setElegido] = useState<number | null>(null);
	const [detalle, setDetalle] = useState<Conversacion | null>(null);

	const cargarLista = useCallback(() => {
		if (!token) return;
		pedir<ResumenConversacion[]>(AGENTE_CONVERSACIONES_ENDPOINT)
			.then((l) => {
				setLista(l);
				setElegido((e) => e ?? l[0]?.usuario.id ?? null);
			})
			.catch(avisarError);
	}, [token, pedir]);

	useEffect(cargarLista, [cargarLista]);

	useEffect(() => {
		if (!token || !elegido) return;
		setDetalle(null);
		pedir<Conversacion>(`${AGENTE_CONVERSACIONES_ENDPOINT}/${elegido}?limite=200`)
			.then(setDetalle)
			.catch(avisarError);
	}, [token, elegido, pedir]);

	if (!lista) return <Cargando />;
	if (!lista.length) {
		return (
			<p className="text-sm text-muted-foreground py-10 text-center">
				Todavía nadie habló con el agente.
			</p>
		);
	}

	return (
		<div className="grid gap-4 lg:grid-cols-[260px_1fr_340px]">
			<div className="space-y-1">
				<div className="flex justify-end">
					<Button variant="ghost" size="sm" onClick={cargarLista}>
						<RefreshCw className="h-4 w-4" />
					</Button>
				</div>
				{lista.map((c) => (
					<button
						type="button"
						key={c.usuario.id}
						onClick={() => setElegido(c.usuario.id)}
						className={`w-full text-left rounded-md border p-3 transition-colors ${
							elegido === c.usuario.id
								? "border-primary bg-primary/5"
								: "border-border hover:bg-muted/40"
						}`}
					>
						<p className="text-sm font-medium truncate">{c.usuario.name}</p>
						{c.ultimoMensaje && (
							<p className="text-xs text-muted-foreground truncate">
								{c.ultimoMensaje.direccion === "SALIENTE" ? "Agente: " : ""}
								{c.ultimoMensaje.texto}
							</p>
						)}
						{c.ultimaGestion && (
							<p className="text-[11px] text-muted-foreground mt-1">
								Última gestión:{" "}
								{NOMBRE_HERRAMIENTA[c.ultimaGestion.herramienta] ?? c.ultimaGestion.herramienta} ·{" "}
								{fechaHora(c.ultimaGestion.createdAt)}
							</p>
						)}
					</button>
				))}
			</div>

			{!detalle ? (
				<Cargando />
			) : (
				<>
					<div className="rounded-lg border border-border bg-muted/20 p-3 space-y-2 max-h-[70vh] overflow-y-auto">
						{detalle.mensajes.map((m) => (
							<div
								key={m.id}
								className={`flex ${m.direccion === "ENTRANTE" ? "justify-start" : "justify-end"}`}
							>
								<div
									className={`max-w-[85%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap ${
										m.direccion === "ENTRANTE"
											? "bg-background border border-border"
											: "bg-primary/10"
									}`}
								>
									{m.esAudio && (
										<span className="flex items-center gap-1 text-[11px] text-muted-foreground mb-1">
											<Mic className="h-3 w-3" /> Audio transcripto
										</span>
									)}
									{m.texto}
									<p className="text-[10px] text-muted-foreground mt-1 text-right">
										{fechaHora(m.createdAt)}
									</p>
								</div>
							</div>
						))}
					</div>

					<div className="space-y-2 max-h-[70vh] overflow-y-auto">
						<p className="text-sm font-semibold">Gestiones realizadas</p>
						{!detalle.gestiones.length && (
							<p className="text-xs text-muted-foreground">Sin gestiones.</p>
						)}
						{detalle.gestiones.map((g) => (
							<div key={g.id} className="rounded-md border border-border p-2.5 text-xs space-y-1">
								<div className="flex items-center gap-1.5">
									{g.ok ? (
										<CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
									) : (
										<XCircle className="h-3.5 w-3.5 text-destructive" />
									)}
									<span className="font-medium">
										{NOMBRE_HERRAMIENTA[g.herramienta] ?? g.herramienta}
									</span>
									{g.escritura && (
										<Badge variant="outline" className="text-[9px] px-1 py-0">
											cambio
										</Badge>
									)}
									<span className="ml-auto text-muted-foreground">{fechaHora(g.createdAt)}</span>
								</div>
								<p className="text-muted-foreground capitalize">{g.app}</p>
								{!g.ok && g.resultado && (
									<p className="text-destructive break-words">{g.resultado}</p>
								)}
								{g.link && (
									<a
										href={g.link}
										target="_blank"
										rel="noreferrer"
										className="inline-flex items-center gap-1 text-primary underline"
									>
										Ver registro <ExternalLink className="h-3 w-3" />
									</a>
								)}
							</div>
						))}
					</div>
				</>
			)}
		</div>
	);
}

// ── Vínculos ────────────────────────────────────────────────────────────────

function Vinculos() {
	const { token, pedir } = useApi();
	const [vinculos, setVinculos] = useState<Vinculo[] | null>(null);
	const [busqueda, setBusqueda] = useState("");
	const [usuarios, setUsuarios] = useState<{ id: number; name: string }[]>([]);
	const [userId, setUserId] = useState<number | null>(null);
	const [telefono, setTelefono] = useState("");
	const [guardando, setGuardando] = useState(false);

	const cargar = useCallback(() => {
		if (!token) return;
		pedir<Vinculo[]>(AGENTE_VINCULOS_ENDPOINT).then(setVinculos).catch(avisarError);
	}, [token, pedir]);
	useEffect(cargar, [cargar]);

	useEffect(() => {
		if (!token || busqueda.trim().length < 2) {
			setUsuarios([]);
			return;
		}
		const t = setTimeout(() => {
			pedir<{ data: { id: number; name: string }[] }>(
				`${USERS_ENDPOINT}?search=${encodeURIComponent(busqueda.trim())}&limit=10`,
			)
				.then((r) => setUsuarios(r.data))
				.catch(() => setUsuarios([]));
		}, 300);
		return () => clearTimeout(t);
	}, [token, busqueda, pedir]);

	const crear = async () => {
		if (!userId || !telefono.trim()) return;
		setGuardando(true);
		try {
			await pedir(AGENTE_VINCULOS_ENDPOINT, {
				method: "POST",
				body: JSON.stringify({ userId, telefono }),
			});
			toast.success("Número vinculado");
			setTelefono("");
			setBusqueda("");
			setUserId(null);
			cargar();
		} catch (err) {
			avisarError(err);
		} finally {
			setGuardando(false);
		}
	};

	const cambiar = async (v: Vinculo, activo: boolean) => {
		try {
			await pedir(`${AGENTE_VINCULOS_ENDPOINT}/${v.id}`, {
				method: "PATCH",
				body: JSON.stringify({ activo }),
			});
			cargar();
		} catch (err) {
			avisarError(err);
		}
	};

	return (
		<div className="space-y-6">
			<div className="rounded-lg border border-border p-4 space-y-3 max-w-2xl">
				<p className="text-sm font-semibold">Vincular un número a mano</p>
				<p className="text-xs text-muted-foreground">
					Cada uno también lo puede hacer solo desde Configuración → Conexiones → Asistente por WhatsApp, con un código
					que confirma que el número es suyo.
				</p>
				<div className="grid gap-2 sm:grid-cols-2">
					<div className="space-y-1">
						<Input
							placeholder="Buscar persona del equipo"
							value={busqueda}
							onChange={(e) => {
								setBusqueda(e.target.value);
								setUserId(null);
							}}
						/>
						{!userId && usuarios.length > 0 && (
							<div className="rounded-md border border-border bg-popover max-h-48 overflow-y-auto">
								{usuarios.map((u) => (
									<button
										type="button"
										key={u.id}
										className="block w-full text-left px-3 py-1.5 text-sm hover:bg-muted"
										onClick={() => {
											setUserId(u.id);
											setBusqueda(u.name);
										}}
									>
										{u.name}
									</button>
								))}
							</div>
						)}
					</div>
					<Input
						placeholder="Celular (ej. 3492 609000)"
						value={telefono}
						onChange={(e) => setTelefono(e.target.value)}
					/>
				</div>
				<Button size="sm" disabled={!userId || !telefono.trim() || guardando} onClick={crear}>
					{guardando ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Plus className="h-4 w-4 mr-1" />}
					Vincular
				</Button>
			</div>

			{!vinculos ? (
				<Cargando />
			) : (
				<div className="rounded-lg border border-border divide-y divide-border max-w-2xl">
					{!vinculos.length && (
						<p className="text-sm text-muted-foreground p-4">No hay números vinculados.</p>
					)}
					{vinculos.map((v) => (
						<div key={v.id} className="flex items-center gap-3 p-3">
							<div className="flex-1 min-w-0">
								<p className="text-sm font-medium truncate">{v.user.name}</p>
								<p className="text-xs text-muted-foreground">
									+{v.waId} · desde {fechaHora(v.createdAt)}
								</p>
							</div>
							<span className="text-xs text-muted-foreground">{v.activo ? "Activo" : "Inactivo"}</span>
							<Switch checked={v.activo} onCheckedChange={(on) => cambiar(v, on)} />
						</div>
					))}
				</div>
			)}
		</div>
	);
}

// ── Estado ──────────────────────────────────────────────────────────────────

function Estado() {
	const { token, pedir } = useApi();
	const [estado, setEstado] = useState<EstadoAgente | null>(null);
	useEffect(() => {
		if (token) pedir<EstadoAgente>(AGENTE_ESTADO_ENDPOINT).then(setEstado).catch(avisarError);
	}, [token, pedir]);
	if (!estado) return <Cargando />;
	return (
		<div className="space-y-4 max-w-2xl">
			<div className="grid gap-3 sm:grid-cols-3">
				<Dato titulo="Modo" valor={MODO_LABEL[estado.modo]} />
				<Dato titulo="Número" valor={estado.numero ?? "—"} />
				<Dato titulo="IA" valor={`${estado.proveedor} · ${estado.modelo}`} />
			</div>
			<div className="rounded-lg border border-border divide-y divide-border">
				{estado.herramientas.map((h) => (
					<div key={h.nombre} className="p-3 text-sm">
						<div className="flex items-center gap-2">
							<span className="font-medium">{NOMBRE_HERRAMIENTA[h.nombre] ?? h.nombre}</span>
							<Badge variant="outline" className="text-[10px] capitalize">
								{h.app}
							</Badge>
							{h.escritura && (
								<Badge variant="outline" className="text-[10px]">
									modifica
								</Badge>
							)}
						</div>
						<p className="text-xs text-muted-foreground mt-0.5">{h.descripcion}</p>
					</div>
				))}
			</div>
		</div>
	);
}

const Dato = ({ titulo, valor }: { titulo: string; valor: string }) => (
	<div className="rounded-lg border border-border p-3">
		<p className="text-xs text-muted-foreground">{titulo}</p>
		<p className="text-sm font-semibold mt-0.5 break-words">{valor}</p>
	</div>
);

const Cargando = () => (
	<div className="flex justify-center py-10">
		<Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
	</div>
);

export default function AgentePage() {
	return (
		<div className="flex flex-col gap-4">
			<div className="flex items-center gap-2">
				<Bot className="h-6 w-6 text-primary" />
				<h1 className="text-xl font-bold tracking-tight">Agente IA por WhatsApp</h1>
			</div>
			<Tabs defaultValue="conversaciones">
				<TabsList>
					<TabsTrigger value="conversaciones">Conversaciones</TabsTrigger>
					<TabsTrigger value="vinculos">Números vinculados</TabsTrigger>
					<TabsTrigger value="estado">Estado</TabsTrigger>
				</TabsList>
				<TabsContent value="conversaciones" className="mt-4">
					<Conversaciones />
				</TabsContent>
				<TabsContent value="vinculos" className="mt-4">
					<Vinculos />
				</TabsContent>
				<TabsContent value="estado" className="mt-4">
					<Estado />
				</TabsContent>
			</Tabs>
		</div>
	);
}
