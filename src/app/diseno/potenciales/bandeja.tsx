"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Ban, CalendarRange, ExternalLink, Hand, Inbox, MapPin, Megaphone, Send, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { inputCls, Popover } from "@/components/nuevo/controles";
import { type ColumnaTabla, FiltroOpciones, FiltrosActivos, TablaDatos } from "@/components/nuevo/TablaDatos";
import { Avatar, Chip, SearchInput, useTo, WhatsAppIcon } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { Confirmar } from "./confirmar";
import { ABIERTAS, type Estado, ESTADOS, type Fuente, FUENTES, type Potencial, type Rama, RAMAS } from "./datos";

type FiltroEstado = Estado | "TODAS";
const fecha = (iso: string) => new Date(iso).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" });
const accionCls = "inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-xs font-semibold transition hover:-translate-y-0.5";

export function Bandeja({ filas, setFilas }: { filas: Potencial[]; setFilas: (f: (x: Potencial[]) => Potencial[]) => void }) {
	const to = useTo();
	const [estado, setEstado] = useState<FiltroEstado[]>([]);
	const [fuente, setFuente] = useState<Fuente[]>([]);
	const [desde, setDesde] = useState("");
	const [hasta, setHasta] = useState("");
	const [q, setQ] = useState("");
	const [eligiendoRama, setEligiendoRama] = useState<number | null>(null);
	const [rechazando, setRechazando] = useState<Potencial | null>(null);

	const visibles = useMemo(() => {
		const t = q.trim().toLowerCase();
		return filas.filter((p) => {
			const e = estado[0];
			if (!e && !ABIERTAS.includes(p.estado)) return false;
			if (e && e !== "TODAS" && p.estado !== e) return false;
			if (fuente[0] && p.fuente !== fuente[0]) return false;
			const dia = p.creada.slice(0, 10);
			if (desde && dia < desde) return false;
			if (hasta && dia > hasta) return false;
			if (t && ![p.nombre, p.telefono, p.localidad, p.motivo].some((x) => x?.toLowerCase().includes(t))) return false;
			return true;
		});
	}, [filas, estado, fuente, desde, hasta, q]);

	const cambiar = (id: number, fn: (p: Potencial) => Potencial) => setFilas((xs) => xs.map((p) => (p.id === id ? fn(p) : p)));

	const tomar = (p: Potencial) => {
		cambiar(p.id, (x) => ({ ...x, estado: "TOMADA", tomadaPor: "Vos" }));
		toast.success("Tomada: el bot ya no escribe en esta conversación.");
	};
	const enviarAlCrm = (p: Potencial, rama?: Rama) => {
		cambiar(p.id, (x) => ({ ...x, estado: "FACTIBLE", rama: rama ?? x.rama, leadId: 4000 + x.id }));
		setEligiendoRama(null);
		toast.success("Listo: la consulta está en la primera columna del embudo.");
	};
	const rechazar = () => {
		if (!rechazando) return;
		cambiar(rechazando.id, (x) => ({ ...x, estado: "NO_FACTIBLE", leadId: null }));
		setRechazando(null);
		toast.success("Rechazada: quedó como No factible.");
	};

	const columnas: ColumnaTabla<Potencial>[] = [
		{
			id: "fecha",
			label: "Fecha",
			orden: (p) => p.creada,
			className: "w-[1%] whitespace-nowrap",
			render: (p) => <span className="text-xs tabular-nums text-slate-500">{fecha(p.creada)}</span>,
		},
		{
			id: "persona",
			label: "Persona",
			fija: true,
			orden: (p) => p.nombre ?? "",
			className: "min-w-[220px]",
			render: (p) => (
				<div className="flex items-center gap-3">
					<Avatar name={p.nombre ?? "?"} size="sm" />
					<div className="min-w-0">
						<p className={cn("font-semibold", p.nombre ? "text-slate-900" : "italic text-slate-500")}>{p.nombre ?? "Sin nombre"}</p>
						<p className="flex items-center gap-1 text-xs text-slate-500">
							{[p.telefono, p.localidad].filter(Boolean).join(" · ") || "—"}
						</p>
					</div>
				</div>
			),
		},
		{
			id: "fuente",
			label: "Fuente",
			orden: (p) => FUENTES[p.fuente].texto,
			render: (p) => <Chip tone={FUENTES[p.fuente].tone}>{FUENTES[p.fuente].texto}</Chip>,
		},
		{
			id: "estado",
			label: "Estado",
			orden: (p) => ESTADOS[p.estado].texto,
			render: (p) => (
				<div>
					<Chip tone={ESTADOS[p.estado].tone}>
						<span className={cn("size-1.5 rounded-full", ESTADOS[p.estado].dot, p.estado === "BOT" && "animate-pulse")} />
						{ESTADOS[p.estado].texto}
					</Chip>
					{p.tomadaPor && <p className="mt-1 text-xs text-slate-500">por {p.tomadaPor}</p>}
				</div>
			),
		},
		{
			id: "consulta",
			label: "Consulta",
			orden: (p) => (p.rama ? RAMAS[p.rama] : ""),
			className: "min-w-[220px] max-w-[300px]",
			render: (p) => (
				<div>
					<p className="text-sm font-medium text-slate-800">{p.rama ? RAMAS[p.rama] : "—"}</p>
					{p.motivo && <p className="text-xs text-slate-500">{p.motivo}</p>}
				</div>
			),
		},
		{
			id: "acciones",
			label: "Acciones",
			fija: true,
			align: "right",
			render: (p) => {
				const puedeTomar = p.estado === "BOT" || p.estado === "DUDOSA";
				const puedeRechazar = p.estado === "FACTIBLE" || (!p.leadId && (p.estado === "BOT" || p.estado === "DUDOSA" || p.estado === "TOMADA"));
				const puedeCrm = !p.leadId && !!p.contactId;
				return (
					<div className="flex flex-wrap items-center justify-end gap-1.5">
						{p.contactId && (
							<Link href={to("/admin/whatsapp")} className={cn(accionCls, "bg-emerald-50 text-emerald-700 hover:bg-emerald-100")}>
								<WhatsAppIcon className="size-4" /> Conversación
							</Link>
						)}
						{p.leadId && (
							<Link href={to("/admin/crm")} className={cn(accionCls, "bg-[#E6F5F7] text-[#065F69] hover:bg-[#D3EEF1]")}>
								<ExternalLink className="size-4" /> Ver en el CRM
							</Link>
						)}
						{puedeTomar && (
							<button type="button" onClick={() => tomar(p)} className={cn(accionCls, "border border-slate-200 bg-white text-slate-700 hover:border-slate-300")}>
								<Hand className="size-4" /> Tomar
							</button>
						)}
						{puedeRechazar && (
							<button type="button" onClick={() => setRechazando(p)} className={cn(accionCls, "text-rose-700 hover:bg-rose-50")}>
								<Ban className="size-4" /> Rechazar
							</button>
						)}
						{puedeCrm && (
							<AnimatePresence mode="wait" initial={false}>
								{eligiendoRama === p.id ? (
									<motion.div key="ramas" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="flex flex-wrap justify-end gap-1.5">
										{(["LABORAL", "ENFERMEDAD", "TRANSITO"] as Rama[]).map((r) => (
											<button key={r} type="button" onClick={() => enviarAlCrm(p, r)} className={cn(accionCls, "bg-violet-50 text-violet-800 hover:bg-violet-100")}>
												{RAMAS[r]}
											</button>
										))}
										<button type="button" aria-label="Cancelar" onClick={() => setEligiendoRama(null)} className={cn(accionCls, "px-2 text-slate-500 hover:bg-slate-100")}>
											<X className="size-4" />
										</button>
									</motion.div>
								) : (
									<motion.button
										key="crm"
										type="button"
										initial={{ opacity: 0 }}
										animate={{ opacity: 1 }}
										onClick={() => (p.rama && p.rama !== "OTRA" && p.rama !== "CLIENTE" ? enviarAlCrm(p) : setEligiendoRama(p.id))}
										className={cn(accionCls, "bg-gradient-to-br from-[#09A4B5] to-[#07707C] text-white shadow-md shadow-[#09A4B5]/20")}
									>
										<Send className="size-4" /> Enviar al CRM
									</motion.button>
								)}
							</AnimatePresence>
						)}
					</div>
				);
			},
		},
		{ id: "localidad", label: "Localidad", oculta: true, orden: (p) => p.localidad ?? "", render: (p) => <span className="inline-flex items-center gap-1 text-sm"><MapPin className="size-3.5 text-slate-400" />{p.localidad ?? "—"}</span> },
	];

	const opcionesEstado = [
		{ value: "TODAS" as FiltroEstado, label: "Todas" },
		...(Object.keys(ESTADOS) as Estado[]).map((e) => ({ value: e as FiltroEstado, label: ESTADOS[e].texto, dot: ESTADOS[e].dot })),
	];
	const chips = [
		...(estado[0] ? [{ id: "estado", label: `Estado: ${estado[0] === "TODAS" ? "Todas" : ESTADOS[estado[0]].texto}`, quitar: () => setEstado([]) }] : []),
		...(fuente[0] ? [{ id: "fuente", label: `Fuente: ${FUENTES[fuente[0]].texto}`, quitar: () => setFuente([]) }] : []),
		...(desde ? [{ id: "desde", label: `Desde ${desde.split("-").reverse().join("/")}`, quitar: () => setDesde("") }] : []),
		...(hasta ? [{ id: "hasta", label: `Hasta ${hasta.split("-").reverse().join("/")}`, quitar: () => setHasta("") }] : []),
		...(q ? [{ id: "q", label: `“${q}”`, quitar: () => setQ("") }] : []),
	];
	const limpiar = () => {
		setEstado([]);
		setFuente([]);
		setDesde("");
		setHasta("");
		setQ("");
	};

	return (
		<div className="flex flex-col gap-3">
			<FiltrosActivos chips={chips} onLimpiar={limpiar} />
			<TablaDatos
				id="diseno-potenciales-bandeja"
				columnas={columnas}
				filas={visibles}
				clave={(p) => p.id}
				vacio="No hay consultas con estos filtros."
				herramientas={
					<>
						<SearchInput value={q} onChange={setQ} placeholder="Buscar nombre, teléfono o localidad" className="w-full sm:w-72" />
						<FiltroOpciones label="Para atender" icon={Inbox} opciones={opcionesEstado} valor={estado} onChange={setEstado} multiple={false} todos="Para atender" />
						<FiltroOpciones
							label="Fuente"
							icon={Megaphone}
							opciones={(Object.keys(FUENTES) as Fuente[]).map((f) => ({ value: f, label: FUENTES[f].texto }))}
							valor={fuente}
							onChange={setFuente}
							multiple={false}
							todos="Todas"
						/>
						<Popover label="Fechas" icon={CalendarRange} active={!!(desde || hasta)} count={[desde, hasta].filter(Boolean).length || undefined} panelClassName="w-72 p-3">
							<div className="grid gap-3">
								<label className="grid gap-1 text-xs font-semibold text-slate-600">
									Desde
									<input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className={inputCls} />
								</label>
								<label className="grid gap-1 text-xs font-semibold text-slate-600">
									Hasta
									<input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} className={inputCls} />
								</label>
							</div>
						</Popover>
					</>
				}
			/>
			<Confirmar
				open={!!rechazando}
				titulo={`Rechazar la consulta de ${rechazando?.nombre ?? "esta persona"}`}
				texto={
					rechazando?.estado === "FACTIBLE"
						? "Estaba como Factible: se borra la oportunidad que se creó en el CRM (solo si nadie la movió de la primera columna) y la consulta queda No factible. A la persona no le llega ningún mensaje."
						: "Queda como No factible y sale de la bandeja. El bot deja de escribir y a la persona no le llega ningún mensaje."
				}
				confirmar="Rechazar"
				onCancel={() => setRechazando(null)}
				onConfirm={rechazar}
			/>
		</div>
	);
}
