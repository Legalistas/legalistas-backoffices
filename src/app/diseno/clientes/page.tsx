"use client";

import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import {
	CalendarClock,
	FileText,
	FolderOpen,
	IdCard,
	LayoutGrid,
	List,
	Mail,
	MapPin,
	Phone,
	Sparkles,
	UserPlus,
	Users,
	UserX,
	Video,
	X,
} from "lucide-react";
import Link from "next/link";
import type React from "react";
import { useMemo, useState } from "react";
import { BotonFiltros, type ColumnaTabla, FiltrosActivos, TablaDatos } from "@/components/nuevo/TablaDatos";
import { Avatar, btn, Card, Chip, Drawer, EmptyState, PageHeader, SearchInput, StatCard, Tabs, type Tone, WhatsAppIcon } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { CLIENTES, type Cliente, type Contacto, type EstadoCliente } from "./datos";

type Filtro = "todos" | EstadoCliente;
type Vista = "tarjetas" | "lista";

const CASOS_DEMO = new Set([101, 102, 103, 104]);
const ESTADO: Record<EstadoCliente, { label: string; tone: Tone }> = {
	activo: { label: "Con caso activo", tone: "emerald" },
	potencial: { label: "Potencial", tone: "amber" },
	cerrado: { label: "Cerrado", tone: "slate" },
};
const CANAL: Record<Contacto["canal"], { label: string; icon: React.ComponentType<{ className?: string }>; tone: Tone }> = {
	whatsapp: { label: "WhatsApp", icon: WhatsAppIcon, tone: "emerald" },
	llamada: { label: "Llamada", icon: Phone, tone: "blue" },
	email: { label: "Email", icon: Mail, tone: "violet" },
	reunion: { label: "Reunión", icon: Video, tone: "amber" },
};

const haceTexto = (d: number) => (d === 0 ? "hoy" : d === 1 ? "ayer" : `hace ${d} días`);
const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-AR", { day: "2-digit", month: "short", year: "numeric" });
const telHref = (t: string) => `tel:+54${t.replace(/\D/g, "")}`;

function CasoChip({ id, titulo }: { id: number; titulo: string }) {
	const corto = titulo.split(" c/ ")[1] ? `#${id} · c/ ${titulo.split(" c/ ")[1]}` : `#${id}`;
	if (CASOS_DEMO.has(id)) {
		return (
			<Link
				href={`/diseno/casos/${id}`}
				onClick={(e) => e.stopPropagation()}
				className="inline-flex items-center gap-1 rounded-full bg-[#E6F5F7] px-2.5 py-1 text-xs font-semibold text-[#065F69] ring-1 ring-inset ring-[#BFE4E9] transition hover:bg-[#D3EEF1]"
			>
				<FolderOpen className="size-3.5" /> {corto}
			</Link>
		);
	}
	return (
		<Chip tone="slate">
			<FolderOpen className="size-3.5" /> {corto}
		</Chip>
	);
}

function Acciones({ c }: { c: Cliente }) {
	const cls = "inline-flex size-10 items-center justify-center rounded-xl transition hover:-translate-y-0.5";
	return (
		<div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
			<Link href="/diseno/mensajes" aria-label={`WhatsApp a ${c.nombre}`} className={cn(cls, "bg-emerald-50 text-emerald-700 hover:bg-emerald-100")}>
				<WhatsAppIcon className="size-[18px]" />
			</Link>
			<a href={telHref(c.telefono)} aria-label={`Llamar a ${c.nombre}`} className={cn(cls, "bg-blue-50 text-blue-700 hover:bg-blue-100")}>
				<Phone className="size-[18px]" />
			</a>
			<a href={`mailto:${c.email}`} aria-label={`Escribir un email a ${c.nombre}`} className={cn(cls, "bg-violet-50 text-violet-700 hover:bg-violet-100")}>
				<Mail className="size-[18px]" />
			</a>
		</div>
	);
}

function UltimoContacto({ dias }: { dias: number }) {
	const frio = dias >= 30;
	return (
		<span className={cn("inline-flex items-center gap-1.5 text-xs font-medium", frio ? "text-rose-700" : "text-slate-600")}>
			<CalendarClock className="size-3.5" />
			Último contacto {haceTexto(dias)}
		</span>
	);
}

function TarjetaCliente({ c, onOpen }: { c: Cliente; onOpen: () => void }) {
	return (
		<motion.div
			layout
			initial={{ opacity: 0, scale: 0.94, y: 10 }}
			animate={{ opacity: 1, scale: 1, y: 0 }}
			exit={{ opacity: 0, scale: 0.94 }}
			transition={{ type: "spring", stiffness: 320, damping: 30 }}
			whileHover={{ y: -4 }}
			className="group relative flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,41,58,0.04),0_8px_24px_-12px_rgba(16,41,58,0.12)] transition-shadow hover:shadow-xl"
		>
			<button type="button" onClick={onOpen} aria-label={`Ver ficha de ${c.nombre}`} className="absolute inset-0 rounded-3xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#09A4B5]/30" />
			<div className="pointer-events-none relative flex items-start gap-3">
				<Avatar name={c.nombre} size="lg" />
				<div className="min-w-0 flex-1">
					<h3 className="truncate text-base font-bold text-slate-900">{c.nombre}</h3>
					<p className="text-xs text-slate-500">DNI {c.dni}</p>
				</div>
				<Chip tone={ESTADO[c.estado].tone}>{ESTADO[c.estado].label}</Chip>
			</div>
			<div className="pointer-events-none relative grid gap-1.5 text-sm text-slate-600">
				<span className="flex items-center gap-2"><MapPin className="size-4 text-slate-400" /> {c.ciudad}</span>
				<span className="flex items-center gap-2"><Phone className="size-4 text-slate-400" /> {c.telefono}</span>
			</div>
			<div className="relative flex min-h-7 flex-wrap gap-1.5">
				{c.casos.length ? c.casos.map((k) => <CasoChip key={k.id} id={k.id} titulo={k.titulo} />) : <span className="pointer-events-none text-xs text-slate-500">Sin casos todavía</span>}
			</div>
			<div className="relative mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
				<span className="pointer-events-none"><UltimoContacto dias={c.ultimoContacto} /></span>
				<Acciones c={c} />
			</div>
		</motion.div>
	);
}

const fechaCorta = (iso: string) => new Date(iso).toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "2-digit" });

const COLUMNAS_CLIENTES: ColumnaTabla<Cliente>[] = [
	{
		id: "cliente",
		label: "Cliente",
		fija: true,
		orden: (c) => c.nombre,
		className: "min-w-[220px]",
		render: (c) => (
			<span className="flex items-center gap-3">
				<Avatar name={c.nombre} />
				<span className="min-w-0">
					<span className="block truncate font-semibold text-slate-900">{c.nombre}</span>
					<span className="block text-xs text-slate-500">DNI {c.dni}</span>
				</span>
			</span>
		),
	},
	{ id: "ciudad", label: "Ciudad", orden: (c) => c.ciudad, className: "whitespace-nowrap", render: (c) => <span className="text-slate-600">{c.ciudad}</span> },
	{
		id: "casos",
		label: "Casos",
		orden: (c) => c.casos.length,
		className: "min-w-[200px]",
		render: (c) => (
			<div className="flex flex-wrap gap-1.5">{c.casos.length ? c.casos.map((k) => <CasoChip key={k.id} id={k.id} titulo={k.titulo} />) : <span className="text-xs text-slate-500">—</span>}</div>
		),
	},
	{ id: "estado", label: "Estado", orden: (c) => c.estado, className: "whitespace-nowrap", render: (c) => <Chip tone={ESTADO[c.estado].tone}>{ESTADO[c.estado].label}</Chip> },
	{ id: "contacto", label: "Último contacto", orden: (c) => c.ultimoContacto, className: "whitespace-nowrap", render: (c) => <UltimoContacto dias={c.ultimoContacto} /> },
	{ id: "telefono", label: "Teléfono", oculta: true, className: "whitespace-nowrap", render: (c) => <span className="tabular-nums text-slate-600">{c.telefono}</span> },
	{ id: "email", label: "Email", oculta: true, orden: (c) => c.email, className: "whitespace-nowrap", render: (c) => <span className="text-slate-600">{c.email}</span> },
	{ id: "origen", label: "Origen", oculta: true, orden: (c) => c.origen, className: "whitespace-nowrap", render: (c) => <span className="text-slate-600">{c.origen}</span> },
	{ id: "alta", label: "Cliente desde", oculta: true, orden: (c) => c.alta, className: "whitespace-nowrap", render: (c) => <span className="tabular-nums text-slate-600">{fechaCorta(c.alta)}</span> },
	{ id: "acciones", label: "Acciones", fija: true, align: "right", className: "w-[1%]", render: (c) => <Acciones c={c} /> },
];

const RANGOS_CONTACTO = [
	{ value: "semana", label: "Esta semana", test: (d: number) => d < 7 },
	{ value: "mes", label: "Entre 7 y 30 días", test: (d: number) => d >= 7 && d < 30 },
	{ value: "frio", label: "Hace más de 30 días", test: (d: number) => d >= 30 },
] as const;
type RangoContacto = (typeof RANGOS_CONTACTO)[number]["value"];

const opcionesDe = (f: (c: Cliente) => string) => {
	const m = new Map<string, number>();
	for (const c of CLIENTES) m.set(f(c), (m.get(f(c)) ?? 0) + 1);
	return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0], "es")).map(([value, n]) => ({ value, label: value, hint: n }));
};
const OPCIONES_CIUDAD = opcionesDe((c) => c.ciudad);
const OPCIONES_ORIGEN = opcionesDe((c) => c.origen);

function DetalleCliente({ c, onClose }: { c: Cliente; onClose: () => void }) {
	const datos: [React.ComponentType<{ className?: string }>, string, string][] = [
		[IdCard, "DNI", c.dni],
		[MapPin, "Ciudad", `${c.ciudad}, Santa Fe`],
		[Phone, "Teléfono", c.telefono],
		[Mail, "Email", c.email],
		[Sparkles, "Origen", c.origen],
		[CalendarClock, "Cliente desde", fecha(c.alta)],
	];
	return (
		<div className="flex flex-col gap-6">
			<div className="flex items-start justify-between gap-3">
				<div className="flex items-center gap-4">
					<motion.div initial={{ scale: 0.6, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 16 }}>
						<Avatar name={c.nombre} size="xl" />
					</motion.div>
					<div>
						<h2 className="text-xl font-bold tracking-tight text-slate-900">{c.nombre}</h2>
						<div className="mt-1.5"><Chip tone={ESTADO[c.estado].tone}>{ESTADO[c.estado].label}</Chip></div>
					</div>
				</div>
				<button type="button" onClick={onClose} aria-label="Cerrar ficha" className={btn.icon}>
					<X className="size-5" />
				</button>
			</div>
			<Acciones c={c} />

			<section>
				<h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Datos</h3>
				<dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
					{datos.map(([Icon, k, v]) => (
						<div key={k} className="rounded-2xl bg-slate-50 px-3 py-2.5">
							<dt className="flex items-center gap-1.5 text-xs text-slate-500"><Icon className="size-3.5" /> {k}</dt>
							<dd className="truncate text-sm font-semibold text-slate-900">{v}</dd>
						</div>
					))}
				</dl>
			</section>

			<section>
				<h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Casos</h3>
				{c.casos.length ? (
					<ul className="grid gap-2">
						{c.casos.map((k) => {
							const inner = (
								<>
									<span className="flex size-9 items-center justify-center rounded-xl bg-[#E6F5F7] text-[#07808E]"><FolderOpen className="size-[18px]" /></span>
									<span className="min-w-0 flex-1">
										<span className="block truncate text-sm font-semibold text-slate-900">{k.titulo}</span>
										<span className="text-xs text-slate-500">Expte. #{k.id}</span>
									</span>
									<Chip tone="blue">{k.estado}</Chip>
								</>
							);
							return (
								<li key={k.id}>
									{CASOS_DEMO.has(k.id) ? (
										<Link href={`/diseno/casos/${k.id}`} className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3 transition hover:-translate-y-0.5 hover:border-[#09A4B5] hover:shadow-md">{inner}</Link>
									) : (
										<div className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3">{inner}</div>
									)}
								</li>
							);
						})}
					</ul>
				) : (
					<EmptyState text="Todavía no tiene casos. ¿Lo pasamos a consulta?" icon={FolderOpen} />
				)}
			</section>

			<section>
				<h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Historial de contactos</h3>
				<ol className="relative ml-4 border-l-2 border-slate-100">
					{c.contactos.map((h, i) => {
						const k = CANAL[h.canal];
						return (
							<motion.li
								key={i}
								initial={{ opacity: 0, x: 12 }}
								animate={{ opacity: 1, x: 0 }}
								transition={{ delay: 0.15 + i * 0.08 }}
								className="relative mb-4 pl-6 last:mb-0"
							>
								<span className={cn("absolute -left-[17px] top-0 flex size-8 items-center justify-center rounded-full ring-4 ring-white", k.tone === "emerald" ? "bg-emerald-100 text-emerald-700" : k.tone === "blue" ? "bg-blue-100 text-blue-700" : k.tone === "violet" ? "bg-violet-100 text-violet-700" : "bg-amber-100 text-amber-700")}>
									<k.icon className="size-4" />
								</span>
								<p className="text-sm font-semibold text-slate-900">{k.label} <span className="font-normal text-slate-500">· {fecha(h.fecha)}</span></p>
								<p className="text-sm text-slate-600">{h.texto}</p>
							</motion.li>
						);
					})}
				</ol>
			</section>

			<section>
				<h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Documentos</h3>
				{c.documentos.length ? (
					<ul className="grid gap-2">
						{c.documentos.map((d) => (
							<li key={d.nombre} className="flex items-center gap-3 rounded-2xl bg-slate-50 px-3 py-2.5">
								<span className="flex size-9 items-center justify-center rounded-xl bg-rose-100 text-rose-700"><FileText className="size-[18px]" /></span>
								<span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-800">{d.nombre}</span>
								<span className="text-xs text-slate-500">{d.tipo} · {d.peso}</span>
							</li>
						))}
					</ul>
				) : (
					<EmptyState text="Sin documentos cargados." icon={FileText} />
				)}
			</section>
		</div>
	);
}

export default function ClientesPage() {
	const [q, setQ] = useState("");
	const [filtro, setFiltro] = useState<Filtro>("todos");
	const [vista, setVista] = useState<Vista>("tarjetas");
	const [abierto, setAbierto] = useState<Cliente | null>(null);
	const [ciudades, setCiudades] = useState<string[]>([]);
	const [origenes, setOrigenes] = useState<string[]>([]);
	const [contacto, setContacto] = useState<RangoContacto[]>([]);
	const [conCaso, setConCaso] = useState<("si" | "no")[]>([]);

	const conteo = useMemo(() => {
		const c = { todos: CLIENTES.length, activo: 0, potencial: 0, cerrado: 0 };
		for (const x of CLIENTES) c[x.estado]++;
		return c;
	}, []);

	const lista = useMemo(() => {
		const t = q.trim().toLowerCase();
		return CLIENTES.filter(
			(c) =>
				(filtro === "todos" || c.estado === filtro) &&
				(!t || `${c.nombre} ${c.dni} ${c.ciudad} ${c.telefono} ${c.email}`.toLowerCase().includes(t)) &&
				(ciudades.length === 0 || ciudades.includes(c.ciudad)) &&
				(origenes.length === 0 || origenes.includes(c.origen)) &&
				(contacto.length === 0 || RANGOS_CONTACTO.some((r) => contacto.includes(r.value) && r.test(c.ultimoContacto))) &&
				(conCaso.length === 0 || conCaso.includes(c.casos.length > 0 ? "si" : "no")),
		);
	}, [q, filtro, ciudades, origenes, contacto, conCaso]);

	const chips = [
		...(q.trim() ? [{ id: "q", label: `“${q.trim()}”`, quitar: () => setQ("") }] : []),
		...(filtro !== "todos" ? [{ id: "estado", label: ESTADO[filtro].label, quitar: () => setFiltro("todos") }] : []),
		...ciudades.map((v) => ({ id: `ci-${v}`, label: v, quitar: () => setCiudades(ciudades.filter((x) => x !== v)) })),
		...origenes.map((v) => ({ id: `or-${v}`, label: `Origen: ${v}`, quitar: () => setOrigenes(origenes.filter((x) => x !== v)) })),
		...contacto.map((v) => ({ id: `co-${v}`, label: `Contacto: ${RANGOS_CONTACTO.find((r) => r.value === v)?.label.toLowerCase()}`, quitar: () => setContacto(contacto.filter((x) => x !== v)) })),
		...conCaso.map((v) => ({ id: `cc-${v}`, label: v === "si" ? "Con casos" : "Sin casos", quitar: () => setConCaso([]) })),
	];
	const limpiar = () => {
		setQ("");
		setFiltro("todos");
		setCiudades([]);
		setOrigenes([]);
		setContacto([]);
		setConCaso([]);
	};

	const nuevosMes = CLIENTES.filter((c) => new Date(c.alta).getMonth() === new Date().getMonth() && Date.now() - new Date(c.alta).getTime() < 31 * 86_400_000).length;
	const sinContacto = CLIENTES.filter((c) => c.ultimoContacto >= 30).length;

	return (
		<div className="flex flex-col gap-6">
			<PageHeader
				icon={Users}
				tone="emerald"
				title="Clientes"
				description="Todas las personas que confían en el estudio, con sus casos y cada contacto."
				actions={
					<button type="button" className={btn.primary}>
						<UserPlus className="size-4" /> Nuevo cliente
					</button>
				}
			/>

			<div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
				<StatCard index={0} label="Clientes en total" value={CLIENTES.length} icon={Users} tone="emerald" />
				<StatCard index={1} label="Nuevos este mes" value={nuevosMes} icon={Sparkles} tone="teal" />
				<StatCard index={2} label="Con caso activo" value={conteo.activo} icon={FolderOpen} tone="blue" />
				<StatCard index={3} label="Sin contacto hace 30 días" value={sinContacto} icon={UserX} tone="rose" hint="Conviene escribirles" />
			</div>

			<Card index={4} className="flex flex-col gap-4">
				<div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
					<SearchInput value={q} onChange={setQ} placeholder="Buscá por nombre, DNI, ciudad o teléfono" className="w-full lg:max-w-sm" />
					<div className="flex flex-wrap items-center gap-2">
						<Tabs<Filtro>
							value={filtro}
							onChange={setFiltro}
							options={[
								{ value: "todos", label: "Todos", count: conteo.todos },
								{ value: "activo", label: "Con caso activo", count: conteo.activo },
								{ value: "potencial", label: "Potenciales", count: conteo.potencial },
								{ value: "cerrado", label: "Cerrados", count: conteo.cerrado },
							]}
						/>
						<div role="group" aria-label="Forma de ver" className="inline-flex rounded-2xl bg-slate-100/80 p-1">
							{([["tarjetas", LayoutGrid, "Tarjetas"], ["lista", List, "Lista"]] as const).map(([v, Icon, label]) => (
								<button
									key={v}
									type="button"
									aria-pressed={vista === v}
									onClick={() => setVista(v)}
									className={cn("relative flex h-9 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold", vista === v ? "text-[#065F69]" : "text-slate-600 hover:text-slate-900")}
								>
									{vista === v && <motion.span layoutId="vista-clientes" className="absolute inset-0 rounded-xl bg-white shadow-sm" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
									<span className="relative flex items-center gap-1.5"><Icon className="size-4" /> {label}</span>
								</button>
							))}
						</div>
						<BotonFiltros
							onLimpiar={() => {
								setCiudades([]);
								setOrigenes([]);
								setContacto([]);
								setConCaso([]);
							}}
							grupos={[
								{ id: "ciudad", label: "Ciudad", opciones: OPCIONES_CIUDAD, valor: ciudades, onChange: setCiudades },
								{ id: "origen", label: "Origen", opciones: OPCIONES_ORIGEN, valor: origenes, onChange: setOrigenes },
								{
									id: "contacto",
									label: "Último contacto",
									opciones: RANGOS_CONTACTO.map((r) => ({ value: r.value, label: r.label, hint: CLIENTES.filter((c) => r.test(c.ultimoContacto)).length })),
									valor: contacto,
									onChange: (v) => setContacto(v as RangoContacto[]),
								},
								{
									id: "casos",
									label: "Casos",
									multiple: false,
									todos: "Con y sin casos",
									opciones: [
										{ value: "si", label: "Con casos" },
										{ value: "no", label: "Sin casos" },
									],
									valor: conCaso,
									onChange: (v) => setConCaso(v as ("si" | "no")[]),
								},
							]}
						/>
					</div>
				</div>
				<div className="flex flex-wrap items-center justify-between gap-2">
					<FiltrosActivos chips={chips} onLimpiar={limpiar} />
					<p className="ml-auto text-sm text-slate-600" aria-live="polite">
						{lista.length === 1 ? "1 cliente" : `${lista.length} clientes`}
					</p>
				</div>
			</Card>

			<LayoutGroup>
				{lista.length === 0 ? (
					<EmptyState text="No encontramos clientes con esa búsqueda. Probá con otro nombre o DNI." icon={Users} />
				) : vista === "tarjetas" ? (
					<motion.div layout className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
						<AnimatePresence mode="popLayout">
							{lista.map((c) => (
								<TarjetaCliente key={c.id} c={c} onOpen={() => setAbierto(c)} />
							))}
						</AnimatePresence>
					</motion.div>
				) : (
					<TablaDatos id="clientes" columnas={COLUMNAS_CLIENTES} filas={lista} clave={(c) => c.id} onFila={setAbierto} porPagina={25} />
				)}
			</LayoutGroup>

			<Drawer open={!!abierto} onClose={() => setAbierto(null)} title={abierto ? `Ficha de ${abierto.nombre}` : "Ficha del cliente"}>
				{abierto && <DetalleCliente c={abierto} onClose={() => setAbierto(null)} />}
			</Drawer>
		</div>
	);
}
