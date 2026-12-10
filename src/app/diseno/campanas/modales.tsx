"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Loader2, Send, TriangleAlert, UserPlus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { inputCls } from "@/components/nuevo/controles";
import { btn, WhatsAppIcon } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { type Contacto, nombreVendedor, PLANTILLAS } from "./datos";
import { Modal } from "./piezas";

// ── Agregar contactos (pegar filas de una planilla) ────────────────

/** Normaliza un celular argentino a "característica número"; null si no es válido. */
function normalizar(tel: string): string | null {
	let d = tel.replace(/\D/g, "");
	if (d.startsWith("54")) d = d.slice(2);
	if (d.startsWith("9") && d.length === 11) d = d.slice(1);
	if (d.startsWith("0")) d = d.slice(1);
	d = d.replace(/^(\d{2,4})15(\d{6,8})$/, (_, a, n) => (a.length + n.length === 10 ? a + n : `${a}15${n}`));
	if (d.length !== 10) return null;
	const car = d.startsWith("11") ? 2 : /^(341|342|351|381|221|223|261|264|299|379|387|388)/.test(d) ? 3 : 4;
	return `${d.slice(0, car)} ${d.slice(car)}`;
}

export function parsearLista(lista: string) {
	const validos: { nombre: string; telefono: string }[] = [];
	const invalidos: string[] = [];
	for (const linea of lista.split("\n").map((l) => l.trim()).filter(Boolean)) {
		const m = linea.match(/^(.*?)[\t,;]*\s*([+\d][\d\s\-()]{6,})$/);
		const tel = m ? normalizar(m[2]) : null;
		if (!m || !tel) invalidos.push(linea);
		else validos.push({ nombre: m[1].replace(/[\t,;]+$/, "").trim(), telefono: tel });
	}
	return { validos, invalidos };
}

export function ModalAgregarContactos({
	open,
	onClose,
	nombreAgenda,
	esPrincipal,
	onAgregar,
}: {
	open: boolean;
	onClose: () => void;
	nombreAgenda: string;
	esPrincipal: boolean;
	onAgregar: (filas: { nombre: string; telefono: string }[]) => { nuevos: number; yaEstaban: number };
}) {
	const [lista, setLista] = useState("");
	const [invalidos, setInvalidos] = useState<string[]>([]);
	const [ocupado, setOcupado] = useState(false);
	useEffect(() => {
		if (open) setInvalidos([]);
	}, [open]);
	const agregar = () => {
		setOcupado(true);
		setTimeout(() => {
			const { validos, invalidos: malos } = parsearLista(lista);
			onAgregar(validos);
			setInvalidos(malos);
			setLista("");
			setOcupado(false);
			if (!malos.length) onClose();
		}, 450);
	};
	return (
		<Modal
			open={open}
			onClose={onClose}
			title="Agregar contactos"
			description={
				<>
					Copiá las filas del Excel o Google Sheets (nombre y teléfono) y pegalas acá, una por línea.
					{!esPrincipal && ` Se agregan a la agenda principal y a "${nombreAgenda}".`}
				</>
			}
			footer={
				<>
					<button type="button" className={btn.secondary} onClick={onClose} disabled={ocupado}>
						{invalidos.length ? "Listo" : "Cancelar"}
					</button>
					<button type="button" className={cn(btn.primary, "disabled:opacity-50")} onClick={agregar} disabled={!lista.trim() || ocupado}>
						{ocupado ? <Loader2 className="size-4 animate-spin" /> : <UserPlus className="size-4" />}
						Agregar
					</button>
				</>
			}
		>
			<textarea
				value={lista}
				onChange={(e) => setLista(e.target.value)}
				rows={9}
				placeholder={"Alvarez Raul\t381 5153989\nMonjes Braian\t351 6572745"}
				aria-label="Lista de contactos"
				className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-3 font-mono text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#09A4B5] focus:bg-white focus:ring-4 focus:ring-[#09A4B5]/15"
			/>
			<AnimatePresence>
				{invalidos.length > 0 && (
					<motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-3 overflow-hidden">
						<div className="max-h-40 overflow-y-auto rounded-2xl bg-amber-50 p-3 text-xs text-amber-900 ring-1 ring-inset ring-amber-200">
							<p className="mb-1 flex items-center gap-1.5 font-semibold">
								<TriangleAlert className="size-4" />
								No se cargaron {invalidos.length} fila{invalidos.length === 1 ? "" : "s"}: el teléfono no es un celular argentino válido (falta la característica o sobran dígitos).
							</p>
							{invalidos.map((l) => (
								<p key={l} className="font-mono">
									{l}
								</p>
							))}
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</Modal>
	);
}

// ── Enviar campaña (plantilla aprobada a toda una agenda) ──────────

const PLACEHOLDER = /\{\{\s*(\d+)\s*\}\}/g;
const TOKENS = [
	{ token: "{nombre}", label: "Nombre" },
	{ token: "{vendedor}", label: "Vendedor" },
];

export function ModalEnviarCampana({
	open,
	onClose,
	agenda,
	ejemplo,
	onLanzar,
}: {
	open: boolean;
	onClose: () => void;
	agenda: { nombre: string; contactos: number };
	ejemplo: Contacto | null;
	onLanzar: (d: { nombre: string; plantillaNombre: string }) => void;
}) {
	const [nombre, setNombre] = useState("");
	const [sid, setSid] = useState("");
	const [valores, setValores] = useState<Record<string, string>>({});
	const [confirmando, setConfirmando] = useState(false);
	const [enviando, setEnviando] = useState(false);
	useEffect(() => {
		if (!open) return;
		setNombre(`${agenda.nombre} · ${new Date().toLocaleDateString("es-AR")}`);
		setSid("");
		setValores({});
		setConfirmando(false);
	}, [open, agenda.nombre]);

	const elegida = PLANTILLAS.find((p) => p.sid === sid) ?? null;
	const vista = useMemo(() => {
		if (!elegida) return "";
		const datos = { nombre: ejemplo?.nombre || "Juan Pérez", vendedor: nombreVendedor(ejemplo?.vendedor ?? null) };
		return elegida.texto.replace(PLACEHOLDER, (todo, key: string) => {
			const v = (valores[key] ?? "").replace(/\{nombre\}/g, () => datos.nombre).replace(/\{vendedor\}/g, () => datos.vendedor).trim();
			return v || todo;
		});
	}, [elegida, valores, ejemplo]);
	const completa = !!elegida && !!nombre.trim() && elegida.variables.every((v) => valores[v.key]?.trim());

	const lanzar = () => {
		if (!elegida) return;
		setEnviando(true);
		setTimeout(() => {
			setEnviando(false);
			onLanzar({ nombre: nombre.trim(), plantillaNombre: elegida.nombre });
		}, 600);
	};

	return (
		<Modal
			open={open}
			onClose={onClose}
			title={confirmando ? "¿Enviamos la campaña?" : "Enviar campaña"}
			description={
				confirmando ? undefined : (
					<>
						A {agenda.contactos} contacto{agenda.contactos === 1 ? "" : "s"} de “{agenda.nombre}”. Solo se pueden usar plantillas aprobadas por Meta; los que pidieron la BAJA se saltean.
					</>
				)
			}
			footer={
				confirmando ? (
					<>
						<button type="button" className={btn.secondary} onClick={() => setConfirmando(false)} disabled={enviando}>
							Volver
						</button>
						<button type="button" className={btn.primary} onClick={lanzar} disabled={enviando}>
							{enviando ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
							Enviar
						</button>
					</>
				) : (
					<>
						<button type="button" className={btn.secondary} onClick={onClose}>
							Cancelar
						</button>
						<button type="button" className={cn(btn.primary, "disabled:pointer-events-none disabled:opacity-50")} onClick={() => setConfirmando(true)} disabled={!completa || agenda.contactos === 0}>
							<Send className="size-4" />
							Enviar a {agenda.contactos}
						</button>
					</>
				)
			}
		>
			{confirmando && elegida ? (
				<div className="flex gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-inset ring-amber-200">
					<TriangleAlert className="mt-0.5 size-5 shrink-0" />
					<p>
						Se manda la plantilla “{elegida.nombre}” a {agenda.contactos} contacto{agenda.contactos === 1 ? "" : "s"} de “{agenda.nombre}”. Cada mensaje tiene costo en Twilio y no se puede deshacer.
					</p>
				</div>
			) : (
				<div className="flex flex-col gap-4">
					<label className="flex flex-col gap-1.5">
						<span className="text-sm font-semibold text-slate-700">Nombre de la campaña</span>
						<input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={150} className={inputCls} />
					</label>
					<label className="flex flex-col gap-1.5">
						<span className="text-sm font-semibold text-slate-700">Plantilla</span>
						<span className="relative">
							<select
								value={sid}
								onChange={(e) => {
									setSid(e.target.value);
									setValores({});
								}}
								className={cn(inputCls, "cursor-pointer appearance-none pr-9")}
							>
								<option value="">Elegí una plantilla</option>
								{PLANTILLAS.map((p) => (
									<option key={p.sid} value={p.sid}>
										{p.nombre}
										{p.categoria ? ` · ${p.categoria.toLowerCase()}` : ""}
									</option>
								))}
							</select>
							<ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
						</span>
					</label>
					<AnimatePresence initial={false}>
						{elegida && (
							<motion.div key={elegida.sid} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col gap-4">
								{elegida.variables.map((v) => (
									<div key={v.key} className="flex flex-col gap-1.5">
										<div className="flex items-center justify-between gap-2">
											<label htmlFor={`var-${v.key}`} className="font-mono text-sm font-semibold text-slate-700">{`{{${v.key}}}`}</label>
											<div className="flex gap-1">
												{TOKENS.map((t) => (
													<button
														key={t.token}
														type="button"
														onClick={() => setValores((prev) => ({ ...prev, [v.key]: `${prev[v.key] ?? ""}${t.token}` }))}
														className="h-8 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-600 transition hover:border-[#09A4B5] hover:text-[#07707C]"
													>
														+ {t.label}
													</button>
												))}
											</div>
										</div>
										<input
											id={`var-${v.key}`}
											value={valores[v.key] ?? ""}
											onChange={(e) => setValores((prev) => ({ ...prev, [v.key]: e.target.value }))}
											placeholder={v.ejemplo || `Valor de {{${v.key}}}`}
											maxLength={1000}
											className={inputCls}
										/>
									</div>
								))}
								<div>
									<p className="mb-2 text-xs font-semibold text-slate-500">Así le llega a {ejemplo?.nombre || "un contacto"}:</p>
									<div className="rounded-2xl bg-[#ECE5DD] p-4">
										<div className="relative ml-auto max-w-[88%] rounded-2xl rounded-tr-sm bg-[#D9FDD3] px-3.5 py-2.5 text-sm text-slate-900 shadow-sm">
											<p className="whitespace-pre-wrap break-words">{vista}</p>
											<span className="mt-1 flex items-center justify-end gap-1 text-[11px] text-slate-500">
												12:00 <Check className="size-3.5 text-sky-500" />
											</span>
										</div>
										<p className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-600">
											<WhatsAppIcon className="size-3.5 text-emerald-600" /> Plantilla aprobada por Meta
										</p>
									</div>
								</div>
							</motion.div>
						)}
					</AnimatePresence>
				</div>
			)}
		</Modal>
	);
}
