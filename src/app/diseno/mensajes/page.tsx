"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
	ArrowLeft,
	Briefcase,
	Check,
	CheckCheck,
	Download,
	FileText,
	CalendarPlus,
	Info,
	MapPin,
	Mic,
	Paperclip,
	Pause,
	Phone,
	Play,
	Scale,
	Send,
	Tag,
	UserRound,
	X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { BotonFiltros, FiltrosActivos } from "@/components/nuevo/TablaDatos";
import { Avatar, btn, Chip, Drawer, EmptyState, PageHeader, SearchInput, toneFor, WhatsAppIcon } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { AUTO_RESPUESTAS, type Conversacion, CONVERSACIONES, type Estado, type Mensaje, RESPUESTAS_RAPIDAS } from "./datos";


const ultimo = (c: Conversacion) => c.mensajes[c.mensajes.length - 1];
const preview = (msg?: Mensaje) => (!msg ? "" : msg.tipo === "audio" ? `Audio (${msg.duracion})` : msg.tipo === "documento" ? msg.archivo?.nombre ?? "Documento" : msg.texto ?? "");
const horaAhora = () => new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });

function Ticks({ estado, claro }: { estado?: Estado; claro?: boolean }) {
	if (!estado) return null;
	const label = estado === "leido" ? "Leído" : estado === "entregado" ? "Entregado" : "Enviado";
	return (
		<motion.span key={estado} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 500, damping: 20 }} aria-label={label} role="img" className="inline-flex">
			{estado === "enviado" ? (
				<Check className={cn("size-4", claro ? "text-white/80" : "text-slate-400")} />
			) : (
				<CheckCheck className={cn("size-4", estado === "leido" ? (claro ? "text-sky-200" : "text-sky-600") : claro ? "text-white/80" : "text-slate-400")} />
			)}
		</motion.span>
	);
}

// ── Burbujas ───────────────────────────────────────────────────────

function Audio({ duracion, mio }: { duracion: string; mio: boolean }) {
	const [play, setPlay] = useState(false);
	const barras = [6, 12, 18, 10, 22, 14, 8, 16, 20, 9, 13, 19, 7, 15, 11, 17, 6, 12];
	return (
		<div className="flex items-center gap-3">
			<motion.button
				type="button"
				whileTap={{ scale: 0.9 }}
				onClick={() => setPlay((p) => !p)}
				aria-label={play ? "Pausar audio" : "Reproducir audio"}
				className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", mio ? "bg-white/20 text-white" : "bg-[#E6F5F7] text-[#07707C]")}
			>
				{play ? <Pause className="size-4" /> : <Play className="ml-0.5 size-4" />}
			</motion.button>
			<div className="flex h-7 items-center gap-[3px]" aria-hidden>
				{barras.map((h, i) => (
					<motion.span
						key={i}
						className={cn("w-[3px] rounded-full", mio ? "bg-white/80" : "bg-[#09A4B5]")}
						style={{ height: h }}
						animate={play ? { scaleY: [1, 0.4, 1.2, 1] } : { scaleY: 1 }}
						transition={play ? { duration: 0.9, repeat: Infinity, delay: i * 0.05 } : { duration: 0.2 }}
					/>
				))}
			</div>
			<span className={cn("text-xs font-semibold tabular-nums", mio ? "text-white/90" : "text-slate-600")}>{duracion}</span>
		</div>
	);
}

function Burbuja({ msg }: { msg: Mensaje }) {
	const mio = msg.de === "yo";
	return (
		<motion.div
			layout
			initial={{ opacity: 0, y: 14, scale: 0.92 }}
			animate={{ opacity: 1, y: 0, scale: 1 }}
			transition={{ type: "spring", stiffness: 420, damping: 28 }}
			className={cn("flex", mio ? "justify-end" : "justify-start")}
			style={{ originX: mio ? 1 : 0 }}
		>
			<div
				className={cn(
					"max-w-[82%] rounded-2xl px-3.5 py-2 shadow-sm sm:max-w-[70%]",
					mio ? "rounded-br-md bg-gradient-to-br from-[#07808E] to-[#065F69] text-white" : "rounded-bl-md border border-slate-200 bg-white text-slate-800",
				)}
			>
				{msg.tipo === "texto" && <p className="whitespace-pre-wrap text-[15px] leading-snug">{msg.texto}</p>}
				{msg.tipo === "audio" && <Audio duracion={msg.duracion ?? "0:00"} mio={mio} />}
				{msg.tipo === "documento" && msg.archivo && (
					<div className={cn("flex items-center gap-3 rounded-xl p-2", mio ? "bg-white/15" : "bg-slate-50")}>
						<span className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", mio ? "bg-white text-rose-600" : "bg-rose-100 text-rose-700")}>
							<FileText className="size-5" />
						</span>
						<div className="min-w-0">
							<p className="truncate text-sm font-semibold">{msg.archivo.nombre}</p>
							<p className={cn("text-xs", mio ? "text-white/80" : "text-slate-500")}>PDF · {msg.archivo.peso}</p>
						</div>
						<button type="button" aria-label={`Descargar ${msg.archivo.nombre}`} className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", mio ? "hover:bg-white/15" : "text-slate-600 hover:bg-slate-200")}>
							<Download className="size-4" />
						</button>
					</div>
				)}
				<div className={cn("mt-1 flex items-center justify-end gap-1 text-[11px]", mio ? "text-white/85" : "text-slate-500")}>
					{msg.hora}
					{mio && <Ticks estado={msg.estado} claro />}
				</div>
			</div>
		</motion.div>
	);
}

function Escribiendo() {
	return (
		<motion.div initial={{ opacity: 0, y: 10, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="flex justify-start" aria-live="polite">
			<span className="sr-only">Escribiendo…</span>
			<div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3 shadow-sm" aria-hidden>
				{[0, 1, 2].map((i) => (
					<motion.span key={i} className="size-2 rounded-full bg-slate-400" animate={{ y: [0, -5, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }} />
				))}
			</div>
		</motion.div>
	);
}

// ── Info de contacto ──────────────────────────────────────────────

function InfoContacto({ c }: { c: Conversacion }) {
	return (
		<div className="flex flex-col gap-5">
			<div className="flex flex-col items-center gap-2 text-center">
				<Avatar name={c.nombre} size="xl" online={c.online} />
				<h3 className="text-lg font-bold text-slate-900">{c.nombre}</h3>
				<p className="text-sm text-slate-600">{c.telefono}</p>
				<Chip tone={c.area === "Legales" ? "teal" : "violet"}>
					{c.area === "Legales" ? <Scale className="size-3.5" /> : <Briefcase className="size-3.5" />}
					{c.area}
				</Chip>
			</div>
			<div className="grid grid-cols-2 gap-2">
				<a href={`tel:${c.telefono.replace(/\s|-/g, "")}`} className={cn(btn.secondary, "px-2")}>
					<Phone className="size-4" />
					Llamar
				</a>
				<Link href="/diseno/agenda" className={cn(btn.secondary, "px-2")}>
					<CalendarPlus className="size-4" />
					Agendar
				</Link>
			</div>
			<dl className="flex flex-col gap-3 text-sm">
				<div className="flex items-center gap-2 text-slate-700">
					<MapPin className="size-4 text-slate-400" />
					<dt className="sr-only">Localidad</dt>
					<dd>{c.localidad}</dd>
				</div>
				<div className="flex items-center gap-2 text-slate-700">
					<UserRound className="size-4 text-slate-400" />
					<dt className="sr-only">Contacto desde</dt>
					<dd>Escribe desde {c.desde}</dd>
				</div>
			</dl>
			<div>
				<h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Caso vinculado</h4>
				{c.caso ? (
					<Link href={`/diseno/casos/${c.caso.id}`} className="group flex items-center gap-3 rounded-2xl border border-slate-200 p-3 transition hover:-translate-y-0.5 hover:border-[#09A4B5] hover:shadow-md">
						<span className="flex size-10 items-center justify-center rounded-xl bg-[#E6F5F7] text-[#07707C]">
							<Scale className="size-5" />
						</span>
						<span className="min-w-0">
							<span className="block truncate text-sm font-semibold text-slate-900">{c.caso.titulo}</span>
							<span className="text-xs text-slate-500">Caso #{c.caso.id}</span>
						</span>
					</Link>
				) : (
					<Link href="/diseno/embudo" className="flex items-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 p-3 text-sm font-semibold text-[#07707C] hover:border-[#09A4B5]">
						<Briefcase className="size-4" />
						Potencial: ver en el embudo
					</Link>
				)}
			</div>
			<div>
				<h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
					<Tag className="size-3.5" />
					Etiquetas
				</h4>
				<div className="flex flex-wrap gap-1.5">
					{c.etiquetas.map((e) => (
						<Chip key={e} tone={toneFor(e)}>
							{e}
						</Chip>
					))}
				</div>
			</div>
		</div>
	);
}

// ── Página ─────────────────────────────────────────────────────────

export default function MensajesPage() {
	const [convs, setConvs] = useState<Conversacion[]>(() => CONVERSACIONES.map((c) => (c.id === "c1" ? { ...c, noLeidos: 0 } : c)));
	const [activa, setActiva] = useState("c1");
	const [enChat, setEnChat] = useState(false);
	const [q, setQ] = useState("");
	const [lectura, setLectura] = useState<string[]>([]);
	const [areas, setAreas] = useState<string[]>([]);
	const [texto, setTexto] = useState("");
	const [escribiendo, setEscribiendo] = useState<Record<string, boolean>>({});
	const [info, setInfo] = useState(false);
	const activaRef = useRef(activa);
	const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
	const scrollRef = useRef<HTMLDivElement>(null);
	const inputRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		activaRef.current = activa;
	}, [activa]);
	useEffect(() => () => timers.current.forEach(clearTimeout), []);

	const conv = convs.find((c) => c.id === activa) ?? convs[0];

	useEffect(() => {
		const el = scrollRef.current;
		if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
	}, [conv.mensajes.length, escribiendo, activa]);

	const lista = useMemo(() => {
		const t = q.trim().toLowerCase();
		return convs.filter(
			(c) =>
				(!t || `${c.nombre} ${preview(ultimo(c))}`.toLowerCase().includes(t)) &&
				(lectura.length === 0 || (lectura[0] === "noleidos" ? c.noLeidos > 0 : c.noLeidos === 0)) &&
				(areas.length === 0 || areas.includes(c.area)),
		);
	}, [convs, q, lectura, areas]);

	const abrir = (id: string) => {
		setActiva(id);
		setEnChat(true);
		setConvs((cs) => cs.map((c) => (c.id === id ? { ...c, noLeidos: 0 } : c)));
	};

	const actualizar = (id: string, fn: (c: Conversacion) => Conversacion) => setConvs((cs) => cs.map((c) => (c.id === id ? fn(c) : c)));
	const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));

	const enviar = (valor: string) => {
		const t = valor.trim();
		if (!t) return;
		const id = conv.id;
		const mid = `n${Date.now()}`;
		const nuevo: Mensaje = { id: mid, de: "yo", dia: "Hoy", hora: horaAhora(), tipo: "texto", texto: t, estado: "enviado" };
		// la conversación sube al tope de la lista
		setConvs((cs) => {
			const c = cs.find((x) => x.id === id);
			if (!c) return cs;
			return [{ ...c, mensajes: [...c.mensajes, nuevo] }, ...cs.filter((x) => x.id !== id)];
		});
		setTexto("");
		const estado = (e: Estado) => actualizar(id, (c) => ({ ...c, mensajes: c.mensajes.map((m) => (m.id === mid ? { ...m, estado: e } : m)) }));
		later(500, () => estado("entregado"));
		later(1100, () => estado("leido"));
		later(1500, () => setEscribiendo((e) => ({ ...e, [id]: true })));
		later(3300, () => {
			setEscribiendo((e) => ({ ...e, [id]: false }));
			const r: Mensaje = { id: `r${Date.now()}`, de: "cliente", dia: "Hoy", hora: horaAhora(), tipo: "texto", texto: AUTO_RESPUESTAS[Math.floor(Math.random() * AUTO_RESPUESTAS.length)] };
			actualizar(id, (c) => ({ ...c, mensajes: [...c.mensajes, r], noLeidos: activaRef.current === id ? 0 : c.noLeidos + 1 }));
		});
	};

	const counts = {
		todos: convs.length,
		noleidos: convs.filter((c) => c.noLeidos > 0).length,
		Legales: convs.filter((c) => c.area === "Legales").length,
		Ventas: convs.filter((c) => c.area === "Ventas").length,
	};

	return (
		<div className="flex flex-col gap-5">
			<PageHeader icon={WhatsAppIcon} tone="emerald" eyebrow="WhatsApp" title="Mensajes" description={`${counts.noleidos} conversaciones esperan respuesta.`} />

			<motion.div
				initial={{ opacity: 0, y: 16 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
				className="grid h-[calc(100dvh-13rem)] min-h-[540px] overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(16,41,58,0.04),0_8px_24px_-12px_rgba(16,41,58,0.12)] lg:grid-cols-[340px_1fr] xl:grid-cols-[340px_1fr_300px]"
			>
				{/* Lista */}
				<aside className={cn("min-h-0 flex-col border-slate-200 lg:flex lg:border-r", enChat ? "hidden" : "flex")}>
					<div className="flex flex-col gap-3 border-b border-slate-100 p-4">
						<div className="flex items-center gap-2">
							<SearchInput value={q} onChange={setQ} placeholder="Buscá un chat" className="min-w-0 flex-1" />
							<BotonFiltros
								align="left"
								onLimpiar={() => {
									setLectura([]);
									setAreas([]);
								}}
								grupos={[
									{
										id: "lectura",
										label: "Lectura",
										multiple: false,
										todos: "Todas",
										opciones: [
											{ value: "noleidos", label: "No leídas", hint: counts.noleidos },
											{ value: "leidos", label: "Leídas", hint: counts.todos - counts.noleidos },
										],
										valor: lectura,
										onChange: setLectura,
									},
									{
										id: "area",
										label: "Área",
										opciones: [
											{ value: "Legales", label: "Legales", hint: counts.Legales },
											{ value: "Ventas", label: "Ventas", hint: counts.Ventas },
										],
										valor: areas,
										onChange: setAreas,
									},
								]}
							/>
						</div>
						<FiltrosActivos
							chips={[
								...lectura.map((v) => ({ id: `l-${v}`, label: v === "noleidos" ? "No leídas" : "Leídas", quitar: () => setLectura([]) })),
								...areas.map((v) => ({ id: `a-${v}`, label: v, quitar: () => setAreas(areas.filter((x) => x !== v)) })),
							]}
							onLimpiar={() => {
								setLectura([]);
								setAreas([]);
							}}
						/>
					</div>
					<ul className="min-h-0 flex-1 overflow-y-auto p-2">
						<AnimatePresence initial={false}>
							{lista.map((c, i) => {
								const u = ultimo(c);
								const sel = c.id === activa;
								return (
									<motion.li key={c.id} layout initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0, transition: { delay: i * 0.03 } }} exit={{ opacity: 0, height: 0 }}>
										<button
											type="button"
											onClick={() => abrir(c.id)}
											aria-current={sel ? "true" : undefined}
											className={cn("relative flex w-full items-center gap-3 rounded-2xl p-3 text-left transition", sel ? "" : "hover:bg-slate-50")}
										>
											{sel && <motion.span layoutId="conv-sel" className="absolute inset-0 rounded-2xl bg-[#E6F5F7]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
											<span className="relative">
												<Avatar name={c.nombre} online={c.online} />
											</span>
											<span className="relative min-w-0 flex-1">
												<span className="flex items-baseline justify-between gap-2">
													<span className={cn("truncate text-sm", c.noLeidos ? "font-bold text-slate-900" : "font-semibold text-slate-800")}>{c.nombre}</span>
													<span className={cn("shrink-0 text-xs", c.noLeidos ? "font-semibold text-emerald-700" : "text-slate-500")}>{u?.hora}</span>
												</span>
												<span className="mt-0.5 flex items-center gap-2">
													<span className="flex min-w-0 flex-1 items-center gap-1 text-[13px] text-slate-600">
														{u?.de === "yo" && <Ticks estado={u.estado} />}
														<span className="truncate">{escribiendo[c.id] ? <em className="font-medium text-emerald-700 not-italic">escribiendo…</em> : preview(u)}</span>
													</span>
													<AnimatePresence>
														{c.noLeidos > 0 && (
															<motion.span
																key={c.noLeidos}
																initial={{ scale: 0 }}
																animate={{ scale: 1 }}
																exit={{ scale: 0 }}
																transition={{ type: "spring", stiffness: 600, damping: 15 }}
																className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 px-1.5 text-[11px] font-bold text-white"
																aria-label={`${c.noLeidos} sin leer`}
															>
																{c.noLeidos}
															</motion.span>
														)}
													</AnimatePresence>
												</span>
											</span>
										</button>
									</motion.li>
								);
							})}
						</AnimatePresence>
						{lista.length === 0 && (
							<li className="p-2">
								<EmptyState text="No hay conversaciones con ese filtro." />
							</li>
						)}
					</ul>
				</aside>

				{/* Chat */}
				<section aria-label={`Chat con ${conv.nombre}`} className={cn("min-h-0 flex-col bg-slate-50/70 lg:flex", enChat ? "flex" : "hidden")}>
					<header className="flex items-center gap-3 border-b border-slate-200 bg-white px-3 py-2.5 sm:px-4">
						<button type="button" aria-label="Volver a la lista" className={cn(btn.icon, "lg:hidden")} onClick={() => setEnChat(false)}>
							<ArrowLeft className="size-5" />
						</button>
						<Avatar name={conv.nombre} online={conv.online} />
						<div className="min-w-0 flex-1">
							<p className="truncate font-semibold text-slate-900">{conv.nombre}</p>
							<p className="truncate text-xs text-slate-600">
								{escribiendo[conv.id] ? <span className="font-semibold text-emerald-700">escribiendo…</span> : conv.online ? "En línea" : "Últ. vez hoy"}
								{conv.caso && (
									<>
										{" · "}
										<Link href={`/diseno/casos/${conv.caso.id}`} className="font-semibold text-[#07707C] hover:underline">
											{conv.caso.titulo}
										</Link>
									</>
								)}
							</p>
						</div>
						<a href={`tel:${conv.telefono.replace(/\s|-/g, "")}`} aria-label={`Llamar a ${conv.nombre}`} className={btn.icon}>
							<Phone className="size-5" />
						</a>
						<button type="button" aria-label="Ver datos del contacto" className={cn(btn.icon, "xl:hidden")} onClick={() => setInfo(true)}>
							<Info className="size-5" />
						</button>
					</header>

					<div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6">
						<AnimatePresence mode="wait">
							<motion.div key={conv.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="flex flex-col gap-2">
								{conv.mensajes.map((msg, i) => (
									<div key={msg.id} className="flex flex-col gap-2">
										{msg.dia !== conv.mensajes[i - 1]?.dia && (
											<div className="my-2 flex justify-center">
												<span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-sm ring-1 ring-slate-200">{msg.dia}</span>
											</div>
										)}
										<Burbuja msg={msg} />
									</div>
								))}
								<AnimatePresence>{escribiendo[conv.id] && <Escribiendo key="typing" />}</AnimatePresence>
							</motion.div>
						</AnimatePresence>
					</div>

					<div className="border-t border-slate-200 bg-white p-3">
						<div className="mb-2 flex gap-2 overflow-x-auto pb-1">
							{RESPUESTAS_RAPIDAS.map((r) => (
								<motion.button
									key={r}
									type="button"
									whileTap={{ scale: 0.94 }}
									whileHover={{ y: -2 }}
									onClick={() => {
										setTexto(r);
										inputRef.current?.focus();
									}}
									className="h-10 shrink-0 rounded-full border border-[#BFE4E9] bg-[#E6F5F7] px-3.5 text-[13px] font-semibold text-[#065F69] transition hover:border-[#09A4B5]"
								>
									{r}
								</motion.button>
							))}
						</div>
						<form
							className="flex items-center gap-1.5"
							onSubmit={(e) => {
								e.preventDefault();
								enviar(texto);
							}}
						>
							<button type="button" aria-label="Adjuntar archivo" className={btn.icon}>
								<Paperclip className="size-5" />
							</button>
							<label className="flex-1">
								<span className="sr-only">Escribí un mensaje</span>
								<input
									ref={inputRef}
									value={texto}
									onChange={(e) => setTexto(e.target.value)}
									placeholder="Escribí un mensaje"
									className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-[15px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#09A4B5] focus:bg-white focus:ring-4 focus:ring-[#09A4B5]/15"
								/>
							</label>
							<AnimatePresence mode="wait" initial={false}>
								{texto.trim() ? (
									<motion.button
										key="send"
										type="submit"
										aria-label="Enviar mensaje"
										initial={{ scale: 0, rotate: -45 }}
										animate={{ scale: 1, rotate: 0 }}
										exit={{ scale: 0 }}
										whileTap={{ scale: 0.88 }}
										className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#09A4B5] to-[#07707C] text-white shadow-lg shadow-[#09A4B5]/25"
									>
										<Send className="size-5" />
									</motion.button>
								) : (
									<motion.button key="mic" type="button" aria-label="Grabar audio" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className={cn(btn.icon, "size-11")}>
										<Mic className="size-5" />
									</motion.button>
								)}
							</AnimatePresence>
						</form>
					</div>
				</section>

				{/* Info */}
				<aside aria-label="Datos del contacto" className="hidden min-h-0 overflow-y-auto border-l border-slate-200 p-5 xl:block">
					<AnimatePresence mode="wait">
						<motion.div key={conv.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }}>
							<InfoContacto c={conv} />
						</motion.div>
					</AnimatePresence>
				</aside>
			</motion.div>

			<Drawer open={info} onClose={() => setInfo(false)} title={`Datos de ${conv.nombre}`}>
				<div className="mb-2 flex justify-end">
					<button type="button" aria-label="Cerrar" className={btn.icon} onClick={() => setInfo(false)}>
						<X className="size-5" />
					</button>
				</div>
				<InfoContacto c={conv} />
			</Drawer>
		</div>
	);
}
