"use client";

/** Panel lateral de detalle: carpeta (abrir, eliminar, información) o archivo (vista previa, descargar, copiar link, eliminar). */
import { motion } from "framer-motion";
import { Download, ExternalLink, Folder, FolderOpen, Link2, Trash2, X } from "lucide-react";
import type React from "react";
import { toast } from "sonner";
import { btn, Chip, TONES } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { fechaHora, formatBytes, metaCarpeta, type Nodo, previewDe, resumen, TIPOS, tipoDe } from "./datos";
import { iconoArchivo } from "./dialogos";

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
	return (
		<section>
			<h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">{titulo}</h3>
			{children}
		</section>
	);
}

function Dato({ k, v, mono }: { k: string; v: React.ReactNode; mono?: boolean }) {
	return (
		<div className="rounded-2xl bg-slate-50 px-3 py-2.5">
			<dt className="text-xs text-slate-500">{k}</dt>
			<dd className={cn("break-all text-sm font-semibold text-slate-900", mono && "font-mono text-xs font-medium")}>{v}</dd>
		</div>
	);
}

const accion = "flex w-full items-center gap-3 rounded-2xl border border-slate-200 px-3 py-3 text-left text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5 hover:border-[#09A4B5] hover:shadow-md";

function Vista({ n }: { n: Nodo }) {
	const tipo = previewDe(n.name);
	if (tipo === "image")
		return (
			<div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-violet-100 via-sky-100 to-emerald-100">
				<motion.div initial={{ scale: 1.15 }} animate={{ scale: 1 }} transition={{ duration: 0.8 }} className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.8),transparent_45%)]" />
				<span className="relative rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-slate-600">Vista previa de la imagen</span>
			</div>
		);
	if (tipo === "pdf" || tipo === "office")
		return (
			<div className="rounded-2xl bg-slate-100 p-4">
				<div className="mx-auto flex aspect-[3/4] max-w-[220px] flex-col gap-2 rounded-lg bg-white p-4 shadow-md">
					<div className="h-2.5 w-2/3 rounded bg-slate-300" />
					{Array.from({ length: 9 }).map((_, i) => (
						<div key={i} className="h-1.5 rounded bg-slate-200" style={{ width: `${70 + ((i * 37) % 30)}%` }} />
					))}
				</div>
				{tipo === "office" && <p className="mt-3 text-center text-xs text-slate-500">Visualización vía Office Online. Si no carga, descargá el archivo.</p>}
			</div>
		);
	return <p className="rounded-2xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">Este tipo de archivo no tiene vista previa. Descargalo para abrirlo.</p>;
}

export function DetalleNodo({
	nodo,
	nodos,
	onClose,
	onAbrir,
	onEliminar,
}: {
	nodo: Nodo;
	nodos: Nodo[];
	onClose: () => void;
	onAbrir: (prefix: string) => void;
	onEliminar: (n: Nodo) => void;
}) {
	if (nodo.carpeta) {
		const meta = metaCarpeta(nodo.key, nodo.name);
		const r = resumen(nodos, nodo.key);
		return (
			<div className="flex flex-col gap-6">
				<div className="flex items-start justify-between gap-3">
					<div className="flex min-w-0 items-center gap-3">
						<span className={cn("flex size-12 shrink-0 items-center justify-center rounded-2xl", TONES[meta.tone].soft)}>
							<Folder className="size-6" />
						</span>
						<div className="min-w-0">
							<h2 className="truncate text-xl font-bold tracking-tight text-slate-900">{meta.label}</h2>
							<p className="text-sm text-slate-600">{meta.description || "Carpeta"}</p>
						</div>
					</div>
					<button type="button" onClick={onClose} aria-label="Cerrar" className={btn.icon}>
						<X className="size-5" />
					</button>
				</div>
				<Seccion titulo="Acciones">
					<button type="button" className={accion} onClick={() => onAbrir(nodo.key)}>
						<FolderOpen className="size-5 text-[#07808E]" />
						Abrir carpeta
					</button>
				</Seccion>
				<button type="button" onClick={() => onEliminar(nodo)} className={cn(btn.secondary, "border-rose-200 text-rose-700 hover:border-rose-300 hover:bg-rose-50")}>
					<Trash2 className="size-4" />
					Eliminar carpeta
				</button>
				<Seccion titulo="Información">
					<dl className="grid gap-2">
						<Dato k="Nombre" v={meta.label} />
						<Dato k="Slug" v={nodo.name} mono />
						<Dato k="Ruta" v={nodo.key} mono />
						<div className="grid grid-cols-2 gap-2">
							<Dato k="Archivos adentro" v={r.archivos} />
							<Dato k="Tamaño total" v={formatBytes(r.size)} />
						</div>
					</dl>
				</Seccion>
			</div>
		);
	}

	const Icon = iconoArchivo(nodo.name);
	const tipo = TIPOS[tipoDe(nodo.name)];
	return (
		<div className="flex flex-col gap-6">
			<div className="flex items-start justify-between gap-3">
				<div className="flex min-w-0 items-center gap-3">
					<span className={cn("flex size-12 shrink-0 items-center justify-center rounded-2xl", TONES[tipo.tone].soft)}>
						<Icon className="size-6" />
					</span>
					<div className="min-w-0">
						<h2 className="break-words text-lg font-bold tracking-tight text-slate-900">{nodo.name}</h2>
						<p className="text-sm text-slate-600">
							{formatBytes(nodo.size)}
							{nodo.modificado ? ` · ${new Date(nodo.modificado).toLocaleDateString("es-AR")}` : ""}
						</p>
					</div>
				</div>
				<button type="button" onClick={onClose} aria-label="Cerrar" className={btn.icon}>
					<X className="size-5" />
				</button>
			</div>
			<Vista n={nodo} />
			<Seccion titulo="Acciones">
				<div className="grid gap-2">
					<button type="button" className={accion} onClick={() => toast.success(`Descargando ${nodo.name}`, { description: "En la demo no se baja nada." })}>
						<Download className="size-5 text-[#07808E]" />
						Descargar
					</button>
					<button
						type="button"
						className={accion}
						onClick={() => {
							navigator.clipboard?.writeText(`https://minio.legalistas.ar/legalistas/${nodo.key}`).catch(() => undefined);
							toast.success("Link copiado");
						}}
					>
						<Link2 className="size-5 text-[#07808E]" />
						Copiar link
						<ExternalLink className="ml-auto size-4 text-slate-400" />
					</button>
				</div>
			</Seccion>
			<button type="button" onClick={() => onEliminar(nodo)} className={cn(btn.secondary, "border-rose-200 text-rose-700 hover:border-rose-300 hover:bg-rose-50")}>
				<Trash2 className="size-4" />
				Eliminar
			</button>
			<Seccion titulo="Información">
				<dl className="grid gap-2">
					<Dato k="Nombre" v={nodo.name} />
					<div className="grid grid-cols-2 gap-2">
						<Dato k="Tipo" v={<Chip tone={tipo.tone}>{tipo.label}</Chip>} />
						<Dato k="Tamaño" v={formatBytes(nodo.size)} />
					</div>
					<Dato k="Modificado" v={fechaHora(nodo.modificado)} />
					<Dato k="Ruta" v={nodo.key} mono />
				</dl>
			</Seccion>
		</div>
	);
}
