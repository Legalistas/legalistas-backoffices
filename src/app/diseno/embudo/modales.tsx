"use client";

import { motion } from "framer-motion";
import type React from "react";
import { useState } from "react";
import { btn } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { Campo, Modal, selectCls } from "./comun";
import { ABOGADOS_INTERNOS, ABOGADOS_RESPONSABLES, CANALES, COLUMNAS, type Lead, type MotivoPerdida, MOTIVOS_PERDIDA, PROVINCIAS, SERVICIOS, type TipoReunion, TIPOS_REUNION, VENDEDORAS } from "./datos";

const inputCls = selectCls.replace("cursor-pointer ", "");

// ── Motivo de pérdida (obligatorio al pasar a "Perdida") ──────────

export function ModalPerdida({ nombre, onCancel, onConfirm }: { nombre?: string; onCancel: () => void; onConfirm: (motivo: MotivoPerdida, detalle: string) => void }) {
	const [motivo, setMotivo] = useState<MotivoPerdida | null>(null);
	const [detalle, setDetalle] = useState("");
	const req = MOTIVOS_PERDIDA.find((m) => m.value === motivo && "requiereDetalle" in m);
	const ok = motivo && (!req || detalle.trim());
	return (
		<Modal open={!!nombre} onClose={onCancel} title="¿Por qué se perdió la oportunidad?">
			<p className="-mt-2 mb-4 text-sm text-slate-600">{nombre}: elegí un motivo para poder marcarla como perdida.</p>
			<fieldset className="flex flex-col gap-2">
				<legend className="sr-only">Motivo</legend>
				{MOTIVOS_PERDIDA.map((m) => (
					<label key={m.value} className={cn("flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-sm transition", motivo === m.value ? "border-rose-300 bg-rose-50 text-rose-900" : "border-slate-200 hover:bg-slate-50")}>
						<input type="radio" name="motivo" checked={motivo === m.value} onChange={() => setMotivo(m.value)} className="size-4 accent-rose-600" />
						{m.label}
					</label>
				))}
			</fieldset>
			{req && (
				<motion.label initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-3 block">
					<span className="mb-1 block text-xs font-semibold text-slate-600">Detalle (obligatorio)</span>
					<textarea value={detalle} onChange={(e) => setDetalle(e.target.value)} rows={2} className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-[#09A4B5]" />
				</motion.label>
			)}
			<div className="mt-5 flex justify-end gap-2">
				<button type="button" className={btn.secondary} onClick={onCancel}>
					Cancelar
				</button>
				<button type="button" disabled={!ok} className={cn(btn.primary, "from-rose-600 to-rose-700 shadow-rose-600/25 disabled:opacity-50")} onClick={() => motivo && onConfirm(motivo, detalle)}>
					Marcar como perdida
				</button>
			</div>
		</Modal>
	);
}

// ── Programar reunión ─────────────────────────────────────────────

export function ModalReunion({ lead, onClose, onSave }: { lead: Lead | null; onClose: () => void; onSave: (r: DatosReunion) => void }) {
	return (
		<Modal open={!!lead} onClose={onClose} title="Programar reunión">
			{lead && <FormReunion key={lead.id} lead={lead} onClose={onClose} onSave={onSave} />}
		</Modal>
	);
}

export type DatosReunion = { tipo: TipoReunion; abogadoId: number; fecha: string; nota: string; link?: string };

function FormReunion({ lead, onClose, onSave }: { lead: Lead; onClose: () => void; onSave: (r: DatosReunion) => void }) {
	const [tipo, setTipo] = useState<TipoReunion>("VIDEO_CALL");
	const [abogadoId, setAbogadoId] = useState(lead.abogRespId ?? 21);
	const [cuando, setCuando] = useState("2026-12-11T10:00");
	const [link, setLink] = useState("");
	const [nota, setNota] = useState("");
	const [avisar, setAvisar] = useState(true);
	return (
		<>
			<div className="grid gap-3">
				<Campo label="Tipo de actividad">
					<select className={selectCls} value={tipo} onChange={(e) => setTipo(e.target.value as TipoReunion)}>
						{TIPOS_REUNION.map((t) => (
							<option key={t.id} value={t.id}>
								{t.nombre}
							</option>
						))}
					</select>
				</Campo>
				<Campo label="Abogado responsable">
					<select className={selectCls} value={abogadoId} onChange={(e) => setAbogadoId(Number(e.target.value))}>
						{ABOGADOS_RESPONSABLES.map((a) => (
							<option key={a.id} value={a.id}>
								{a.nombre}
							</option>
						))}
					</select>
				</Campo>
				<Campo label="Fecha y hora">
					<input type="datetime-local" className={inputCls} value={cuando} onChange={(e) => setCuando(e.target.value)} />
				</Campo>
				{tipo === "VIDEO_CALL" && (
					<Campo label="Link de la videollamada">
						<input className={inputCls} value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://meet.google.com/..." />
					</Campo>
				)}
				<Campo label="Notas">
					<textarea className="rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-[#09A4B5]" rows={2} value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Agregar notas sobre la reunión..." />
				</Campo>
				<label className="flex min-h-10 items-center gap-2 text-sm text-slate-700">
					<input type="checkbox" checked={avisar} onChange={(e) => setAvisar(e.target.checked)} className="size-4 accent-[#07808E]" />
					Avisar al cliente por WhatsApp
				</label>
			</div>
			<div className="mt-5 flex justify-end gap-2">
				<button type="button" className={btn.secondary} onClick={onClose}>
					Cancelar
				</button>
				<button type="button" className={btn.primary} onClick={() => onSave({ tipo, abogadoId, fecha: cuando, nota: nota || TIPOS_REUNION.find((t) => t.id === tipo)?.nombre || "", link: link || undefined })}>
					Guardar reunión
				</button>
			</div>
		</>
	);
}

// ── Crear / editar lead ───────────────────────────────────────────

export type DatosLead = Pick<Lead, "nombre" | "email" | "telefono" | "servicioId" | "canalId" | "provincia" | "ciudad" | "accidente" | "art" | "seguro" | "lesion" | "vendedorId" | "abogInternoId" | "abogRespId" | "columnId" | "docCompleta">;

const VACIO: DatosLead = { nombre: "", email: "", telefono: "", servicioId: 2, canalId: 6, provincia: "Santa Fe", ciudad: "Rafaela", vendedorId: 1, columnId: 1, docCompleta: false };

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
	return (
		<fieldset className="grid gap-3 sm:grid-cols-2">
			<legend className="mb-2 text-xs font-bold uppercase tracking-wide text-[#07707C]">{titulo}</legend>
			{children}
		</fieldset>
	);
}

export function ModalLead({ open, lead, onClose, onSave }: { open: boolean; lead: Lead | null; onClose: () => void; onSave: (d: DatosLead) => void }) {
	return (
		<Modal open={open} onClose={onClose} title={lead ? "Editar Lead" : "Crear Lead"}>
			{open && <FormLead key={lead?.id ?? "nuevo"} lead={lead} onClose={onClose} onSave={onSave} />}
		</Modal>
	);
}

function FormLead({ lead, onClose, onSave }: { lead: Lead | null; onClose: () => void; onSave: (d: DatosLead) => void }) {
	const [d, setD] = useState<DatosLead>(lead ?? VACIO);
	const set = (p: Partial<DatosLead>) => setD((x) => ({ ...x, ...p }));
	const num = (v: string) => (v ? Number(v) : undefined);
	return (
		<form
			className="flex flex-col gap-5"
			onSubmit={(e) => {
				e.preventDefault();
				if (d.nombre.trim()) onSave(d);
			}}
		>
			<Seccion titulo="Cliente">
				<Campo label="Nombre" className="sm:col-span-2">
					<input required className={inputCls} value={d.nombre} onChange={(e) => set({ nombre: e.target.value })} placeholder="Apellido y nombre del cliente" />
				</Campo>
				<Campo label="Email">
					<input type="email" className={inputCls} value={d.email} onChange={(e) => set({ email: e.target.value })} placeholder="ejemplo@correo.com" />
				</Campo>
				<Campo label="Teléfono">
					<input className={inputCls} value={d.telefono} onChange={(e) => set({ telefono: e.target.value })} placeholder="3492 123456" />
				</Campo>
			</Seccion>
			<Seccion titulo="Detalle del caso">
				<Campo label="Servicios">
					<select className={selectCls} value={d.servicioId} onChange={(e) => set({ servicioId: Number(e.target.value) })}>
						{SERVICIOS.map((s) => (
							<option key={s.id} value={s.id}>
								{s.label}
							</option>
						))}
					</select>
				</Campo>
				<Campo label="Canal de Ingreso">
					<select className={selectCls} value={d.canalId} onChange={(e) => set({ canalId: Number(e.target.value) })}>
						{CANALES.map((c) => (
							<option key={c.id} value={c.id}>
								{c.nombre}
							</option>
						))}
					</select>
				</Campo>
				<Campo label="Provincia">
					<select className={selectCls} value={d.provincia} onChange={(e) => set({ provincia: e.target.value })}>
						{PROVINCIAS.map((p) => (
							<option key={p}>{p}</option>
						))}
					</select>
				</Campo>
				<Campo label="Localidad">
					<input className={inputCls} value={d.ciudad} onChange={(e) => set({ ciudad: e.target.value })} />
				</Campo>
				<Campo label="Fecha de accidente">
					<input type="date" className={inputCls} value={d.accidente?.slice(0, 10) ?? ""} onChange={(e) => set({ accidente: e.target.value || undefined })} />
				</Campo>
				<Campo label="Lesión">
					<input className={inputCls} value={d.lesion ?? ""} onChange={(e) => set({ lesion: e.target.value || undefined })} placeholder="Ej: Fractura de muñeca, lumbalgia, etc." />
				</Campo>
				<Campo label="ART (opcional)">
					<input className={inputCls} value={d.art ?? ""} onChange={(e) => set({ art: e.target.value || undefined })} placeholder="Seleccionar ART" />
				</Campo>
				<Campo label="Seguro (opcional)">
					<input className={inputCls} value={d.seguro ?? ""} onChange={(e) => set({ seguro: e.target.value || undefined })} placeholder="Seleccionar seguro" />
				</Campo>
			</Seccion>
			<Seccion titulo="Asignación">
				<Campo label="Vendedor">
					<select className={selectCls} value={d.vendedorId} onChange={(e) => set({ vendedorId: Number(e.target.value) })}>
						{VENDEDORAS.map((v) => (
							<option key={v.id} value={v.id}>
								{v.nombre}
							</option>
						))}
					</select>
				</Campo>
				<Campo label="Etapa">
					<select className={selectCls} value={d.columnId} onChange={(e) => set({ columnId: Number(e.target.value) })}>
						{COLUMNAS.map((c) => (
							<option key={c.id} value={c.id}>
								{c.titulo}
							</option>
						))}
					</select>
				</Campo>
				<Campo label="Abogado Interno">
					<select className={selectCls} value={d.abogInternoId ?? ""} onChange={(e) => set({ abogInternoId: num(e.target.value) })}>
						<option value="">Sin asignar</option>
						{ABOGADOS_INTERNOS.map((a) => (
							<option key={a.id} value={a.id}>
								{a.nombre}
							</option>
						))}
					</select>
				</Campo>
				<Campo label="Abogado Responsable">
					<select className={selectCls} value={d.abogRespId ?? ""} onChange={(e) => set({ abogRespId: num(e.target.value) })}>
						<option value="">Sin asignar</option>
						{ABOGADOS_RESPONSABLES.map((a) => (
							<option key={a.id} value={a.id}>
								{a.nombre}
							</option>
						))}
					</select>
				</Campo>
				<label className="flex min-h-10 items-center gap-2 text-sm text-slate-700 sm:col-span-2">
					<input type="checkbox" checked={d.docCompleta} onChange={(e) => set({ docCompleta: e.target.checked })} className="size-4 accent-[#07808E]" />
					Documentación completa
				</label>
			</Seccion>
			<div className="flex justify-end gap-2">
				<button type="button" className={btn.secondary} onClick={onClose}>
					Cancelar
				</button>
				<button type="submit" className={btn.primary}>
					{lead ? "Guardar cambios" : "Crear lead"}
				</button>
			</div>
		</form>
	);
}

// ── Confirmar eliminación ─────────────────────────────────────────

export function ModalEliminar({ nombre, onCancel, onConfirm }: { nombre?: string; onCancel: () => void; onConfirm: () => void }) {
	return (
		<Modal open={!!nombre} onClose={onCancel} title="¿Eliminar este lead?">
			<p className="text-sm text-slate-600">
				Vas a eliminar a <strong className="text-slate-900">{nombre}</strong>. Esta acción no se puede deshacer.
			</p>
			<div className="mt-5 flex justify-end gap-2">
				<button type="button" className={btn.secondary} onClick={onCancel}>
					Cancelar
				</button>
				<button type="button" className={cn(btn.primary, "from-rose-600 to-rose-700 shadow-rose-600/25")} onClick={onConfirm}>
					Eliminar
				</button>
			</div>
		</Modal>
	);
}
