"use client";

// Formulario "Editar caso" (mismos campos que CaseEditForm) y modales del encabezado (demo).
import { motion } from "framer-motion";
import { Loader2, Pencil, Save } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { toast } from "sonner";
import { Avatar, btn } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { ABOGADOS } from "../datos";
import { EQUIPO_INTERNO, ETAPAS_CASO, SERVICIOS } from "./detalle";
import { Field, inputCls, Modal, tarjeta, textareaCls } from "./piezas";

export interface DatosCaso {
	titulo: string;
	numero: number;
	creado: string;
	lesion: string;
	incapacidad: string;
	reclamado: number;
	lugar: string;
	ingreso: string;
	categoria: string;
	alta: string;
	relato: string;
	servicioId: number;
	stageId: number;
	responsable: string | null;
	interno: string;
}

export function EditarCaso({ inicial, onSave, onCancel }: { inicial: DatosCaso; onSave: (d: DatosCaso) => void; onCancel: () => void }) {
	const [f, setF] = useState(inicial);
	const [guardando, setGuardando] = useState(false);
	const campo = <K extends keyof DatosCaso>(k: K, v: DatosCaso[K]) => setF((x) => ({ ...x, [k]: v }));
	const guardar = (e: React.FormEvent) => {
		e.preventDefault();
		if (!f.titulo.trim()) return void toast.error("El título del caso es obligatorio");
		setGuardando(true);
		setTimeout(() => {
			setGuardando(false);
			onSave(f);
			toast.success("Caso actualizado exitosamente");
		}, 600);
	};
	const sec = "text-xs font-semibold uppercase tracking-wide text-slate-500";

	return (
		<motion.form initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} onSubmit={guardar} className={cn(tarjeta, "flex flex-col gap-5 ring-2 ring-[#09A4B5]/30")}>
			<h2 className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-slate-900">
				<span className="flex size-9 items-center justify-center rounded-xl bg-[#E6F5F7] text-[#07808E]">
					<Pencil className="size-[18px]" />
				</span>
				Editar caso
			</h2>
			<Field label="Título del caso">{(id) => <input id={id} className={inputCls} value={f.titulo} onChange={(e) => campo("titulo", e.target.value)} />}</Field>
			<div className="grid gap-4 sm:grid-cols-2">
				<Field label="Fecha de creación">{(id) => <input id={id} type="date" className={inputCls} value={f.creado.slice(0, 10)} onChange={(e) => campo("creado", e.target.value)} />}</Field>
				<Field label="Número de caso">{(id) => <input id={id} type="number" className={inputCls} placeholder="841" value={f.numero} onChange={(e) => campo("numero", Number(e.target.value))} />}</Field>
			</div>
			<div className="grid gap-4 sm:grid-cols-3">
				<Field label="Lesión">{(id) => <input id={id} className={inputCls} placeholder="Ej: Fractura de muñeca, lumbalgia, etc." value={f.lesion} onChange={(e) => campo("lesion", e.target.value)} />}</Field>
				<Field label="% Incapacidad">{(id) => <input id={id} inputMode="decimal" className={inputCls} placeholder="Ej: 22.5" value={f.incapacidad} onChange={(e) => campo("incapacidad", e.target.value)} />}</Field>
				<Field label="Monto reclamado ($)">{(id) => <input id={id} type="number" className={inputCls} placeholder="Ej: 11804857" value={f.reclamado} onChange={(e) => campo("reclamado", Number(e.target.value))} />}</Field>
			</div>
			<div className="flex flex-col gap-4 rounded-2xl bg-slate-50 p-4">
				<p className={sec}>Datos para la demanda</p>
				<div className="grid gap-4 sm:grid-cols-2">
					<Field label="Lugar del accidente">{(id) => <input id={id} className={inputCls} placeholder="Ej: Dante Alighieri y Rivadavia, Rafaela" value={f.lugar} onChange={(e) => campo("lugar", e.target.value)} />}</Field>
					<Field label="Fecha de ingreso al trabajo">{(id) => <input id={id} type="date" className={inputCls} value={f.ingreso} onChange={(e) => campo("ingreso", e.target.value)} />}</Field>
					<Field label="Categoría laboral">{(id) => <input id={id} className={inputCls} placeholder="Ej: Empleada doméstica" value={f.categoria} onChange={(e) => campo("categoria", e.target.value)} />}</Field>
					<Field label="Fecha del alta médica">{(id) => <input id={id} type="date" className={inputCls} value={f.alta} onChange={(e) => campo("alta", e.target.value)} />}</Field>
				</div>
				<Field label="Circunstancias del accidente (relato)">{(id) => <textarea id={id} rows={3} className={textareaCls} placeholder="Cómo, dónde y cuándo ocurrió el accidente" value={f.relato} onChange={(e) => campo("relato", e.target.value)} />}</Field>
			</div>
			<div className="grid gap-4 sm:grid-cols-2">
				<Field label="Servicio">
					{(id) => (
						<select id={id} className={inputCls} value={f.servicioId} onChange={(e) => campo("servicioId", Number(e.target.value))}>
							{SERVICIOS.map((s, i) => (
								<option key={s} value={i + 1}>
									{s}
								</option>
							))}
						</select>
					)}
				</Field>
				<Field label="Etapa del caso">
					{(id) => (
						<select id={id} className={inputCls} value={f.stageId} onChange={(e) => campo("stageId", Number(e.target.value))}>
							{ETAPAS_CASO.map((s, i) => (
								<option key={s} value={i + 1}>
									{s}
								</option>
							))}
						</select>
					)}
				</Field>
				<Field label="Abogado responsable">
					{(id) => (
						<select id={id} className={inputCls} value={f.responsable ?? ""} onChange={(e) => campo("responsable", e.target.value || null)}>
							<option value="">Seleccionar abogado responsable</option>
							{ABOGADOS.map((a) => (
								<option key={a}>{a}</option>
							))}
						</select>
					)}
				</Field>
				<Field label="Abogado interno">
					{(id) => (
						<select id={id} className={inputCls} value={f.interno} onChange={(e) => campo("interno", e.target.value)}>
							<option value="">Seleccionar abogado interno</option>
							{EQUIPO_INTERNO.map((a) => (
								<option key={a}>{a}</option>
							))}
						</select>
					)}
				</Field>
			</div>
			<div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
				<button type="button" className={btn.secondary} onClick={onCancel}>
					Cancelar
				</button>
				<button type="submit" className={btn.primary} disabled={guardando}>
					{guardando ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
					{guardando ? "Guardando..." : "Guardar cambios"}
				</button>
			</div>
		</motion.form>
	);
}

/** Selector de abogado con avatar (Responsable / Interno). */
export function SelectorAbogado({ etiqueta, valor, opciones, onChange }: { etiqueta: string; valor: string | null; opciones: string[]; onChange: (v: string) => void }) {
	return (
		<label className="flex items-center gap-2">
			<span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{etiqueta}</span>
			{valor ? <Avatar name={valor} size="sm" /> : <span className="flex size-7 items-center justify-center rounded-2xl border border-dashed border-slate-300 text-xs text-slate-500">?</span>}
			<select value={valor ?? ""} onChange={(e) => onChange(e.target.value)} className="h-10 rounded-xl border border-transparent bg-transparent pr-1 text-sm font-semibold text-slate-800 outline-none transition hover:border-slate-200 hover:bg-slate-50 focus:border-[#09A4B5]">
				{!valor && <option value="">Sin asignar</option>}
				{opciones.map((o) => (
					<option key={o}>{o}</option>
				))}
			</select>
		</label>
	);
}

/** Modal "Pedir documentación al cliente" (subetapa Documentación pendiente). */
export function PedirDocModal({ open, onClose, cliente }: { open: boolean; onClose: () => void; cliente: string }) {
	const [falta, setFalta] = useState("");
	return (
		<Modal
			open={open}
			onClose={onClose}
			title="Pedir documentación al cliente"
			description={`Le llega a ${cliente} por WhatsApp.`}
			footer={
				<>
					<button type="button" className={btn.secondary} onClick={onClose}>
						Cancelar
					</button>
					<button
						type="button"
						className={btn.primary}
						onClick={() => {
							if (falta.trim().length < 3) return void toast.error("Escribí qué documentación falta");
							toast.success("Le pedimos la documentación por WhatsApp");
							setFalta("");
							onClose();
						}}
					>
						Pedir por WhatsApp
					</button>
				</>
			}
		>
			<Field label="¿Qué documentación falta?">{(id) => <textarea id={id} rows={4} className={textareaCls} placeholder="Ej: recibos de sueldo de los últimos 6 meses y el alta médica" value={falta} onChange={(e) => setFalta(e.target.value)} />}</Field>
		</Modal>
	);
}
