"use client";

/** Contenido de una carpeta en lista (TablaDatos) o grilla, y resultados de búsqueda. */
import { AnimatePresence, motion } from "framer-motion";
import { Download, Folder, Info, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Casilla } from "@/components/nuevo/controles";
import { type ColumnaTabla, TablaDatos } from "@/components/nuevo/TablaDatos";
import { Chip, TONES } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { fechaHora, formatBytes, metaCarpeta, type Nodo, resumen, TIPOS, tipoDe } from "./datos";
import { iconoArchivo } from "./dialogos";

export interface Acciones {
	abrir: (n: Nodo) => void;
	detalle: (n: Nodo) => void;
	eliminar: (n: Nodo) => void;
}

const iconBtn = "inline-flex size-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900";

function Botones({ n, a }: { n: Nodo; a: Acciones }) {
	return (
		<div className="flex items-center justify-end gap-0.5">
			<button type="button" title="Ver detalle" aria-label={`Ver detalle de ${n.name}`} className={iconBtn} onClick={() => a.detalle(n)}>
				<Info className="size-4" />
			</button>
			{!n.carpeta && (
				<button type="button" title="Descargar" aria-label={`Descargar ${n.name}`} className={iconBtn} onClick={() => toast.success(`Descargando ${n.name}`, { description: "En la demo no se baja nada." })}>
					<Download className="size-4" />
				</button>
			)}
			<button type="button" title={n.carpeta ? "Eliminar carpeta" : "Eliminar"} aria-label={`Eliminar ${n.name}`} className={cn(iconBtn, "hover:bg-rose-50 hover:text-rose-700")} onClick={() => a.eliminar(n)}>
				<Trash2 className="size-4" />
			</button>
		</div>
	);
}

function Nombre({ n, nodos, ruta, root }: { n: Nodo; nodos: Nodo[]; ruta?: boolean; root: string }) {
	if (n.carpeta) {
		const m = metaCarpeta(n.key, n.name);
		const r = resumen(nodos, n.key);
		return (
			<span className="flex min-w-0 items-center gap-3">
				<span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", TONES[m.tone].soft)}>
					<Folder className="size-5" />
				</span>
				<span className="min-w-0">
					<span className="block truncate font-semibold text-slate-900">{m.label}</span>
					<span className="block truncate text-xs text-slate-500">{ruta ? n.key.slice(root.length) : (m.description ?? `${r.archivos} archivo${r.archivos === 1 ? "" : "s"}`)}</span>
				</span>
			</span>
		);
	}
	const Icon = iconoArchivo(n.name);
	const t = TIPOS[tipoDe(n.name)];
	return (
		<span className="flex min-w-0 items-center gap-3">
			<span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", TONES[t.tone].soft)}>
				<Icon className="size-5" />
			</span>
			<span className="min-w-0">
				<span className="block truncate font-medium text-slate-900">{n.name}</span>
				{ruta && <span className="block truncate text-xs text-slate-500">{n.key.slice(root.length, n.key.length - n.name.length) || "/"}</span>}
			</span>
		</span>
	);
}

export function Lista({
	filas,
	nodos,
	acciones,
	herramientas,
	seleccion,
	onSeleccion,
	onBorrarSeleccion,
	busqueda,
	root,
	vacio,
}: {
	filas: Nodo[];
	nodos: Nodo[];
	acciones: Acciones;
	herramientas: React.ReactNode;
	seleccion: string[];
	onSeleccion: (v: string[]) => void;
	onBorrarSeleccion: () => void;
	busqueda: boolean;
	root: string;
	vacio: string;
}) {
	const columnas: ColumnaTabla<Nodo>[] = [
		{ id: "nombre", label: "Nombre", fija: true, className: "min-w-[260px]", orden: (n) => `${n.carpeta ? 0 : 1}${metaCarpeta(n.key, n.name).label}`, render: (n) => <Nombre n={n} nodos={nodos} ruta={busqueda} root={root} /> },
		{ id: "tipo", label: "Tipo", orden: (n) => (n.carpeta ? "0" : tipoDe(n.name)), render: (n) => (n.carpeta ? <Chip tone="teal">Carpeta</Chip> : <Chip tone={TIPOS[tipoDe(n.name)].tone}>{TIPOS[tipoDe(n.name)].label}</Chip>) },
		{
			id: "modificado",
			label: "Modificado",
			className: "whitespace-nowrap",
			orden: (n) => (n.carpeta ? resumen(nodos, n.key).ultimo : n.modificado),
			render: (n) => <span className="text-slate-600">{n.carpeta ? "—" : fechaHora(n.modificado)}</span>,
		},
		{
			id: "tamano",
			label: "Tamaño",
			align: "right",
			className: "whitespace-nowrap",
			orden: (n) => (n.carpeta ? resumen(nodos, n.key).size : n.size),
			render: (n) => <span className="tabular-nums text-slate-600">{n.carpeta ? "—" : formatBytes(n.size)}</span>,
		},
		{ id: "ruta", label: "Ruta completa", oculta: true, render: (n) => <span className="font-mono text-xs text-slate-500">{n.key}</span> },
		{ id: "acciones", label: "", fija: true, className: "w-[1%]", render: (n) => <Botones n={n} a={acciones} /> },
	];
	return (
		<TablaDatos
			id="diseno-archivos"
			columnas={columnas}
			filas={filas}
			clave={(n) => n.key}
			onFila={(n) => (n.carpeta ? acciones.abrir(n) : acciones.detalle(n))}
			herramientas={herramientas}
			vacio={vacio}
			porPagina={25}
			seleccion={{ valor: seleccion, onChange: (v) => onSeleccion(v.map(String)) }}
			accionesSeleccion={
				<>
					<button type="button" onClick={() => onSeleccion(filas.map((f) => f.key))} className="h-8 rounded-lg bg-white/10 px-3 text-xs font-semibold hover:bg-white/20">
						Seleccionar todo
					</button>
					<button type="button" onClick={onBorrarSeleccion} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-rose-500 px-3 text-xs font-semibold hover:bg-rose-600">
						<Trash2 className="size-3.5" />
						Borrar
					</button>
				</>
			}
		/>
	);
}

export function Grilla({ filas, nodos, acciones, seleccion, onSeleccion }: { filas: Nodo[]; nodos: Nodo[]; acciones: Acciones; seleccion: string[]; onSeleccion: (v: string[]) => void }) {
	const carpetas = filas.filter((n) => n.carpeta);
	const archivos = filas.filter((n) => !n.carpeta);
	const toggle = (k: string) => onSeleccion(seleccion.includes(k) ? seleccion.filter((x) => x !== k) : [...seleccion, k]);
	const tarjeta = (n: Nodo, i: number) => {
		const sel = seleccion.includes(n.key);
		const m = n.carpeta ? metaCarpeta(n.key, n.name) : null;
		const t = TIPOS[tipoDe(n.name)];
		const Icon = n.carpeta ? Folder : iconoArchivo(n.name);
		const r = n.carpeta ? resumen(nodos, n.key) : null;
		return (
			<motion.div
				key={n.key}
				layout
				initial={{ opacity: 0, scale: 0.94, y: 8 }}
				animate={{ opacity: 1, scale: 1, y: 0, transition: { delay: Math.min(i, 12) * 0.025 } }}
				exit={{ opacity: 0, scale: 0.94 }}
				whileHover={{ y: -4 }}
				className={cn(
					"group relative flex flex-col gap-3 rounded-3xl border bg-white p-4 shadow-[0_1px_2px_rgba(16,41,58,0.04),0_8px_24px_-12px_rgba(16,41,58,0.12)] transition-shadow hover:shadow-xl",
					sel ? "border-[#09A4B5] ring-4 ring-[#09A4B5]/15" : "border-slate-200/80",
				)}
			>
				<button type="button" aria-label={n.carpeta ? `Abrir ${m?.label}` : `Ver ${n.name}`} onClick={() => (n.carpeta ? acciones.abrir(n) : acciones.detalle(n))} className="absolute inset-0 rounded-3xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#09A4B5]/30" />
				<div className="relative flex items-start justify-between">
					<span className={cn("pointer-events-none flex size-12 items-center justify-center rounded-2xl", TONES[m ? m.tone : t.tone].soft)}>
						<Icon className="size-6" />
					</span>
					<div className={cn("-mr-2 -mt-2 transition", sel ? "opacity-100" : "opacity-60 group-hover:opacity-100")}>
						<Casilla checked={sel} onChange={() => toggle(n.key)} label={`Seleccionar ${m?.label ?? n.name}`} />
					</div>
				</div>
				<div className="pointer-events-none relative min-w-0">
					<p className="truncate text-sm font-bold text-slate-900" title={m?.label ?? n.name}>
						{m?.label ?? n.name}
					</p>
					<p className="truncate text-xs text-slate-500">{m ? (m.description ?? `${r?.archivos} archivos`) : `${formatBytes(n.size)} · ${new Date(n.modificado ?? "").toLocaleDateString("es-AR")}`}</p>
				</div>
				<div className="relative mt-auto flex items-center justify-between border-t border-slate-100 pt-2">
					<span className="pointer-events-none text-xs font-medium text-slate-500">{m ? `${r?.archivos} archivos · ${formatBytes(r?.size ?? 0)}` : t.label}</span>
					<Botones n={n} a={acciones} />
				</div>
			</motion.div>
		);
	};
	return (
		<div className="flex flex-col gap-6">
			{carpetas.length > 0 && (
				<section>
					<h2 className="mb-3 px-1 text-xs font-semibold uppercase tracking-wider text-slate-500">Carpetas · {carpetas.length}</h2>
					<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
						<AnimatePresence mode="popLayout">{carpetas.map(tarjeta)}</AnimatePresence>
					</div>
				</section>
			)}
			{archivos.length > 0 && (
				<section>
					<h2 className="mb-3 px-1 text-xs font-semibold uppercase tracking-wider text-slate-500">Archivos · {archivos.length}</h2>
					<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
						<AnimatePresence mode="popLayout">{archivos.map(tarjeta)}</AnimatePresence>
					</div>
				</section>
			)}
		</div>
	);
}
