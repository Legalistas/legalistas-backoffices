"use client";

/**
 * Campana de notificaciones del rediseño, con animaciones.
 * - CampanaReal: usa el NotificationProvider existente (datos reales, /nuevo).
 * - CampanaDemo: avisos de ejemplo que llegan solos cada tanto (/diseno).
 */
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "framer-motion";
import { Bell, BellOff, CheckCheck, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useNotifications } from "@/components/notification-provider";
import { getCategory } from "@/components/notifications/notification-categories";
import { showNotificationToast } from "@/components/notifications/notification-toast";
import { cn } from "@/lib/utils";

export interface Aviso {
	id: number;
	message: string;
	type: string;
	link?: string | null;
	read: boolean;
	createdAt: string;
}

function hace(iso: string) {
	const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
	if (s < 60) return "recién";
	if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
	if (s < 86400) return `hace ${Math.floor(s / 3600)} h`;
	const d = Math.floor(s / 86400);
	return d === 1 ? "ayer" : `hace ${d} días`;
}

// ── Pieza visual ───────────────────────────────────────────────────

function CampanaUI({
	avisos,
	sonando,
	onAbrir,
	onLeer,
	onLeerTodas,
	verTodas,
}: {
	avisos: Aviso[];
	sonando: boolean;
	onAbrir?: () => void;
	onLeer: (a: Aviso) => void;
	onLeerTodas?: () => void;
	verTodas: string;
}) {
	const [open, setOpen] = useState(false);
	const [filtro, setFiltro] = useState<"todas" | "sin-leer">("todas");
	const controls = useAnimationControls();
	const reduce = useReducedMotion();
	const router = useRouter();
	const ref = useRef<HTMLDivElement>(null);
	const sinLeer = avisos.filter((a) => !a.read).length;
	const lista = (filtro === "sin-leer" ? avisos.filter((a) => !a.read) : avisos).slice(0, 12);

	// Sacudida de la campana cuando llega algo nuevo.
	useEffect(() => {
		if (sonando && !reduce) {
			controls.start({
				rotate: [0, -22, 20, -16, 12, -6, 0],
				transition: { duration: 0.9, ease: "easeInOut" },
			});
		}
	}, [sonando, controls, reduce]);

	// Cerrar con clic afuera o Escape.
	useEffect(() => {
		if (!open) return;
		const onDown = (e: MouseEvent) => {
			if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
		};
		const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
		document.addEventListener("mousedown", onDown);
		document.addEventListener("keydown", onKey);
		return () => {
			document.removeEventListener("mousedown", onDown);
			document.removeEventListener("keydown", onKey);
		};
	}, [open]);

	return (
		<div ref={ref} className="relative">
			<motion.button
				type="button"
				aria-label={sinLeer ? `Notificaciones, ${sinLeer} sin leer` : "Notificaciones"}
				aria-expanded={open}
				onClick={() => {
					if (!open) onAbrir?.();
					setOpen((o) => !o);
				}}
				whileHover={{ scale: 1.06 }}
				whileTap={{ scale: 0.92 }}
				className={cn(
					"relative flex size-11 items-center justify-center rounded-xl border bg-white text-slate-700 shadow-sm transition-colors",
					open ? "border-[#09A4B5] text-[#07808E]" : "border-slate-200 hover:border-slate-300",
				)}
			>
				{/* Ondas mientras haya sin leer */}
				{/* Ondas solo un momento cuando llega algo nuevo (fijas se veían como doble borde). */}
				<AnimatePresence>
					{sonando && !reduce && (
						<motion.span
							key="onda"
							aria-hidden="true"
							className="absolute inset-0 rounded-xl ring-2 ring-[#09A4B5]"
							initial={{ scale: 1, opacity: 0.6 }}
							animate={{ scale: 1.45, opacity: 0 }}
							exit={{ opacity: 0 }}
							transition={{ duration: 0.9, repeat: 2, ease: "easeOut" }}
						/>
					)}
				</AnimatePresence>
				<motion.span animate={controls} style={{ originY: 0.15 }} className="flex">
					<Bell className="size-5" />
				</motion.span>
				<AnimatePresence>
					{sinLeer > 0 && (
						<motion.span
							key={sinLeer}
							initial={{ scale: 0, y: 4 }}
							animate={{ scale: 1, y: 0 }}
							exit={{ scale: 0 }}
							transition={{ type: "spring", stiffness: 600, damping: 15 }}
							className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[11px] font-bold text-white shadow-md ring-2 ring-white"
						>
							{sinLeer > 99 ? "99+" : sinLeer}
						</motion.span>
					)}
				</AnimatePresence>
			</motion.button>

			<AnimatePresence>
				{open && (
					<motion.div
						role="dialog"
						aria-label="Notificaciones"
						initial={{ opacity: 0, scale: 0.9, y: -8 }}
						animate={{ opacity: 1, scale: 1, y: 0 }}
						exit={{ opacity: 0, scale: 0.95, y: -6 }}
						transition={{ type: "spring", stiffness: 420, damping: 30 }}
						style={{ originX: 1, originY: 0 }}
						className="absolute right-0 top-14 z-50 flex max-h-[70vh] w-[min(92vw,400px)] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/15"
					>
						<div className="flex items-center justify-between gap-2 bg-gradient-to-br from-[#0B6E7A] to-[#07808E] px-5 py-4 text-white">
							<div>
								<p className="text-base font-bold">Notificaciones</p>
								<p className="text-xs text-[#CDF3F7]">{sinLeer ? `${sinLeer} sin leer` : "Estás al día"}</p>
							</div>
							<div className="flex items-center gap-1">
								{onLeerTodas && sinLeer > 0 && (
									<motion.button
										type="button"
										whileTap={{ scale: 0.92 }}
										onClick={onLeerTodas}
										className="flex h-9 items-center gap-1.5 rounded-lg bg-white/15 px-2.5 text-xs font-semibold hover:bg-white/25"
									>
										<CheckCheck className="size-4" /> Marcar todas
									</motion.button>
								)}
								<button type="button" aria-label="Cerrar" onClick={() => setOpen(false)} className="flex size-9 items-center justify-center rounded-lg hover:bg-white/15">
									<X className="size-4" />
								</button>
							</div>
						</div>

						<div className="flex gap-1 border-b border-slate-100 px-3 py-2">
							{(["todas", "sin-leer"] as const).map((f) => (
								<button
									key={f}
									type="button"
									onClick={() => setFiltro(f)}
									className={cn("relative h-8 rounded-lg px-3 text-xs font-semibold", filtro === f ? "text-[#065F69]" : "text-slate-500 hover:text-slate-800")}
								>
									{filtro === f && (
										<motion.span layoutId="campana-filtro" className="absolute inset-0 rounded-lg bg-[#E6F5F7]" transition={{ type: "spring", stiffness: 500, damping: 35 }} />
									)}
									<span className="relative">{f === "todas" ? "Todas" : "Sin leer"}</span>
								</button>
							))}
						</div>

						<div className="min-h-0 flex-1 overflow-y-auto p-2">
							{lista.length === 0 ? (
								<motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-slate-500">
									<motion.span
										animate={reduce ? undefined : { rotate: [0, -10, 10, 0] }}
										transition={{ duration: 1.2, repeat: Number.POSITIVE_INFINITY, repeatDelay: 1.5 }}
										className="flex size-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700"
									>
										<BellOff className="size-6" />
									</motion.span>
									No hay nada pendiente. ¡Bien ahí!
								</motion.div>
							) : (
								<motion.ul
									initial="hidden"
									animate="show"
									variants={{ hidden: {}, show: { transition: { staggerChildren: 0.04 } } }}
									className="flex flex-col gap-1"
								>
									<AnimatePresence initial={false}>
										{lista.map((a) => {
											const cat = getCategory(a.type);
											const Icon = cat.icon;
											return (
												<motion.li
													key={a.id}
													layout
													variants={{ hidden: { opacity: 0, x: 16 }, show: { opacity: 1, x: 0 } }}
													initial={{ opacity: 0, x: 16 }}
													animate={{ opacity: 1, x: 0 }}
													exit={{ opacity: 0, height: 0, marginTop: 0 }}
												>
													<button
														type="button"
														onClick={() => {
															onLeer(a);
															setOpen(false);
															router.push(a.link || verTodas);
														}}
														className={cn(
															"group flex w-full items-start gap-3 rounded-2xl px-3 py-3 text-left transition",
															a.read ? "hover:bg-slate-50" : "bg-[#F0FAFB] hover:bg-[#E6F5F7]",
														)}
													>
														<motion.span whileHover={{ rotate: -8, scale: 1.08 }} className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", cat.soft)}>
															<Icon className="size-[18px]" />
														</motion.span>
														<span className="flex min-w-0 flex-1 flex-col gap-0.5">
															<span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{cat.label}</span>
															<span className={cn("line-clamp-2 text-sm", a.read ? "text-slate-600" : "font-semibold text-slate-900")}>{a.message}</span>
															<span className="text-xs text-slate-500">{hace(a.createdAt)}</span>
														</span>
														<AnimatePresence>
															{!a.read && (
																<motion.span
																	initial={{ scale: 0 }}
																	animate={{ scale: 1 }}
																	exit={{ scale: 0 }}
																	className="mt-1.5 size-2.5 shrink-0 rounded-full bg-[#09A4B5] shadow-[0_0_0_4px_rgba(9,164,181,0.15)]"
																/>
															)}
														</AnimatePresence>
													</button>
												</motion.li>
											);
										})}
									</AnimatePresence>
								</motion.ul>
							)}
						</div>

						<button
							type="button"
							onClick={() => {
								setOpen(false);
								router.push(verTodas);
							}}
							className="border-t border-slate-100 py-3 text-center text-sm font-semibold text-[#07707C] hover:bg-slate-50"
						>
							Ver todas las notificaciones
						</button>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}

// ── Con datos reales (/nuevo) ──────────────────────────────────────

export function CampanaReal() {
	const { notifications, markNotificationAsRead, isRinging, refreshNotifications } = useNotifications();
	return (
		<CampanaUI
			avisos={notifications}
			sonando={isRinging}
			onAbrir={() => {
				refreshNotifications();
			}}
			onLeer={(a) => {
				if (!a.read) markNotificationAsRead(a.id);
			}}
			verTodas="/admin/notifications"
		/>
	);
}

// ── Demo (/diseno) ─────────────────────────────────────────────────

const ENTRANTES: Omit<Aviso, "id" | "createdAt" | "read">[] = [
	{ type: "nota", message: "Dra. Ríos te mencionó en Gómez c/ Aseguradora: «¿Revisás el escrito?»", link: "/diseno/casos/101" },
	{ type: "sisfe_novedad", message: "Nuevo movimiento en el expediente 1234/2026", link: "/diseno/casos/101" },
	{ type: "workspace_mencion", message: "Te asignaron «Preparar propuesta de acuerdo»", link: "/diseno/tareas" },
	{ type: "lead", message: "Entró un potencial nuevo por WhatsApp: accidente de tránsito", link: "/diseno/embudo" },
];

export function CampanaDemo() {
	const ahora = Date.now();
	const iso = (minAtras: number) => new Date(ahora - minAtras * 60_000).toISOString();
	const [avisos, setAvisos] = useState<Aviso[]>(() => [
		{ id: 1, type: "nota", message: "Dr. Paz te mencionó en Suárez c/ ART: «Mañana es la comisión médica»", link: "/diseno/casos/102", read: false, createdAt: iso(12) },
		{ id: 2, type: "workspace_mencion", message: "Vence hoy: presentar escrito de ofrecimiento de prueba", link: "/diseno/tareas", read: false, createdAt: iso(45) },
		{ id: 3, type: "sisfe_novedad", message: "Se proveyó el escrito en Molina c/ Empleador", link: "/diseno/casos/103", read: false, createdAt: iso(180) },
		{ id: 4, type: "lead", message: "3 consultas nuevas desde la web", link: "/diseno/embudo", read: true, createdAt: iso(60 * 26) },
		{ id: 5, type: "caja", message: "Se registró un ingreso de honorarios", link: "/diseno/finanzas", read: true, createdAt: iso(60 * 50) },
	]);
	const [sonando, setSonando] = useState(false);
	const router = useRouter();
	const siguiente = useRef(0);

	// Cada 25 s llega un aviso nuevo de ejemplo (el primero a los 6 s).
	useEffect(() => {
		const llegar = () => {
			const base = ENTRANTES[siguiente.current % ENTRANTES.length];
			siguiente.current += 1;
			const nuevo: Aviso = { ...base, id: Date.now(), read: false, createdAt: new Date().toISOString() };
			setAvisos((prev) => [nuevo, ...prev]);
			// Mismo aviso flotante (sonner) que usa el backoffice; el estilo animado
			// lo pone nuevo-toasts.css dentro del Toaster del rediseño.
			const cat = getCategory(nuevo.type);
			showNotificationToast({
				id: `demo-${nuevo.id}`,
				icon: cat.icon,
				iconClass: cat.soft,
				title: `Nueva notificación · ${cat.label}`,
				message: nuevo.message,
				duration: 7000,
				onOpen: () => {
					setAvisos((prev) => prev.map((x) => (x.id === nuevo.id ? { ...x, read: true } : x)));
					router.push(nuevo.link || "/diseno");
				},
			});
			setSonando(true);
			setTimeout(() => setSonando(false), 1000);
		};
		const primero = setTimeout(llegar, 6000);
		const cada = setInterval(llegar, 25000);
		return () => {
			clearTimeout(primero);
			clearInterval(cada);
		};
	}, [router]);

	const leer = (a: Aviso) => setAvisos((prev) => prev.map((x) => (x.id === a.id ? { ...x, read: true } : x)));

	return (
		<CampanaUI
				avisos={avisos}
				sonando={sonando}
				onLeer={leer}
				onLeerTodas={() => setAvisos((prev) => prev.map((x) => ({ ...x, read: true })))}
				verTodas="/diseno/pronto/notifications"
			/>
	);
}
