"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
	Award,
	Cake,
	CalendarOff,
	Crown,
	ListChecks,
	Mail,
	MessageCircle,
	Phone,
	Sparkles,
	Trophy,
	UsersRound,
	X,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { BotonFiltros, FiltrosActivos } from "@/components/nuevo/TablaDatos";
import { Avatar, btn, Card, CardTitle, Chip, Drawer, EmptyState, PageHeader, Progress, SearchInput, Tabs, type Tone } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { type Area, EQUIPO, type Persona } from "./datos";

const RANGOS_CARGA = [
	{ value: "baja", label: "Hasta 60%", test: (n: number) => n < 60 },
	{ value: "media", label: "Entre 60% y 85%", test: (n: number) => n >= 60 && n < 85 },
	{ value: "alta", label: "Más de 85%", test: (n: number) => n >= 85 },
];
const AREAS: Area[] = ["Legales", "Ventas", "Marketing", "Contable", "Sistemas"];
const AREA_TONE: Record<Area, Tone> = { Legales: "teal", Ventas: "violet", Marketing: "rose", Contable: "amber", Sistemas: "blue" };

const hoy = new Date();
const mesActual = hoy.getMonth() + 1;
const cargaTone = (p: number): Tone => (p >= 85 ? "rose" : p >= 65 ? "amber" : "emerald");
const cargaTexto = (p: number) => (p >= 85 ? "Muy cargado" : p >= 65 ? "Ocupado" : "Con margen");
const fechaLarga = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("es-AR", { weekday: "short", day: "numeric", month: "short" });

function festejo(p: Persona): { tipo: "cumple" | "aniversario"; texto: string } | null {
	const [m, d] = p.cumple.split("-").map(Number);
	if (m === mesActual) return { tipo: "cumple", texto: `Cumple el ${d}` };
	const [y, mi] = p.ingreso.split("-").map(Number);
	const anios = hoy.getFullYear() - y;
	if (mi === mesActual && anios >= 1) return { tipo: "aniversario", texto: `${anios} ${anios === 1 ? "año" : "años"} en el equipo` };
	return null;
}

const aCargoLabel = (p: Persona) => (p.area === "Ventas" ? "leads" : p.area === "Legales" ? "casos" : "tareas");

// ── Ranking de representantes ──────────────────────────────────────

function Ranking({ onOpen }: { onOpen: (p: Persona) => void }) {
	const top = EQUIPO.filter((p) => p.cierresMes !== undefined)
		.sort((a, b) => (b.cierresMes ?? 0) - (a.cierresMes ?? 0))
		.slice(0, 5);
	const max = top[0]?.cierresMes ?? 1;
	const medallas = ["bg-amber-400 text-amber-950", "bg-slate-300 text-slate-800", "bg-orange-300 text-orange-950"];
	return (
		<Card index={1}>
			<CardTitle icon={Trophy} tone="amber" action={<Chip tone="violet">Cierres del mes</Chip>}>Representantes</CardTitle>
			<ol className="grid gap-2.5">
				{top.map((p, i) => (
					<li key={p.id}>
						<button type="button" onClick={() => onOpen(p)} className="group flex w-full items-center gap-3 rounded-2xl p-2 text-left transition hover:bg-slate-50">
							<span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold", medallas[i] ?? "bg-slate-100 text-slate-600")}>{i + 1}</span>
							<span className="relative">
								<Avatar name={p.nombre} />
								{i === 0 && (
									<motion.span
										className="absolute -right-2 -top-3 text-amber-500"
										initial={{ scale: 0, rotate: -30 }}
										animate={{ scale: 1, rotate: [0, -10, 10, 0] }}
										transition={{ delay: 0.8, scale: { type: "spring", stiffness: 300, damping: 12 }, rotate: { duration: 0.6, ease: "easeInOut" } }}
									>
										<Crown className="size-5 fill-amber-300" aria-label="Primer puesto" />
									</motion.span>
								)}
							</span>
							<span className="min-w-0 flex-1">
								<span className="flex items-center justify-between gap-2">
									<span className="truncate text-sm font-semibold text-slate-900">{p.nombre}</span>
									<span className="flex items-center gap-1 text-sm font-bold tabular-nums text-slate-900">
										{i === 0 && <Trophy className="size-4 text-amber-500" />}
										{p.cierresMes}
									</span>
								</span>
								<span className="mt-1.5 block h-2.5 overflow-hidden rounded-full bg-slate-100">
									<motion.span
										className={cn("block h-full rounded-full", i === 0 ? "bg-gradient-to-r from-amber-400 to-amber-500" : "bg-gradient-to-r from-violet-400 to-violet-600")}
										initial={{ width: 0 }}
										animate={{ width: `${((p.cierresMes ?? 0) / max) * 100}%` }}
										transition={{ type: "spring", stiffness: 90, damping: 18, delay: 0.25 + i * 0.1 }}
									/>
								</span>
							</span>
						</button>
					</li>
				))}
			</ol>
		</Card>
	);
}

// ── Tarjeta de persona ─────────────────────────────────────────────

function TarjetaPersona({ p, onOpen }: { p: Persona; onOpen: () => void }) {
	const f = festejo(p);
	return (
		<motion.div
			layout
			initial={{ opacity: 0, scale: 0.92, y: 12 }}
			animate={{ opacity: 1, scale: 1, y: 0 }}
			exit={{ opacity: 0, scale: 0.92 }}
			transition={{ type: "spring", stiffness: 320, damping: 30 }}
			whileHover={{ y: -5 }}
			className="group relative flex flex-col items-center gap-3 rounded-3xl border border-slate-200/80 bg-white p-5 text-center shadow-[0_1px_2px_rgba(16,41,58,0.04),0_8px_24px_-12px_rgba(16,41,58,0.12)] transition-shadow hover:shadow-xl"
		>
			<button type="button" onClick={onOpen} aria-label={`Ver perfil de ${p.nombre}`} className="absolute inset-0 rounded-3xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#09A4B5]/30" />
			{f && (
				<motion.span
					initial={{ scale: 0 }}
					animate={{ scale: 1 }}
					transition={{ type: "spring", stiffness: 400, damping: 14, delay: 0.3 }}
					className={cn("pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold", f.tipo === "cumple" ? "bg-rose-100 text-rose-800" : "bg-amber-100 text-amber-900")}
				>
					{f.tipo === "cumple" ? <Cake className="size-3.5" /> : <Award className="size-3.5" />}
					{f.texto}
				</motion.span>
			)}
			<div className="pointer-events-none mt-3 transition-transform group-hover:scale-105">
				<Avatar name={p.nombre} size="xl" online={p.online} />
			</div>
			<div className="pointer-events-none">
				<h3 className="text-base font-bold text-slate-900">{p.nombre}</h3>
				<p className="text-sm text-slate-600">{p.rol}</p>
			</div>
			<div className="pointer-events-none flex flex-wrap justify-center gap-1.5">
				<Chip tone={AREA_TONE[p.area]}>{p.area}</Chip>
				<Chip tone="slate">{p.aCargo} {aCargoLabel(p)}</Chip>
			</div>
			<div className="pointer-events-none w-full text-left">
				<div className="mb-1.5 flex items-center justify-between text-xs">
					<span className="font-medium text-slate-600">Carga de trabajo</span>
					<span className={cn("font-bold", cargaTone(p.carga) === "rose" ? "text-rose-700" : cargaTone(p.carga) === "amber" ? "text-amber-800" : "text-emerald-700")}>
						{p.carga}% · {cargaTexto(p.carga)}
					</span>
				</div>
				<Progress value={p.carga} tone={cargaTone(p.carga)} />
			</div>
			<div className="relative mt-1 grid w-full grid-cols-2 gap-2">
				<Link href="/diseno/mensajes" className={cn(btn.secondary, "h-10 px-2 text-xs")} aria-label={`Mandar mensaje a ${p.nombre}`}>
					<MessageCircle className="size-4" /> Mensaje
				</Link>
				<Link href="/diseno/tareas" className={cn(btn.secondary, "h-10 px-2 text-xs")} aria-label={`Ver tareas de ${p.nombre}`}>
					<ListChecks className="size-4" /> Tareas
				</Link>
			</div>
		</motion.div>
	);
}

// ── Detalle ────────────────────────────────────────────────────────

function Perfil({ p, onClose }: { p: Persona; onClose: () => void }) {
	const f = festejo(p);
	const antig = hoy.getFullYear() - Number(p.ingreso.slice(0, 4));
	return (
		<div className="flex flex-col gap-6">
			<div className="flex justify-end">
				<button type="button" onClick={onClose} aria-label="Cerrar perfil" className={btn.icon}><X className="size-5" /></button>
			</div>
			<div className="-mt-6 flex flex-col items-center gap-3 text-center">
				<motion.div initial={{ scale: 0.5, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 280, damping: 14 }}>
					<Avatar name={p.nombre} size="xl" online={p.online} />
				</motion.div>
				<div>
					<h2 className="text-xl font-bold tracking-tight text-slate-900">{p.nombre}</h2>
					<p className="text-sm text-slate-600">{p.rol} · {p.online ? "En línea" : "Desconectado"}</p>
				</div>
				<div className="flex flex-wrap justify-center gap-1.5">
					<Chip tone={AREA_TONE[p.area]}>{p.area}</Chip>
					<Chip tone="slate">{antig < 1 ? "Ingresó este año" : `${antig} ${antig === 1 ? "año" : "años"} en el estudio`}</Chip>
					{f && <Chip tone={f.tipo === "cumple" ? "rose" : "amber"}>{f.tipo === "cumple" ? <Cake className="size-3.5" /> : <Sparkles className="size-3.5" />} {f.texto}</Chip>}
				</div>
				<div className="flex gap-2">
					<Link href="/diseno/mensajes" className={btn.secondary}><MessageCircle className="size-4" /> Mensaje</Link>
					<a href={`mailto:${p.email}`} aria-label={`Email a ${p.nombre}`} className={cn(btn.icon, "size-11 border border-slate-200")}><Mail className="size-[18px]" /></a>
					<a href="tel:+543492000000" aria-label={`Llamar al interno ${p.interno}`} className={cn(btn.icon, "size-11 border border-slate-200")}><Phone className="size-[18px]" /></a>
				</div>
			</div>

			<section>
				<h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Indicadores del mes</h3>
				<div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
					{p.kpis.map((k, i) => (
						<motion.div key={k.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.07 }} className="rounded-2xl bg-gradient-to-br from-violet-50 to-white p-3 ring-1 ring-inset ring-violet-100">
							<p className="text-xl font-bold tabular-nums text-slate-900">{k.valor}</p>
							<p className="text-xs text-slate-600">{k.label}</p>
						</motion.div>
					))}
				</div>
				<div className="mt-4">
					<div className="mb-1.5 flex justify-between text-sm">
						<span className="text-slate-600">Carga de trabajo</span>
						<span className="font-semibold text-slate-900">{p.carga}%</span>
					</div>
					<Progress value={p.carga} tone={cargaTone(p.carga)} />
				</div>
			</section>

			<section>
				<h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Próximas ausencias</h3>
				{p.ausencias.length ? (
					<ul className="grid gap-2">
						{p.ausencias.map((a) => (
							<li key={a.desde} className="flex items-center gap-3 rounded-2xl bg-amber-50 p-3">
								<span className="flex size-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800"><CalendarOff className="size-[18px]" /></span>
								<span>
									<span className="block text-sm font-semibold text-slate-900">{a.motivo}</span>
									<span className="text-xs capitalize text-slate-600">{a.desde === a.hasta ? fechaLarga(a.desde) : `${fechaLarga(a.desde)} → ${fechaLarga(a.hasta)}`}</span>
								</span>
							</li>
						))}
					</ul>
				) : (
					<EmptyState text="No tiene ausencias cargadas." />
				)}
			</section>

			<Link href="/diseno/tareas" className={btn.primary}><ListChecks className="size-4" /> Ver sus tareas</Link>
		</div>
	);
}

// ── Página ─────────────────────────────────────────────────────────

export default function EquipoPage() {
	const [areas, setAreas] = useState<string[]>([]);
	const [conexion, setConexion] = useState<string[]>([]);
	const [cargas, setCargas] = useState<string[]>([]);
	const [q, setQ] = useState("");
	const [abierta, setAbierta] = useState<Persona | null>(null);

	const lista = useMemo(() => {
		const t = q.trim().toLowerCase();
		return EQUIPO.filter(
			(p) =>
				(areas.length === 0 || areas.includes(p.area)) &&
				(conexion.length === 0 || (conexion[0] === "online") === p.online) &&
				(cargas.length === 0 || RANGOS_CARGA.some((r) => cargas.includes(r.value) && r.test(p.carga))) &&
				(!t || `${p.nombre} ${p.rol}`.toLowerCase().includes(t)),
		);
	}, [areas, conexion, cargas, q]);
	const limpiar = () => {
		setAreas([]);
		setConexion([]);
		setCargas([]);
	};
	const chips = [
		...areas.map((a) => ({ id: `a-${a}`, label: a, quitar: () => setAreas(areas.filter((x) => x !== a)) })),
		...conexion.map((c) => ({ id: `c-${c}`, label: c === "online" ? "En línea" : "Desconectados", quitar: () => setConexion([]) })),
		...cargas.map((c) => ({ id: `k-${c}`, label: `Carga: ${RANGOS_CARGA.find((r) => r.value === c)?.label.toLowerCase()}`, quitar: () => setCargas(cargas.filter((x) => x !== c)) })),
	];

	const enLinea = EQUIPO.filter((p) => p.online).length;
	const festejos = EQUIPO.map((p) => ({ p, f: festejo(p) })).filter((x) => x.f);
	const sobrecargados = EQUIPO.filter((p) => p.carga >= 85);

	return (
		<div className="flex flex-col gap-6">
			<PageHeader
				icon={UsersRound}
				tone="violet"
				title="Equipo"
				description={`${EQUIPO.length} personas · ${enLinea} en línea ahora`}
			/>

			<div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
				<div className="lg:col-span-2">
					<Ranking onOpen={setAbierta} />
				</div>
				<div className="flex flex-col gap-6">
					<Card index={2}>
						<CardTitle icon={Cake} tone="rose">Este mes festejamos</CardTitle>
						<ul className="grid gap-2">
							{festejos.map(({ p, f }) => (
								<li key={p.id}>
									<button type="button" onClick={() => setAbierta(p)} className="flex w-full items-center gap-3 rounded-2xl p-1.5 text-left transition hover:bg-slate-50">
										<Avatar name={p.nombre} size="sm" />
										<span className="flex-1 text-sm font-semibold text-slate-900">{p.nombre}</span>
										<span className="text-xs text-slate-600">{f?.texto}</span>
									</button>
								</li>
							))}
						</ul>
					</Card>
					<Card index={3}>
						<CardTitle icon={Sparkles} tone="amber">Atención con la carga</CardTitle>
						<p className="text-sm text-slate-600">
							{sobrecargados.length} {sobrecargados.length === 1 ? "persona está" : "personas están"} arriba del 85%:{" "}
							<span className="font-semibold text-slate-900">{sobrecargados.map((p) => p.nombre).join(", ")}</span>. Conviene repartir.
						</p>
					</Card>
				</div>
			</div>

			<div className="flex flex-col gap-3">
				<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					<SearchInput value={q} onChange={setQ} placeholder="Buscá por nombre o rol" className="w-full sm:max-w-sm" />
					<div className="flex items-center gap-3">
						<span className="text-sm text-slate-600" aria-live="polite">
							{lista.length === 1 ? "1 persona" : `${lista.length} personas`}
						</span>
						<BotonFiltros
							onLimpiar={limpiar}
							grupos={[
								{ id: "area", label: "Área", opciones: AREAS.map((a) => ({ value: a, label: a, hint: EQUIPO.filter((p) => p.area === a).length })), valor: areas, onChange: setAreas },
								{
									id: "conexion",
									label: "Conexión",
									multiple: false,
									todos: "Todos",
									opciones: [
										{ value: "online", label: "En línea", dot: "bg-emerald-500", hint: EQUIPO.filter((p) => p.online).length },
										{ value: "offline", label: "Desconectados", dot: "bg-slate-300", hint: EQUIPO.filter((p) => !p.online).length },
									],
									valor: conexion,
									onChange: setConexion,
								},
								{ id: "carga", label: "Carga de trabajo", opciones: RANGOS_CARGA.map((r) => ({ value: r.value, label: r.label, hint: EQUIPO.filter((p) => r.test(p.carga)).length })), valor: cargas, onChange: setCargas },
							]}
						/>
					</div>
				</div>
				<FiltrosActivos chips={chips} onLimpiar={limpiar} />
			</div>

			{lista.length === 0 ? (
				<EmptyState text="No hay nadie con ese nombre en esta área." icon={UsersRound} />
			) : (
				<motion.div layout className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
					<AnimatePresence mode="popLayout">
						{lista.map((p) => (
							<TarjetaPersona key={p.id} p={p} onOpen={() => setAbierta(p)} />
						))}
					</AnimatePresence>
				</motion.div>
			)}

			<Drawer open={!!abierta} onClose={() => setAbierta(null)} title={abierta ? `Perfil de ${abierta.nombre}` : "Perfil"}>
				{abierta && <Perfil p={abierta} onClose={() => setAbierta(null)} />}
			</Drawer>
		</div>
	);
}
