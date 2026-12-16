"use client";

import { ArrowLeft, ChevronDown, Loader2, MailWarning, MessageCircle, Phone, Pin, PinOff, Plus, Search, Send, Trash2, UserRound } from "lucide-react";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { EmojiPicker } from "@/components/common/EmojiPicker";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { SELLERS_ENDPOINT, WHATSAPP_ENDPOINT } from "@/constant/api-endpoints";
import { cn } from "@/lib/utils";
import Adjunto, { type MediaAdjunto } from "./Adjunto";
import LeadPanel from "./LeadPanel";
import NotasPanel from "./NotasPanel";
import { BarraLlamada, useLlamadas } from "./LlamadaWhatsapp";
import PlantillaForm from "./PlantillaForm";
import { ESTADO, motivoTwilio } from "./twilio-errores";

// WhatsApp inbox: conversation list and thread (stage 2) and free-text replies
// inside the 24 h window (stage 3). New messages come in by polling.

interface Conversacion {
	id: number;
	waId: string;
	profileName: string | null;
	lastMessageAt: string | null;
	unreadCount: number;
	/** The CRM lead with this number, if any. */
	leadId: number | null;
	/** New consultation of Potenciales (bot): its state. */
	potencial: string | null;
	/** "Campañas y agendas": the campaign it got (the chosen one, or the last); null = agenda only. */
	campana?: { id: number; nombre: string } | null;
	/** Our number in this conversation (digits), to tell lines apart. */
	linea: string | null;
	lastMessage: { body: string | null; direction: "INBOUND" | "OUTBOUND"; hasMedia: boolean } | null;
}

interface Mensaje {
	id: number;
	direction: "INBOUND" | "OUTBOUND";
	body: string | null;
	media: MediaAdjunto[] | null;
	status: string | null;
	errorCode: string | null;
	createdAt: string;
	sentBy: { name: string } | null;
	/** Set on the automatic replies (out of hours, greeting). */
	autoReply: string | null;
	/** Fijado en la conversación (como WhatsApp); null = no fijado. */
	pinnedAt: string | null;
}

interface Hilo {
	contact: {
		id: number;
		waId: string;
		profileName: string | null;
		lastInboundAt: string | null;
		/** The client wrote BAJA: no more automatic CRM templates. */
		optOutAt: string | null;
	};
	messages: Mensaje[];
}

/**
 * Inbox tabs (backend inbox.service BANDEJAS). New consultations by where they
 * came from; the rest by the last thing the client got. Contactos and
 * Automatizaciones were merged into Contactos (11/12/2026).
 */
const BANDEJAS = [
	{ valor: "pauta", texto: "Pauta", ayuda: "Consultas nuevas que llegaron por un anuncio (pagas)" },
	{ valor: "organicas", texto: "Orgánicas", ayuda: "Consultas nuevas sin anuncio" },
	{
		valor: "contactos",
		texto: "Contactos",
		ayuda: "Clientes, leads y números que ya estaban en la base, también los que recibieron un envío automático del CRM",
	},
	{
		valor: "campanas",
		texto: "Campañas y agendas",
		ayuda: "Contactos de las agendas o que recibieron una campaña: se quedan acá aunque se les conteste",
	},
] as const;
type Bandeja = (typeof BANDEJAS)[number]["valor"];
/** Legales has no new consultations (pauta / orgánicas): only these tabs. */
const BANDEJAS_LEGALES: readonly Bandeja[] = ["contactos", "campanas"];

/**
 * Top-level split (11/12/2026): Ventas and Legales never mix. Backend
 * inbox.service `area`: Legales = clients with an active case; Ventas = the
 * rest (leads and consultations). Each has its own tabs (BANDEJAS) and its own
 * agendas and campaigns.
 */
const AREAS = [
	{ valor: "ventas", texto: "Ventas", ayuda: "Leads, consultas nuevas, contactos y campañas" },
	{ valor: "legales", texto: "Legales", ayuda: "Clientes con un caso activo y campañas de Legales" },
] as const;
type Area = (typeof AREAS)[number]["valor"];
/** These roles open the inbox on Legales; everyone else on Ventas. */
const ROLES_LEGALES = ["directora_area_legal", "asistente_legal"];

const LECTURA = [
	{ valor: "", texto: "Todos" },
	{ valor: "no", texto: "No leídos" },
	{ valor: "si", texto: "Leídos" },
] as const;
type Lectura = (typeof LECTURA)[number]["valor"];

interface CampanaBandeja {
	id: number;
	nombre: string;
}

/** Campaign filter of "Campañas y agendas": "" all (grouped), "0" agenda only, or a campaign id. */
const SIN_CAMPANA = "0";

interface Grupo {
	clave: string;
	nombre: string;
	conversaciones: Conversacion[];
}

/** Groups the list by campaign, in the order of `campanas` (newest first), agenda-only last. */
const agrupar = (cs: Conversacion[], campanas: CampanaBandeja[]): Grupo[] => {
	const porClave = new Map<string, Grupo>();
	for (const c of cs) {
		const clave = c.campana ? String(c.campana.id) : SIN_CAMPANA;
		let g = porClave.get(clave);
		if (!g) {
			g = { clave, nombre: c.campana?.nombre ?? "Agendas, sin campaña", conversaciones: [] };
			porClave.set(clave, g);
		}
		g.conversaciones.push(c);
	}
	const orden = new Map(campanas.map((c, i) => [String(c.id), i]));
	const pos = (g: Grupo) => (g.clave === SIN_CAMPANA ? Number.MAX_SAFE_INTEGER : (orden.get(g.clave) ?? campanas.length));
	return [...porClave.values()].sort((a, b) => pos(a) - pos(b));
};

/** Our WhatsApp numbers (backend inbox.service, `linea`); "" = all of them. */
const LINEAS = [
	{ valor: "", texto: "Todas las líneas" },
	{ valor: "5491181240000", texto: "11 8124-0000 (pauta y orgánicas)" },
	{ valor: "5491126762939", texto: "11 2676-2939 (clientes y automatizaciones)" },
] as const;
type Linea = (typeof LINEAS)[number]["valor"];
/** Short label of the line a conversation came in on, for the list badge. */
const LINEA_NOMBRE = new Map<string, string>(LINEAS.map((l) => [l.valor, l.texto]));
const etiquetaLinea = (linea: string | null) => {
	if (!linea) return null;
	const t = LINEA_NOMBRE.get(linea);
	return t ? t.replace(/\s*\(.*$/, "") : `+${linea}`;
};

/** Badge of a Potenciales consultation (FACTIBLE already shows "Lead"). */
const POTENCIAL: Record<string, string> = {
	BOT: "Bot",
	DUDOSA: "Potencial: dudosa",
	TOMADA: "Potencial: tomada",
	NO_FACTIBLE: "Potencial: no factible",
	FUERA_DE_ALCANCE: "Potencial: fuera de alcance",
};

const LISTA_MS = 15_000;
const HILO_MS = 10_000;
const VENTANA_MS = 24 * 60 * 60 * 1000;

/** End of the 24 h free-text window, or null if it is closed. */
const finVentana = (lastInboundAt: string | null) => {
	if (!lastInboundAt) return null;
	const fin = new Date(new Date(lastInboundAt).getTime() + VENTANA_MS);
	return fin.getTime() > Date.now() ? fin : null;
};

const fechaHora = (d: string | Date) =>
	new Date(d).toLocaleString("es-AR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

const nombre = (c: { profileName: string | null; waId: string }) => c.profileName || `+${c.waId}`;

// Avatar: inicial + color fijo por contacto (WhatsApp/Twilio no expone la foto
// real de perfil). Color por estilo inline (no depende de Tailwind) y derivado
// del número para que no cambie.
const COLORES_AVATAR = [
	"#f43f5e",
	"#f97316",
	"#f59e0b",
	"#10b981",
	"#14b8a6",
	"#0ea5e9",
	"#6366f1",
	"#8b5cf6",
	"#d946ef",
	"#ec4899",
];
const colorAvatar = (seed: string) => {
	let h = 0;
	for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
	return COLORES_AVATAR[h % COLORES_AVATAR.length];
};
const inicial = (c: { profileName: string | null; waId: string }) =>
	(c.profileName?.trim()?.[0] || c.waId.slice(-2, -1) || "?").toUpperCase();
const AvatarContacto = ({ c, size = "default" }: { c: { profileName: string | null; waId: string }; size?: "default" | "lg" }) => {
	const px = size === "lg" ? 40 : 32;
	return (
		<span
			aria-hidden
			className="flex shrink-0 select-none items-center justify-center rounded-full font-medium text-white"
			style={{ width: px, height: px, fontSize: size === "lg" ? 15 : 13, backgroundColor: colorAvatar(c.waId) }}
		>
			{inicial(c)}
		</span>
	);
};

/** Today: the time; otherwise dd/mm. */
const cuando = (iso: string | null) => {
	if (!iso) return "";
	const d = new Date(iso);
	return d.toDateString() === new Date().toDateString()
		? d.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })
		: d.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit" });
};

export default function WhatsappInbox() {
	const { data: session } = useSession();
	const token = session?.user?.accessToken;
	const [conversaciones, setConversaciones] = useState<Conversacion[] | null>(null);
	const [busqueda, setBusqueda] = useState("");
	// Logged-in seller: starts on the conversations of her CRM leads, with "Ver todas"
	// (Jona, 04/11/2026). null until we know whether she is a seller.
	const miId = String(session?.user?.id ?? "");
	const [soyVendedora, setSoyVendedora] = useState<boolean | null>(null);
	const [soloMias, setSoloMias] = useState(true);
	const [bandeja, setBandeja] = useState<Bandeja>("contactos");
	const [areaElegida, setArea] = useState<Area | null>(null);
	const area: Area =
		areaElegida ?? (ROLES_LEGALES.includes(session?.user?.role?.toLowerCase?.() ?? "") ? "legales" : "ventas");
	// Ventas uses every BANDEJA; Legales only BANDEJAS_LEGALES.
	const enVentas = area === "ventas";
	const bandejas = enVentas ? BANDEJAS : BANDEJAS.filter((b) => BANDEJAS_LEGALES.includes(b.valor));
	const [lectura, setLectura] = useState<Lectura>("");
	const [campana, setCampana] = useState("");
	const [campanas, setCampanas] = useState<CampanaBandeja[]>([]);
	const [cerrados, setCerrados] = useState<Set<string>>(new Set());
	const [linea, setLinea] = useState<Linea>("");
	// Pauta y Orgánicas son consultas nuevas: todavía no son leads de nadie.
	const consultasNuevas = enVentas && (bandeja === "pauta" || bandeja === "organicas");
	const filtrarMias = enVentas && !!soyVendedora && soloMias && !consultasNuevas;
	const [abierta, setAbierta] = useState<number | null>(null);
	// "Nuevo mensaje": first template to a number that never wrote.
	const [nuevo, setNuevo] = useState(false);
	const [telefono, setTelefono] = useState("");
	// Someone who left their number (form, call): the first message opens an organic
	// consultation the bot follows when they answer (Ventas, 04/12/2026).
	const [esConsulta, setEsConsulta] = useState(false);
	const [hilo, setHilo] = useState<Hilo | null>(null);
	const [verLead, setVerLead] = useState(false);
	const [verNotas, setVerNotas] = useState(false);
	// Buscador dentro de la conversación abierta (filtra los mensajes ya cargados).
	const [buscarMsj, setBuscarMsj] = useState(false);
	const [busquedaMsj, setBusquedaMsj] = useState("");
	const leadAbierto = conversaciones?.find((c) => c.id === abierta)?.leadId ?? null;
	const [respuesta, setRespuesta] = useState("");
	const respuestaRef = useRef<HTMLTextAreaElement>(null);

	/** Puts the emoji where the cursor was (WhatsApp/Twilio cap: 1600 characters). */
	const ponerEmoji = (emoji: string) => {
		const ta = respuestaRef.current;
		const desde = ta?.selectionStart ?? respuesta.length;
		const hasta = ta?.selectionEnd ?? desde;
		if (respuesta.length - (hasta - desde) + emoji.length > 1600) return;
		setRespuesta(respuesta.slice(0, desde) + emoji + respuesta.slice(hasta));
		requestAnimationFrame(() => {
			ta?.focus();
			ta?.setSelectionRange(desde + emoji.length, desde + emoji.length);
		});
	};
	const [enviando, setEnviando] = useState(false);
	const [pidiendoPermiso, setPidiendoPermiso] = useState(false);
	const llamadas = useLlamadas(token);
	const finRef = useRef<HTMLDivElement>(null);

	// /admin/whatsapp?contacto=ID&bandeja=pauta (link "Conversación" de Potenciales) abre esa conversación.
	useEffect(() => {
		const url = new URLSearchParams(window.location.search);
		const id = Number(url.get("contacto"));
		const desde = BANDEJAS.find((b) => b.valor === url.get("bandeja"));
		if (desde) {
			setBandeja(desde.valor);
			setArea("ventas");
		} else if (url.get("area") === "legales") setArea("legales");
		if (id > 0) {
			setAbierta(id);
			setSoloMias(false);
		}
	}, []);

	const api = useCallback(
		async <T,>(path: string, init?: RequestInit): Promise<T> => {
			const res = await fetch(`${WHATSAPP_ENDPOINT}${path}`, {
				...init,
				headers: {
					Authorization: `Bearer ${token}`,
					...(init?.body ? { "Content-Type": "application/json" } : {}),
				},
			});
			const body = await res.json().catch(() => ({}));
			if (!res.ok) throw new Error(body.error || body.message || `Error ${res.status}`);
			return body as T;
		},
		[token],
	);

	useEffect(() => {
		if (!token) return;
		if (!miId) {
			setSoyVendedora(false);
			return;
		}
		fetch(`${SELLERS_ENDPOINT}?limit=1000`, { headers: { Authorization: `Bearer ${token}` } })
			.then((r) => (r.ok ? r.json() : { data: [] }))
			.then(({ data }: { data?: { id: number }[] }) =>
				setSoyVendedora((data ?? []).some((u) => String(u.id) === miId)),
			)
			.catch(() => setSoyVendedora(false));
	}, [token, miId]);

	const cargarLista = useCallback(async () => {
		if (!token || soyVendedora === null) return;
		try {
			const params = new URLSearchParams({ bandeja });
			if (busqueda.trim()) params.set("q", busqueda.trim());
			if (filtrarMias) params.set("sellerId", miId);
			params.set("area", area);
			if (lectura) params.set("leido", lectura);
			if (bandeja === "campanas" && campana) params.set("campanaId", campana);
			if (linea) params.set("linea", linea);
			const r = await api<{ data: Conversacion[] }>(`/conversations?${params}`);
			setConversaciones(r.data);
		} catch (err) {
			setConversaciones((prev) => prev ?? []);
			toast.error((err as Error).message);
		}
	}, [api, token, busqueda, soyVendedora, filtrarMias, miId, bandeja, area, enVentas, lectura, campana, linea]);

	// Campaigns of the "Campañas y agendas" tab: its selector and group order.
	useEffect(() => {
		if (!token || bandeja !== "campanas") return;
		api<{ data: CampanaBandeja[] }>(`/conversations/campanas?area=${area}`)
			.then((r) => setCampanas(r.data))
			.catch(() => {});
	}, [api, token, bandeja, area]);

	const cargarHilo = useCallback(
		async (id: number) => {
			try {
				const r = await api<{ data: Hilo }>(`/conversations/${id}`);
				setHilo(r.data);
			} catch (err) {
				toast.error((err as Error).message);
			}
		},
		[api],
	);

	// List: on load, on search (debounced) and every 15 s.
	useEffect(() => {
		const t = setTimeout(cargarLista, 300);
		const i = setInterval(cargarLista, LISTA_MS);
		return () => {
			clearTimeout(t);
			clearInterval(i);
		};
	}, [cargarLista]);

	// Open thread: load, mark as read and refresh every 10 s.
	useEffect(() => {
		if (abierta === null || !token) return;
		setHilo(null);
		setBuscarMsj(false);
		setBusquedaMsj("");
		cargarHilo(abierta);
		api(`/conversations/${abierta}/read`, { method: "POST" })
			.then(() =>
				setConversaciones((cs) => cs?.map((c) => (c.id === abierta ? { ...c, unreadCount: 0 } : c)) ?? cs),
			)
			.catch(() => {});
		const i = setInterval(() => cargarHilo(abierta), HILO_MS);
		return () => clearInterval(i);
	}, [abierta, token, api, cargarHilo]);

	// Keep the newest message in view.
	const cantidad = hilo?.messages.length ?? 0;
	useEffect(() => {
		if (cantidad) finRef.current?.scrollIntoView({ block: "end" });
	}, [cantidad]);

	/** Leaves it unread for someone else and closes it (opening marks it read again). */
	const marcarNoLeida = async () => {
		if (abierta === null) return;
		const id = abierta;
		try {
			await api(`/conversations/${id}/unread`, { method: "POST" });
			setAbierta(null);
			setConversaciones((cs) => cs?.map((c) => (c.id === id ? { ...c, unreadCount: c.unreadCount || 1 } : c)) ?? cs);
			cargarLista();
		} catch (err) {
			toast.error((err as Error).message);
		}
	};

	/** Soft delete: queda guardada y recuperable desde Salida de WhatsApp (Sistemas). */
	const borrar = async () => {
		if (abierta === null) return;
		if (!window.confirm("¿Borrar esta conversación de la bandeja? Queda guardada y Sistemas puede recuperarla desde Salida de WhatsApp.")) return;
		const id = abierta;
		try {
			await api(`/conversations/${id}`, { method: "DELETE" });
			setAbierta(null);
			setConversaciones((cs) => cs?.filter((c) => c.id !== id) ?? cs);
			toast.success("Conversación borrada");
		} catch (err) {
			toast.error((err as Error).message);
		}
	};

	/** Out of "Campañas y agendas" into Contactos (until another campaign reaches it). */
	const pasarAContactos = async () => {
		if (abierta === null) return;
		const id = abierta;
		try {
			await api(`/conversations/${id}/pasar-a-contactos`, { method: "POST" });
			setAbierta(null);
			setConversaciones((cs) => cs?.filter((c) => c.id !== id) ?? cs);
			toast.success("Pasada a Contactos");
			cargarLista();
		} catch (err) {
			toast.error((err as Error).message);
		}
	};

	const enviar = async () => {
		const texto = respuesta.trim();
		if (!texto || abierta === null || enviando) return;
		setEnviando(true);
		try {
			const r = await api<{ data: Mensaje }>(`/conversations/${abierta}/messages`, {
				method: "POST",
				body: JSON.stringify({ body: texto }),
			});
			setHilo((h) => (h ? { ...h, messages: [...h.messages, r.data] } : h));
			setRespuesta("");
			cargarLista();
		} catch (err) {
			toast.error((err as Error).message);
		} finally {
			setEnviando(false);
		}
	};

	/** Fija o desfija un mensaje (como WhatsApp). */
	const fijar = async (messageId: number) => {
		try {
			const r = await api<{ data: { id: number; pinnedAt: string | null } }>(
				`/conversations/${abierta}/messages/${messageId}/pin`,
				{ method: "POST" },
			);
			setHilo((h) =>
				h ? { ...h, messages: h.messages.map((m) => (m.id === messageId ? { ...m, pinnedAt: r.data.pinnedAt } : m)) } : h,
			);
		} catch (err) {
			toast.error((err as Error).message);
		}
	};

	/** Lleva la vista al mensaje fijado. */
	const irAlMensaje = (messageId: number) => {
		document.getElementById(`msg-${messageId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
	};

	const pedirPermiso = async () => {
		if (abierta === null || pidiendoPermiso) return;
		setPidiendoPermiso(true);
		try {
			const r = await api<{ data: Mensaje }>(`/conversations/${abierta}/permiso-llamada`, { method: "POST" });
			setHilo((h) => (h ? { ...h, messages: [...h.messages, r.data] } : h));
			toast.success("Se le pidió permiso para llamarlo. Cuando acepte, aparece en la conversación.");
		} catch (err) {
			toast.error((err as Error).message);
		} finally {
			setPidiendoPermiso(false);
		}
	};

	/** Short-lived link (10 min) to our copy of the attachment. */
	const urlAdjunto = async (messageId: number, index: number, descargar = false) => {
		try {
			return (await api<{ url: string }>(`/messages/${messageId}/media/${index}${descargar ? "?descargar=1" : ""}`)).url;
		} catch (err) {
			toast.error((err as Error).message);
			return null;
		}
	};

	/** Copies the attachment to the documentation of the lead with this number. */
	const guardarEnLead = async (messageId: number, index: number) => {
		try {
			await api(`/messages/${messageId}/media/${index}/lead`, { method: "POST" });
			toast.success("Guardado en la documentación del lead");
			if (abierta) cargarHilo(abierta);
		} catch (err) {
			toast.error((err as Error).message);
		}
	};

	/** "Campañas y agendas" with no campaign chosen: the list goes in one group per campaign. */
	const agrupada = bandeja === "campanas" && !campana;

	const fila = (c: Conversacion) => (
		<button
			key={c.id}
			type="button"
			onClick={() => {
				setNuevo(false);
				setAbierta(c.id);
			}}
			className={cn(
				"flex w-full items-start gap-3 border-b border-border px-4 py-3 text-left transition-colors hover:bg-muted/50",
				abierta === c.id && "bg-muted",
			)}
		>
			<AvatarContacto c={c} />
			<div className="min-w-0 flex-1">
				<div className="flex items-baseline justify-between gap-2">
					<span className={cn("truncate text-sm", c.unreadCount ? "font-semibold" : "font-medium")}>
						{nombre(c)}
						{c.leadId && (
							<span className="ml-1.5 rounded bg-sky-100 px-1.5 py-px align-middle text-[10px] font-semibold text-sky-800 dark:bg-sky-900/40 dark:text-sky-300">
								Lead
							</span>
						)}
						{c.potencial && POTENCIAL[c.potencial] && (
							<span className="ml-1.5 rounded bg-amber-100 px-1.5 py-px align-middle text-[10px] font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
								{POTENCIAL[c.potencial]}
							</span>
						)}
						{etiquetaLinea(c.linea) && (
							<span className="ml-1.5 rounded bg-violet-100 px-1.5 py-px align-middle text-[10px] font-semibold text-violet-800 dark:bg-violet-900/40 dark:text-violet-300">
								{etiquetaLinea(c.linea)}
							</span>
						)}
					</span>
					<span className="shrink-0 text-xs text-muted-foreground">{cuando(c.lastMessageAt)}</span>
				</div>
				<div className="mt-0.5 flex items-center justify-between gap-2">
					<span className="truncate text-xs text-muted-foreground">
						{c.lastMessage?.direction === "OUTBOUND" && "Vos: "}
						{c.lastMessage?.body || (c.lastMessage?.hasMedia ? "📎 Adjunto" : "")}
					</span>
					{c.unreadCount > 0 && (
						<span className="shrink-0 rounded-full bg-green-600 px-1.5 text-[11px] font-semibold text-white">
							{c.unreadCount}
						</span>
					)}
				</div>
			</div>
		</button>
	);

	return (
		<div className="space-y-4">
			<div>
				<h1 className="text-2xl font-bold tracking-tight text-foreground">WhatsApp</h1>
				<p className="mt-0.5 text-sm text-muted-foreground">
					Mensajes de clientes. Se responde desde el número al que escribió el cliente, dentro de las 24 horas de su último mensaje.
				</p>
			</div>

			{/* Ventas y Legales, separados (11/12/2026). */}
			<div role="tablist" aria-label="Área" className="flex gap-1 border-b border-border">
				{AREAS.map((a) => (
					<button
						key={a.valor}
						type="button"
						role="tab"
						aria-selected={area === a.valor}
						title={a.ayuda}
						onClick={() => {
							if (area === a.valor) return;
							setArea(a.valor);
							// Each area has its own campaigns; Legales has no pauta / orgánicas.
							setCampana("");
							if (a.valor === "legales" && !BANDEJAS_LEGALES.includes(bandeja)) setBandeja("contactos");
							setConversaciones(null);
							setAbierta(null);
						}}
						className={cn(
							"-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors",
							area === a.valor
								? "border-primary text-foreground"
								: "border-transparent text-muted-foreground hover:text-foreground",
						)}
					>
						{a.texto}
					</button>
				))}
			</div>

			{/* Bandejas de cada área (sprint 4.a): no se mezclan. */}
			<div role="tablist" aria-label={enVentas ? "Bandejas de Ventas" : "Bandejas de Legales"} className="flex flex-wrap gap-2">
				{bandejas.map((b) => (
					<Button
						key={b.valor}
						role="tab"
						aria-selected={bandeja === b.valor}
						size="sm"
						variant={bandeja === b.valor ? "default" : "outline"}
						title={b.ayuda}
						onClick={() => {
							if (bandeja === b.valor) return;
							setBandeja(b.valor);
							setConversaciones(null);
						}}
					>
						{b.texto}
					</Button>
				))}
			</div>

			<div className="grid h-[calc(100vh-260px)] min-h-120 grid-cols-1 overflow-hidden rounded-xl border border-border bg-card md:grid-cols-[320px_1fr]">
				{/* Conversation list */}
				<div className={cn("flex min-h-0 flex-col border-border md:border-r", (abierta !== null || nuevo) && "hidden md:flex")}>
					<div className="border-b border-border p-3">
						<div className="flex gap-2">
							<div className="relative flex-1">
								<Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
								<Input
									value={busqueda}
									onChange={(e) => setBusqueda(e.target.value)}
									placeholder="Buscar por nombre, número o palabra"
									className="pl-9"
									aria-label="Buscar conversaciones"
								/>
							</div>
							<Button
								variant="outline"
								size="icon"
								aria-label="Nuevo mensaje"
								title="Nuevo mensaje"
								onClick={() => {
									setNuevo(true);
									setEsConsulta(enVentas && bandeja === "organicas");
									setAbierta(null);
								}}
							>
								<Plus className="h-4 w-4" />
							</Button>
						</div>
						<div className="mt-2">
							<select
								value={lectura}
								onChange={(e) => {
									setLectura(e.target.value as Lectura);
									setConversaciones(null);
								}}
								aria-label="Leídos"
								className="h-8 w-full rounded-md border border-input bg-background px-2 text-sm"
							>
								{LECTURA.map((l) => (
									<option key={l.valor} value={l.valor}>
										{l.valor ? l.texto : "Leídos y no leídos"}
									</option>
								))}
							</select>
						</div>
						<select
							value={linea}
							onChange={(e) => {
								setLinea(e.target.value as Linea);
								setConversaciones(null);
							}}
							aria-label="Línea"
							className="mt-2 h-8 w-full rounded-md border border-input bg-background px-2 text-sm"
						>
							{LINEAS.map((l) => (
								<option key={l.valor} value={l.valor}>
									{l.texto}
								</option>
							))}
						</select>
						{bandeja === "campanas" && (
							<select
								value={campana}
								onChange={(e) => {
									setCampana(e.target.value);
									setConversaciones(null);
								}}
								aria-label="Campaña"
								className="mt-2 h-8 w-full rounded-md border border-input bg-background px-2 text-sm"
							>
								<option value="">Todas las campañas (separadas)</option>
								{campanas.map((c) => (
									<option key={c.id} value={String(c.id)}>
										{c.nombre}
									</option>
								))}
								<option value={SIN_CAMPANA}>Agendas, sin campaña</option>
							</select>
						)}
						{enVentas && soyVendedora && !consultasNuevas && (
							<div className="mt-2 grid grid-cols-2 gap-2">
								{[true, false].map((mias) => (
									<Button
										key={String(mias)}
										size="sm"
										variant={soloMias === mias ? "default" : "outline"}
										aria-pressed={soloMias === mias}
										onClick={() => {
											if (soloMias === mias) return;
											setSoloMias(mias);
											setConversaciones(null);
										}}
									>
										{mias ? "Mis leads" : "Ver todas"}
									</Button>
								))}
							</div>
						)}
					</div>
					<div className="min-h-0 flex-1 overflow-y-auto">
						{conversaciones === null ? (
							<div className="space-y-2 p-3">
								{Array.from({ length: 6 }).map((_, i) => (
									<Skeleton key={i} className="h-14 w-full" />
								))}
							</div>
						) : conversaciones.length === 0 ? (
							<div className="flex flex-col items-center gap-2 px-6 py-12 text-center text-sm text-muted-foreground">
								<MessageCircle className="h-8 w-8 opacity-40" />
								{busqueda.trim()
									? "No hay conversaciones con esa búsqueda."
									: lectura || linea || (bandeja === "campanas" && campana)
										? "No hay conversaciones con estos filtros."
										: filtrarMias
										? "Ninguna de tus leads tiene conversación todavía."
										: "Todavía no llegó ningún mensaje."}
							</div>
						) : (
							agrupada ? (
								agrupar(conversaciones, campanas).map((g) => {
									const cerrado = cerrados.has(g.clave);
									const sinLeer = g.conversaciones.filter((c) => c.unreadCount > 0).length;
									return (
										<section key={g.clave} aria-label={g.nombre}>
											<button
												type="button"
												aria-expanded={!cerrado}
												onClick={() =>
													setCerrados((prev) => {
														const next = new Set(prev);
														if (next.has(g.clave)) next.delete(g.clave);
														else next.add(g.clave);
														return next;
													})
												}
												className="sticky top-0 z-10 flex w-full items-center gap-2 border-b border-border bg-muted/90 px-4 py-2 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground backdrop-blur hover:text-foreground"
											>
												<ChevronDown className={cn("h-3.5 w-3.5 shrink-0 transition-transform", cerrado && "-rotate-90")} />
												<span className="truncate">{g.nombre}</span>
												<span className="ml-auto shrink-0 tabular-nums">{g.conversaciones.length}</span>
												{sinLeer > 0 && (
													<span
														className="shrink-0 rounded-full bg-green-600 px-1.5 text-[11px] font-semibold normal-case text-white"
														title="Conversaciones sin leer"
													>
														{sinLeer}
													</span>
												)}
											</button>
											{!cerrado && g.conversaciones.map(fila)}
										</section>
									);
								})
							) : (
								conversaciones.map(fila)
							)
						)}
					</div>
				</div>

				{/* Thread */}
				<div className={cn("flex min-h-0 flex-col", abierta === null && !nuevo && "hidden md:flex")}>
					{nuevo ? (
						<>
							<div className="flex items-center gap-2 border-b border-border px-4 py-3">
								<Button
									variant="ghost"
									size="icon"
									className="md:hidden"
									aria-label="Volver a la lista"
									onClick={() => setNuevo(false)}
								>
									<ArrowLeft className="h-4 w-4" />
								</Button>
								<p className="text-sm font-semibold text-foreground">
									{esConsulta ? "Nueva consulta orgánica" : "Nuevo mensaje"}
								</p>
							</div>
							<div className="flex-1" />
							<div className="space-y-1 px-3 pt-3">
								<label htmlFor="wa-nuevo-telefono" className="text-xs text-muted-foreground">
									Celular, con código de área (por ejemplo 342 526-6717)
								</label>
								<Input
									id="wa-nuevo-telefono"
									value={telefono}
									onChange={(e) => setTelefono(e.target.value)}
									inputMode="tel"
									maxLength={40}
								/>
							</div>
							<div className="flex items-start gap-2 px-3 pt-3">
								<Checkbox
									id="wa-nuevo-consulta"
									checked={esConsulta}
									onCheckedChange={(v) => setEsConsulta(v === true)}
									className="mt-0.5"
								/>
								<label htmlFor="wa-nuevo-consulta" className="text-xs text-muted-foreground">
									<span className="font-medium text-foreground">Consulta orgánica:</span> dejó su número para que
									lo contactemos. Queda en Orgánicas y, cuando conteste, sigue el bot.
								</label>
							</div>
							<PlantillaForm<{ contactId: number }>
								telefono={telefono}
								consulta={esConsulta}
								onEnviado={({ contactId }) => {
									setNuevo(false);
									setTelefono("");
									if (esConsulta) setBandeja("organicas");
									setAbierta(contactId);
									cargarLista();
								}}
							/>
						</>
					) : abierta === null ? (
						<div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
							Elegí una conversación.
						</div>
					) : !hilo ? (
						<div className="flex flex-1 items-center justify-center">
							<Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
						</div>
					) : (
						<>
							<div className="flex items-center gap-2 border-b border-border px-4 py-3">
								<Button
									variant="ghost"
									size="icon"
									className="md:hidden"
									aria-label="Volver a la lista"
									onClick={() => setAbierta(null)}
								>
									<ArrowLeft className="h-4 w-4" />
								</Button>
								<AvatarContacto c={hilo.contact} size="lg" />
								<div className="min-w-0 flex-1">
									<div className="flex min-w-0 items-center gap-2">
										<button
											type="button"
											onClick={() => setVerNotas(true)}
											title="Ver y escribir notas"
											className="truncate text-left text-sm font-semibold text-foreground hover:underline"
										>
											{nombre(hilo.contact)}
										</button>
										{leadAbierto && (
											<Button
												size="sm"
												variant="outline"
												className="h-6 shrink-0 gap-1 border-sky-200 px-2 text-xs text-sky-700 hover:bg-sky-50 dark:border-sky-800 dark:text-sky-300"
												onClick={() => setVerLead(true)}
											>
												<UserRound className="h-3.5 w-3.5" />
												Ver lead
											</Button>
										)}
									</div>
									<p className="text-xs text-muted-foreground">
										+{hilo.contact.waId}
										{hilo.contact.optOutAt ? ` · Pidió la baja de mensajes automáticos el ${fechaHora(hilo.contact.optOutAt)}` : ""}
									</p>
								</div>
								<Button
									variant="ghost"
									size="icon"
									className={cn("shrink-0", buscarMsj && "bg-muted")}
									aria-label="Buscar en la conversación"
									title="Buscar en la conversación"
									onClick={() => {
										setBuscarMsj((v) => !v);
										setBusquedaMsj("");
									}}
								>
									<Search className="h-4 w-4" />
								</Button>
								<Button
									variant="ghost"
									size="icon"
									className="shrink-0"
									aria-label="Marcar como no leída"
									title="Marcar como no leída"
									onClick={marcarNoLeida}
								>
									<MailWarning className="h-4 w-4" />
								</Button>
								<Button
									variant="ghost"
									size="icon"
									className="shrink-0 text-destructive hover:text-destructive"
									aria-label="Borrar conversación"
									title="Borrar conversación (recuperable desde Salida de WhatsApp)"
									onClick={borrar}
								>
									<Trash2 className="h-4 w-4" />
								</Button>
								{bandeja === "campanas" && (
									<Button
										variant="outline"
										size="sm"
										className="shrink-0"
										title="La saca de Campañas y agendas sin borrar el historial. Si le llega otra campaña, vuelve."
										onClick={pasarAContactos}
									>
										<UserRound className="mr-1 h-4 w-4" />
										Pasar a Contactos
									</Button>
								)}
								<Button
									variant="outline"
									size="sm"
									className="shrink-0"
									disabled={pidiendoPermiso}
									title="Para llamarlo, el cliente primero tiene que aceptar. Si aceptó, se lo puede llamar por 7 días."
									onClick={pedirPermiso}
								>
									Pedir permiso
								</Button>
								<Button
									size="icon"
									className="shrink-0 bg-green-600 text-white hover:bg-green-700"
									aria-label="Llamar por WhatsApp"
									title={llamadas.noDisponible ?? "Llamar por WhatsApp (solo voz)"}
									disabled={!!llamadas.actual}
									onClick={() =>
										llamadas.noDisponible
											? toast.info(llamadas.noDisponible)
											: llamadas.llamar(hilo.contact.waId, nombre(hilo.contact))
									}
								>
									<Phone className="h-4 w-4" />
								</Button>
								{(() => {
									const fin = finVentana(hilo.contact.lastInboundAt);
									return (
										<span
											className={cn(
												"shrink-0 rounded-full px-2.5 py-1 text-xs font-medium",
												fin
													? "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300"
													: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
											)}
										>
											{fin ? `Se puede responder hasta ${fechaHora(fin)}` : "Ventana de 24 h cerrada"}
										</span>
									);
								})()}
							</div>
							{hilo.messages.some((m) => m.pinnedAt) && (
									<div className="space-y-1 border-b border-border bg-amber-50 px-4 py-2 dark:bg-amber-900/20">
										{hilo.messages
											.filter((m) => m.pinnedAt)
											.map((m) => (
												<div key={m.id} className="flex items-center gap-2 text-xs">
													<Pin className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400" />
													<button
														type="button"
														onClick={() => irAlMensaje(m.id)}
														className="min-w-0 flex-1 truncate text-left text-foreground hover:underline"
														title="Ir al mensaje fijado"
													>
														{m.body || (m.media?.length ? "📎 Adjunto" : "Mensaje")}
													</button>
													<button
														type="button"
														onClick={() => fijar(m.id)}
														aria-label="Desfijar"
														title="Desfijar"
														className="shrink-0 text-muted-foreground hover:text-foreground"
													>
														<PinOff className="h-3.5 w-3.5" />
													</button>
												</div>
											))}
									</div>
								)}
								<div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-muted/30 px-4 py-4">
								{(() => {
										const q = busquedaMsj.trim().toLowerCase();
										const mensajes = q
											? hilo.messages.filter((m) => m.body?.toLowerCase().includes(q))
											: hilo.messages;
										if (q && mensajes.length === 0)
											return (
												<p className="py-8 text-center text-sm text-muted-foreground">
													No se encontraron mensajes.
												</p>
											);
										return mensajes.map((m) => (
									<div key={m.id} id={`msg-${m.id}`} className={cn("group flex", m.direction === "OUTBOUND" ? "justify-end" : "justify-start")}>
										<div
											className={cn(
												"max-w-[80%] rounded-lg px-3 py-2 text-sm shadow-sm",
												m.direction === "OUTBOUND"
													? "bg-green-100 text-green-950 dark:bg-green-900/40 dark:text-green-50"
													: "bg-card text-foreground",
											)}
										>
											{m.body && <p className="whitespace-pre-wrap wrap-break-word">{m.body}</p>}
											{m.media?.map((a, i) => (
												<Adjunto
													key={i}
													media={a}
													cargarUrl={(descargar) => urlAdjunto(m.id, i, descargar)}
													esLead={!!leadAbierto}
													onGuardarEnLead={() => guardarEnLead(m.id, i)}
												/>
											))}
											<p className="mt-1 text-right text-[11px] text-muted-foreground">
												<button
													type="button"
													onClick={() => fijar(m.id)}
													aria-label={m.pinnedAt ? "Desfijar mensaje" : "Fijar mensaje"}
													title={m.pinnedAt ? "Desfijar mensaje" : "Fijar mensaje"}
													className={cn(
														"mr-1 align-middle transition-opacity hover:text-foreground",
														m.pinnedAt ? "text-amber-600 dark:text-amber-400" : "opacity-0 group-hover:opacity-100",
													)}
												>
													{m.pinnedAt ? <PinOff className="inline h-3 w-3" /> : <Pin className="inline h-3 w-3" />}
												</button>
												{m.direction === "OUTBOUND" &&
													(m.autoReply === "BOT"
														? "Bot de Potenciales · "
														: m.autoReply === "CRM"
														? "Envío automático del CRM · "
														: m.autoReply === "CAMPANA"
															? `Campaña${m.sentBy ? ` de ${m.sentBy.name}` : ""} · `
														: m.autoReply
															? "Respuesta automática · " : m.sentBy ? `${m.sentBy.name} · ` : "")}
												{fechaHora(m.createdAt)}
												{m.direction === "OUTBOUND" && m.status && ESTADO[m.status] && (
													<span
														className={cn("ml-1.5 font-medium", ESTADO[m.status].clase)}
														title={m.errorCode ? `Código de Twilio ${m.errorCode}` : undefined}
													>
														{ESTADO[m.status].texto}
														{m.errorCode && `: ${motivoTwilio(m.errorCode)}`}
													</span>
												)}
											</p>
										</div>
									</div>
								));
					})()}
								<div ref={finRef} />
							</div>
							{finVentana(hilo.contact.lastInboundAt) ? (
								<form
									className="flex items-end gap-2 border-t border-border p-3"
									onSubmit={(e) => {
										e.preventDefault();
										enviar();
									}}
								>
									<EmojiPicker onPick={ponerEmoji} />
									<Textarea
										ref={respuestaRef}
										value={respuesta}
										onChange={(e) => setRespuesta(e.target.value)}
										onKeyDown={(e) => {
											// Enter sends, Shift+Enter adds a line.
											if (e.key === "Enter" && !e.shiftKey) {
												e.preventDefault();
												enviar();
											}
										}}
										placeholder="Escribí una respuesta"
										aria-label="Respuesta"
										rows={2}
										maxLength={1600}
										className="min-h-0 resize-none"
									/>
									<Button type="submit" disabled={enviando || !respuesta.trim()} className="gap-1.5">
										{enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
										Enviar
									</Button>
								</form>
							) : (
								<PlantillaForm<Mensaje>
									key={hilo.contact.id}
									contactId={hilo.contact.id}
									onEnviado={(m) => {
										setHilo((h) => (h ? { ...h, messages: [...h.messages, m] } : h));
										cargarLista();
									}}
								/>
							)}
						</>
					)}
				</div>
			</div>
			<LeadPanel leadId={leadAbierto} open={verLead && !!leadAbierto} onOpenChange={setVerLead} />
			<NotasPanel
				contactId={abierta}
				nombre={hilo ? nombre(hilo.contact) : ""}
				open={verNotas && abierta !== null}
				onOpenChange={setVerNotas}
			/>
			<BarraLlamada llamadas={llamadas} />
		</div>
	);
}

