"use client";

/** Diálogos del gestor: subir archivos (con zona para arrastrar) y nueva carpeta. */
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, FileIcon, FileImage, FileText, FolderPlus, Loader2, Upload, UploadCloud, X, XCircle } from "lucide-react";
import { useRef, useState } from "react";
import { inputCls } from "@/components/nuevo/controles";
import { btn, Progress } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { formatBytes, tipoDe } from "./datos";
import { Modal } from "./modal";

type Estado = "pendiente" | "subiendo" | "listo" | "error";
interface ItemSubida {
	id: number;
	file: File;
	estado: Estado;
	progreso: number;
}

export function iconoArchivo(name: string) {
	const t = tipoDe(name);
	if (t === "imagen") return FileImage;
	if (t === "pdf" || t === "documento" || t === "planilla") return FileText;
	return FileIcon;
}

const ESTADO_LABEL: Record<Estado, string> = { pendiente: "Pendiente", subiendo: "Subiendo…", listo: "Subido", error: "Error" };

export function DialogoSubir({
	open,
	onClose,
	prefix,
	onSubidos,
}: {
	open: boolean;
	onClose: () => void;
	prefix: string;
	onSubidos: (files: { name: string; size: number }[]) => void;
}) {
	const [items, setItems] = useState<ItemSubida[]>([]);
	const [arrastrando, setArrastrando] = useState(false);
	const [subiendo, setSubiendo] = useState(false);
	const input = useRef<HTMLInputElement>(null);

	const agregar = (lista: FileList) => {
		const nuevos = Array.from(lista).map((file, i) => ({ id: Date.now() + i, file, estado: "pendiente" as Estado, progreso: 0 }));
		setItems((x) => [...x, ...nuevos]);
	};
	const cerrar = () => {
		if (subiendo) return;
		setItems([]);
		onClose();
	};
	const subir = async () => {
		setSubiendo(true);
		for (const it of items.filter((i) => i.estado === "pendiente")) {
			for (let p = 0; p <= 100; p += 20) {
				setItems((x) => x.map((i) => (i.id === it.id ? { ...i, estado: p === 100 ? "listo" : "subiendo", progreso: p } : i)));
				await new Promise((r) => setTimeout(r, 90));
			}
		}
		setSubiendo(false);
		onSubidos(items.map((i) => ({ name: i.file.name, size: i.file.size })));
		setItems([]);
		onClose();
	};
	const pendientes = items.filter((i) => i.estado === "pendiente").length;

	return (
		<Modal
			open={open}
			onClose={cerrar}
			title="Subir archivos"
			icon={Upload}
			description={prefix ? `Se van a subir dentro de ${prefix}` : "Se van a subir a la raíz del bucket"}
			footer={
				<>
					<button type="button" className={btn.secondary} onClick={cerrar} disabled={subiendo}>
						Cancelar
					</button>
					<button type="button" className={cn(btn.primary, "disabled:opacity-50")} onClick={subir} disabled={subiendo || pendientes === 0}>
						{subiendo ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
						{subiendo ? "Subiendo…" : pendientes ? `Subir ${pendientes} archivo${pendientes > 1 ? "s" : ""}` : "Subir"}
					</button>
				</>
			}
		>
			<div className="flex min-w-0 flex-col gap-4">
				<motion.button
					type="button"
					onDragOver={(e) => {
						e.preventDefault();
						setArrastrando(true);
					}}
					onDragLeave={() => setArrastrando(false)}
					onDrop={(e) => {
						e.preventDefault();
						setArrastrando(false);
						if (e.dataTransfer.files.length) agregar(e.dataTransfer.files);
					}}
					onClick={() => input.current?.click()}
					animate={{ scale: arrastrando ? 1.02 : 1 }}
					className={cn(
						"flex w-full flex-col items-center gap-3 rounded-2xl border-2 border-dashed py-9 transition-colors",
						arrastrando ? "border-[#09A4B5] bg-[#E6F5F7]" : "border-[#09A4B5]/40 bg-[#F0FAFB] hover:bg-[#E6F5F7]",
					)}
				>
					<motion.span animate={{ y: arrastrando ? -4 : 0 }} className="flex size-14 items-center justify-center rounded-full bg-white text-[#07808E] shadow-sm">
						<UploadCloud className="size-7" />
					</motion.span>
					<span className="text-sm font-semibold text-[#065F69]">Arrastrá archivos o hacé clic para buscar</span>
					<span className="text-xs text-slate-500">Soporta múltiples archivos</span>
				</motion.button>
				<input
					ref={input}
					type="file"
					multiple
					className="hidden"
					onChange={(e) => {
						if (e.target.files) agregar(e.target.files);
						e.target.value = "";
					}}
				/>
				{items.length === 0 ? (
					<p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center text-xs text-slate-500">Todavía no agregaste archivos para subir</p>
				) : (
					<ul className="flex max-h-72 flex-col gap-2 overflow-y-auto pr-1">
						<AnimatePresence initial={false}>
							{items.map((it) => {
								const Icon = iconoArchivo(it.file.name);
								return (
									<motion.li key={it.id} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 20 }} className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200 p-3">
										<Icon className="size-5 shrink-0 text-slate-400" />
										<div className="min-w-0 flex-1">
											<p className="truncate text-sm font-semibold text-slate-900">{it.file.name}</p>
											<p className="text-xs text-slate-500">
												{formatBytes(it.file.size)} · {ESTADO_LABEL[it.estado]}
											</p>
											{it.estado === "subiendo" && <Progress value={it.progreso} className="mt-1.5 h-1.5" />}
										</div>
										{it.estado === "listo" ? (
											<CheckCircle2 className="size-5 text-emerald-600" />
										) : it.estado === "error" ? (
											<XCircle className="size-5 text-rose-600" />
										) : (
											<button type="button" aria-label="Quitar" title="Quitar" disabled={subiendo} onClick={() => setItems((x) => x.filter((i) => i.id !== it.id))} className={cn(btn.icon, "size-9")}>
												<X className="size-4" />
											</button>
										)}
									</motion.li>
								);
							})}
						</AnimatePresence>
					</ul>
				)}
			</div>
		</Modal>
	);
}

export function DialogoCarpeta({ open, onClose, onCrear }: { open: boolean; onClose: () => void; onCrear: (nombre: string) => boolean }) {
	const [nombre, setNombre] = useState("");
	const [error, setError] = useState("");
	const crear = () => {
		if (!nombre.trim()) {
			setError("Ingresá un nombre");
			return;
		}
		if (onCrear(nombre.trim())) {
			setNombre("");
			setError("");
			onClose();
		} else setError("Ya existe una carpeta con ese nombre");
	};
	return (
		<Modal
			open={open}
			onClose={onClose}
			title="Nueva carpeta"
			icon={FolderPlus}
			description="Se crea dentro de la carpeta en la que estás."
			footer={
				<>
					<button type="button" className={btn.secondary} onClick={onClose}>
						Cancelar
					</button>
					<button type="button" className={btn.primary} onClick={crear}>
						<FolderPlus className="size-4" />
						Crear carpeta
					</button>
				</>
			}
		>
			<label className="flex flex-col gap-1.5 text-sm font-semibold text-slate-700">
				Nombre de la carpeta
				<input
					autoFocus
					value={nombre}
					onChange={(e) => {
						setNombre(e.target.value);
						setError("");
					}}
					onKeyDown={(e) => e.key === "Enter" && crear()}
					placeholder="Ej: documentos-2026"
					className={inputCls}
				/>
			</label>
			{error && <p className="mt-2 text-sm font-medium text-rose-700">{error}</p>}
		</Modal>
	);
}
