"use client";

// Pestañas Expedientes, Cédulas y Escritos del detalle del caso (demo).
import { AnimatePresence, motion } from "framer-motion";
import { Download, FilePlus2, FileSignature, FileText, FolderOpen, Pencil, Plus, Printer, Send, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { BotonFiltros, type ColumnaTabla, FiltrosActivos, TablaDatos } from "@/components/nuevo/TablaDatos";
import { btn, Chip, type Tone } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { type Cedula, type Expediente, JURISDICCIONES, JUZGADOS, TIPOS_PROCESO } from "../detalle";
import { Field, fechaHora, hoyISO, IconBtn, inputCls, itemAnim, Modal, TabHeader, type TabProps, tarjeta, textareaCls, Vacio } from "../piezas";

export const expLabel = (e: Expediente) => `#${e.id} · ${e.cuij ?? e.proceso}`;

// ── Expedientes ────────────────────────────────────────────────────

export function ExpedientesTab({ d, set, cliente }: TabProps) {
	const [tipos, setTipos] = useState<string[]>([]);
	const [modal, setModal] = useState<Expediente | "nuevo" | null>(null);
	const lista = tipos.length === 0 ? d.expedientes : d.expedientes.filter((e) => tipos.includes(e.tipo));
	const columnas: ColumnaTabla<Expediente>[] = [
		{ id: "id", label: "#", fija: true, orden: (e) => e.id, className: "w-[1%] whitespace-nowrap", render: (e) => <span className="font-semibold tabular-nums text-slate-500">{e.id}</span> },
		{ id: "caratula", label: "Carátula", fija: true, orden: (e) => e.titulo || e.proceso, className: "min-w-[220px]", render: (e) => <span className="font-semibold text-slate-900">{e.titulo || `${cliente} S/ ${e.proceso}`}</span> },
		{ id: "cuij", label: "CUIJ", orden: (e) => e.cuij, className: "whitespace-nowrap", render: (e) => <span className="tabular-nums">{e.cuij ?? (e.tipo === "Judicial" ? <Chip tone="amber">Falta (sorteo)</Chip> : <span className="text-slate-500">—</span>)}</span> },
		{ id: "tipo", label: "Tipo", orden: (e) => e.tipo, render: (e) => <Chip tone={e.tipo === "Judicial" ? "violet" : "blue"}>{e.tipo}</Chip> },
		{ id: "juzgado", label: "Juzgado", orden: (e) => e.juzgado, className: "min-w-[160px]", render: (e) => <span className="text-slate-700">{e.juzgado ?? (e.tipo === "Judicial" ? <span className="text-amber-800">Sin cargar</span> : "—")}</span> },
		{ id: "lesion", label: "Lesión", orden: (e) => e.lesion, render: (e) => <span className="text-slate-700">{e.lesion}</span> },
		{
			id: "accion",
			label: "Acción",
			fija: true,
			className: "w-[1%] whitespace-nowrap",
			render: (e) => (
				<div className="flex items-center gap-1">
					<IconBtn label="Editar expediente" onClick={() => setModal(e)}>
						<Pencil className="size-4" />
					</IconBtn>
					{e.tipo === "Judicial" && (
						<button type="button" title="Generar Foja Cero (queda en la carpeta Escritos del expediente)" className={btn.ghost} onClick={() => toast.success("Foja Cero generada en la carpeta Escritos")}>
							<FileText className="size-4" />
							Foja Cero
						</button>
					)}
				</div>
			),
		},
	];

	return (
		<div className={tarjeta}>
			<TabHeader icon={FolderOpen} title="Expedientes" sub={`${d.expedientes.length} expedientes en el caso`}>
				<BotonFiltros
					grupos={[{ id: "tipo", label: "Tipo", opciones: [{ value: "Administrativo", label: "Administrativo" }, { value: "Judicial", label: "Judicial" }], valor: tipos, onChange: setTipos }]}
					onLimpiar={() => setTipos([])}
				/>
				<button type="button" className={btn.primary} onClick={() => setModal("nuevo")}>
					<Plus className="size-4" />
					Nuevo expediente
				</button>
			</TabHeader>
			{lista.length === 0 ? (
				<Vacio icon={FolderOpen} titulo="Sin resultados" texto="No se encontraron expedientes con los filtros aplicados.">
					<button type="button" className={btn.secondary} onClick={() => setTipos([])}>
						Limpiar filtros
					</button>
				</Vacio>
			) : (
				<TablaDatos
					id="caso-expedientes"
					columnas={columnas}
					filas={lista}
					clave={(e) => e.id}
					paginar={false}
					activos={<FiltrosActivos chips={tipos.map((t) => ({ id: t, label: `Tipo: ${t}`, quitar: () => setTipos(tipos.filter((x) => x !== t)) }))} onLimpiar={() => setTipos([])} />}
				/>
			)}
			<ExpedienteModal
				exp={modal === "nuevo" ? null : modal}
				open={modal !== null}
				onClose={() => setModal(null)}
				onSave={(e) => {
					set((x) => ({ ...x, expedientes: x.expedientes.some((y) => y.id === e.id) ? x.expedientes.map((y) => (y.id === e.id ? e : y)) : [...x.expedientes, e] }));
					toast.success(modal === "nuevo" ? "Nuevo expediente creado exitosamente" : "Expediente actualizado");
					setModal(null);
				}}
				cliente={cliente}
				nextId={Math.max(0, ...d.expedientes.map((e) => e.id)) + 1}
			/>
		</div>
	);
}

function ExpedienteModal({ exp, open, onClose, onSave, cliente, nextId }: { exp: Expediente | null; open: boolean; onClose: () => void; onSave: (e: Expediente) => void; cliente: string; nextId: number }) {
	const [f, setF] = useState({ proceso: "", cuij: "", jurisdiccion: "", juzgado: "", lesion: "" });
	const [abierto, setAbierto] = useState(false);
	if (open !== abierto) {
		setAbierto(open);
		if (open) setF({ proceso: exp?.proceso ?? "", cuij: exp?.cuij ?? "", jurisdiccion: exp?.jurisdiccion ?? "", juzgado: exp?.juzgado ?? "", lesion: exp?.lesion ?? "" });
	}
	const tipo = TIPOS_PROCESO.find((t) => t.label === f.proceso);
	const guardar = () => {
		if (!tipo) return void toast.error("Seleccioná el tipo de proceso");
		onSave({ id: exp?.id ?? nextId, titulo: `${cliente} S/ ${tipo.label}`, cuij: f.cuij.trim() || null, tipo: tipo.admin ? "Administrativo" : "Judicial", proceso: tipo.label, jurisdiccion: f.jurisdiccion, juzgado: f.juzgado || null, lesion: f.lesion || "—" });
	};
	return (
		<Modal
			open={open}
			onClose={onClose}
			title={exp ? "Editar expediente" : "Nuevo expediente"}
			description="La carátula se arma sola con las partes y el tipo de proceso."
			footer={
				<>
					<button type="button" className={btn.secondary} onClick={onClose}>
						Cancelar
					</button>
					<button type="button" className={btn.primary} onClick={guardar}>
						{exp ? "Guardar cambios" : "Crear expediente"}
					</button>
				</>
			}
		>
			{exp && (
				<div className="rounded-2xl bg-slate-50 px-4 py-3">
					<p className="text-xs font-medium text-slate-500">Carátula</p>
					<p className="text-sm font-semibold text-slate-900">{exp.titulo}</p>
				</div>
			)}
			<Field label="Tipo de proceso" required hint={tipo ? `Expediente ${tipo.admin ? "administrativo" : "judicial"}` : undefined}>
				{(id) => (
					<select id={id} className={inputCls} value={f.proceso} onChange={(e) => setF({ ...f, proceso: e.target.value })}>
						<option value="">Seleccioná el tipo de proceso</option>
						{TIPOS_PROCESO.map((t) => (
							<option key={t.id}>{t.label}</option>
						))}
					</select>
				)}
			</Field>
			<Field label="Código único (CUIJ)">{(id) => <input id={id} className={inputCls} placeholder="Ej: 21-12345678-9" value={f.cuij} onChange={(e) => setF({ ...f, cuij: e.target.value })} />}</Field>
			<div className="grid gap-4 sm:grid-cols-2">
				<Field label="Jurisdicción">
					{(id) => (
						<select id={id} className={inputCls} value={f.jurisdiccion} onChange={(e) => setF({ ...f, jurisdiccion: e.target.value })}>
							<option value="">Seleccioná jurisdicción</option>
							{JURISDICCIONES.map((j) => (
								<option key={j}>{j}</option>
							))}
						</select>
					)}
				</Field>
				<Field label="Juzgado">
					{(id) => (
						<select id={id} className={inputCls} value={f.juzgado} onChange={(e) => setF({ ...f, juzgado: e.target.value })}>
							<option value="">Seleccioná juzgado</option>
							{JUZGADOS.map((j) => (
								<option key={j}>{j}</option>
							))}
						</select>
					)}
				</Field>
			</div>
			<Field label="Tipo de lesión">{(id) => <input id={id} className={inputCls} placeholder="Ej: Fractura de muñeca, lumbalgia" value={f.lesion} onChange={(e) => setF({ ...f, lesion: e.target.value })} />}</Field>
		</Modal>
	);
}

// ── Cédulas ────────────────────────────────────────────────────────

const ESTADO_CEDULA: Record<Cedula["estado"], Tone> = { Generada: "emerald", Diligenciada: "blue", Pendiente: "amber", Devuelta: "rose" };

export function CedulasTab({ d, set }: TabProps) {
	const judiciales = d.expedientes.filter((e) => e.tipo === "Judicial");
	const [open, setOpen] = useState(false);
	const vacia = { expedienteId: judiciales[0]?.id ?? 0, tipo: "Carta certificada al demandado" as Cedula["tipo"], parte: "", juez: "", secretaria: "", decreto: "", notas: "", contenido: "" };
	const [f, setF] = useState(vacia);
	const [generando, setGenerando] = useState(false);
	const partes = d.partes.filter((p) => p.expedienteId === f.expedienteId || p.expedienteId === null);
	const grupos = judiciales.map((e) => ({ e, items: d.cedulas.filter((c) => c.expedienteId === e.id) })).filter((g) => g.items.length);

	const borrador = () => {
		if (!f.parte) return void toast.error("Seleccioná al menos una parte");
		setGenerando(true);
		setTimeout(() => {
			setF((x) => ({
				...x,
				contenido: `CÉDULA DE NOTIFICACIÓN\n\nSeñor/a: ${x.parte}\n\nEn los autos ${judiciales.find((j) => j.id === x.expedienteId)?.titulo ?? ""}, se ha dictado la siguiente resolución:\n\n${x.decreto || "1) Agréguese. Téngase presente. 2) Notifíquese."}\n\n${x.notas}\n\nQueda Ud. debidamente notificado.`,
			}));
			setGenerando(false);
			toast.success("Borrador generado. Revisalo antes de guardar.");
		}, 900);
	};
	const crear = () => {
		if (!f.parte) return void toast.error("Seleccioná una parte");
		if (!f.contenido.trim()) return void toast.error("El contenido es obligatorio");
		set((x) => ({ ...x, cedulas: [{ id: Date.now(), expedienteId: f.expedienteId, destinatario: f.parte, tipo: f.tipo, estado: "Generada", fecha: hoyISO(), juez: f.juez, secretaria: f.secretaria }, ...x.cedulas] }));
		toast.success("Cédula creada correctamente");
		setOpen(false);
		setF(vacia);
	};

	return (
		<div className={tarjeta}>
			<TabHeader icon={Send} tone="violet" title="Cédulas" sub="Se generan en base a las partes cargadas">
				<button type="button" className={btn.primary} onClick={() => setOpen(true)} disabled={!judiciales.length}>
					<Plus className="size-4" />
					Generar cédula
				</button>
			</TabHeader>
			{grupos.length === 0 ? (
				<Vacio icon={Send} titulo="No hay cédulas registradas" texto={judiciales.length ? "Las cédulas se generan en base a las partes cargadas." : "El caso no tiene expedientes judiciales (los administrativos no llevan cédulas)."} />
			) : (
				grupos.map(({ e, items }) => (
					<section key={e.id} className="mb-4 last:mb-0">
						<h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{expLabel(e)}</h3>
						<ul className="flex flex-col gap-2">
							<AnimatePresence initial={false}>
								{items.map((c) => (
									<motion.li key={c.id} {...itemAnim} className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/60 p-3 hover:bg-white hover:shadow-md">
										<span className="flex size-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
											<FileText className="size-5" />
										</span>
										<div className="min-w-0 flex-1">
											<p className="font-semibold text-slate-900">{c.destinatario || "Parte no especificada"}</p>
											<p className="text-xs text-slate-500">
												{c.tipo} · {fechaHora(c.fecha)}
											</p>
										</div>
										<Chip tone={ESTADO_CEDULA[c.estado]}>{c.estado}</Chip>
										<div className="flex">
											<IconBtn label="Imprimir cédula" onClick={() => toast.info("Abriendo impresión…")}>
												<Printer className="size-4" />
											</IconBtn>
											<IconBtn label="Descargar cédula" onClick={() => toast.success("Cédula descargada")}>
												<Download className="size-4" />
											</IconBtn>
											<IconBtn label="Eliminar cédula" tone="danger" onClick={() => (set((x) => ({ ...x, cedulas: x.cedulas.filter((y) => y.id !== c.id) })), toast.success("Cédula eliminada"))}>
												<Trash2 className="size-4" />
											</IconBtn>
										</div>
									</motion.li>
								))}
							</AnimatePresence>
						</ul>
					</section>
				))
			)}

			<Modal
				open={open}
				onClose={() => setOpen(false)}
				wide
				title="Nueva cédula"
				description="Seleccioná un expediente y completá los datos"
				footer={
					<>
						<button type="button" className={btn.secondary} onClick={() => setOpen(false)}>
							Cancelar
						</button>
						<button type="button" className={btn.primary} onClick={crear}>
							Crear cédula
						</button>
					</>
				}
			>
				<p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Vinculación</p>
				<Field label="Expediente">
					{(id) => (
						<select id={id} className={inputCls} value={f.expedienteId} onChange={(e) => setF({ ...f, expedienteId: Number(e.target.value), parte: "" })}>
							{judiciales.map((e) => (
								<option key={e.id} value={e.id}>
									{expLabel(e)}
								</option>
							))}
						</select>
					)}
				</Field>
				<p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Datos de la cédula</p>
				<div className="grid gap-4 sm:grid-cols-2">
					<Field label="Tipo de cédula">
						{(id) => (
							<select id={id} className={inputCls} value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value as Cedula["tipo"] })}>
								<option>Carta certificada al demandado</option>
								<option>Común a cualquiera</option>
							</select>
						)}
					</Field>
					<Field label="Destinatario">
						{(id) => (
							<select id={id} className={inputCls} value={f.parte} onChange={(e) => setF({ ...f, parte: e.target.value })}>
								<option value="">Seleccioná una parte</option>
								{partes.map((p) => (
									<option key={p.id} value={p.nombre}>
										{p.nombre} ({p.tipo})
									</option>
								))}
							</select>
						)}
					</Field>
					<Field label="Juez">{(id) => <input id={id} className={inputCls} placeholder="Ej: Dr. Juan Pérez" value={f.juez} onChange={(e) => setF({ ...f, juez: e.target.value })} />}</Field>
					<Field label="Secretaría">{(id) => <input id={id} className={inputCls} placeholder="Ej: Secretaría N° 1" value={f.secretaria} onChange={(e) => setF({ ...f, secretaria: e.target.value })} />}</Field>
				</div>
				<div className="rounded-2xl bg-gradient-to-br from-violet-50 to-white p-4 ring-1 ring-violet-100">
					<p className="flex items-center gap-2 font-semibold text-violet-800">
						<Sparkles className="size-4" />
						Asistente IA — Generar borrador
					</p>
					<p className="mt-1 text-sm text-slate-600">Pegá el decreto del SISFE / portal del juzgado. La IA lo limpia, conserva los puntos numerados y arma la cédula con los datos de la parte seleccionada.</p>
					<div className="mt-3 grid gap-3">
						<Field label="Decreto judicial (opcional)">{(id) => <textarea id={id} rows={3} className={textareaCls} value={f.decreto} onChange={(e) => setF({ ...f, decreto: e.target.value })} />}</Field>
						<Field label="Notas adicionales (opcional)">{(id) => <input id={id} className={inputCls} placeholder="Ej: Acompañar copia de demanda en 8 fs. y documental en 17 fs." value={f.notas} onChange={(e) => setF({ ...f, notas: e.target.value })} />}</Field>
						<button type="button" onClick={borrador} disabled={generando} className={cn(btn.secondary, "w-fit")}>
							<Sparkles className={cn("size-4 text-violet-600", generando && "animate-spin")} />
							{generando ? "Generando..." : "Generar borrador con IA"}
						</button>
					</div>
				</div>
				<Field label="Contenido de la cédula" required>
					{(id) => <textarea id={id} rows={9} className={cn(textareaCls, "font-mono text-[13px]")} value={f.contenido} onChange={(e) => setF({ ...f, contenido: e.target.value })} />}
				</Field>
			</Modal>
		</div>
	);
}

// ── Escritos ───────────────────────────────────────────────────────

const PLANTILLAS = ["En blanco", "Demanda · Daños por tránsito", "Prueba · Ofrecimiento", "Impulso · Pronto despacho", "Medidas · Aseguramiento"];

export function EscritosTab({ d, set }: TabProps) {
	const [open, setOpen] = useState(false);
	const [f, setF] = useState({ expedienteId: d.expedientes[0]?.id ?? 0, plantilla: PLANTILLAS[0], titulo: "" });
	const crear = () => {
		if (!f.titulo.trim()) return void toast.error("Poné un título al escrito");
		set((x) => ({ ...x, escritos: [...x.escritos, { id: Date.now(), expedienteId: f.expedienteId, titulo: f.titulo.trim(), fecha: hoyISO(), plantilla: f.plantilla === "En blanco" ? null : f.plantilla, pdf: null }] }));
		toast.success("Escrito creado. Se abre el editor…");
		setOpen(false);
		setF({ ...f, titulo: "" });
	};
	return (
		<div className={tarjeta}>
			<TabHeader icon={FileSignature} tone="blue" title="Escritos" sub="Por expediente y en orden cronológico. El PDF se guarda en la carpeta del expediente.">
				<button type="button" className={btn.primary} onClick={() => setOpen(true)} disabled={!d.expedientes.length}>
					<FilePlus2 className="size-4" />
					Nuevo escrito
				</button>
			</TabHeader>
			{d.expedientes.length === 0 && <Vacio icon={FileSignature} titulo="Sin expedientes" texto="El caso no tiene expedientes. Creá uno en la pestaña Expedientes para poder cargar escritos." />}
			{d.expedientes.map((e) => {
				const items = d.escritos.filter((x) => x.expedienteId === e.id).sort((a, b) => a.fecha.localeCompare(b.fecha));
				return (
					<section key={e.id} className="mb-5 last:mb-0">
						<h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{expLabel(e)}</h3>
						{items.length === 0 ? (
							<p className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-500">Sin escritos todavía.</p>
						) : (
							<ol className="flex flex-col gap-2">
								<AnimatePresence initial={false}>
									{items.map((x, i) => (
										<motion.li key={x.id} {...itemAnim} className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-100 p-3 hover:bg-slate-50">
											<span className="w-6 text-right text-sm font-bold tabular-nums text-slate-500">{i + 1}.</span>
											<FileText className="size-5 text-blue-600" />
											<div className="min-w-0 flex-1">
												<p className="font-semibold text-slate-900">{x.titulo}</p>
												<p className="text-xs text-slate-500">
													{fechaHora(x.fecha)}
													{x.plantilla ? ` · ${x.plantilla}` : ""}
													{x.pdf ? ` · PDF guardado ${fechaHora(x.pdf)}` : " · Sin PDF guardado"}
												</p>
											</div>
											<div className="flex">
												{x.pdf && (
													<IconBtn label="Ver PDF guardado" onClick={() => toast.info("Abriendo PDF…")}>
														<Download className="size-4" />
													</IconBtn>
												)}
												<IconBtn label="Editar" onClick={() => toast.info("En el backoffice se abre el editor del escrito")}>
													<Pencil className="size-4" />
												</IconBtn>
												<IconBtn label="Eliminar" tone="danger" onClick={() => (set((y) => ({ ...y, escritos: y.escritos.filter((z) => z.id !== x.id) })), toast.success("Escrito eliminado"))}>
													<Trash2 className="size-4" />
												</IconBtn>
											</div>
										</motion.li>
									))}
								</AnimatePresence>
							</ol>
						)}
					</section>
				);
			})}
			<Modal
				open={open}
				onClose={() => setOpen(false)}
				title="Nuevo escrito"
				footer={
					<>
						<button type="button" className={btn.secondary} onClick={() => setOpen(false)}>
							Cancelar
						</button>
						<button type="button" className={btn.primary} onClick={crear}>
							Crear y editar
						</button>
					</>
				}
			>
				<Field label="Expediente" required>
					{(id) => (
						<select id={id} className={inputCls} value={f.expedienteId} onChange={(e) => setF({ ...f, expedienteId: Number(e.target.value) })}>
							{d.expedientes.map((e) => (
								<option key={e.id} value={e.id}>
									{expLabel(e)}
								</option>
							))}
						</select>
					)}
				</Field>
				<Field label="Plantilla" hint="Los datos del expediente ({{CARATULA}}, {{CUIJ}}, {{JUZGADO}}…) se completan solos.">
					{(id) => (
						<select id={id} className={inputCls} value={f.plantilla} onChange={(e) => setF({ ...f, plantilla: e.target.value })}>
							{PLANTILLAS.map((p) => (
								<option key={p}>{p}</option>
							))}
						</select>
					)}
				</Field>
				<Field label="Título">{(id) => <input id={id} maxLength={200} className={inputCls} placeholder="Ej: Solicita pronto despacho" value={f.titulo} onChange={(e) => setF({ ...f, titulo: e.target.value })} />}</Field>
			</Modal>
		</div>
	);
}
