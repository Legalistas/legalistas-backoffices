"use client";

// Pestañas Documentos (árbol de carpetas del caso + formularios SRT) y Gastos (demo).
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, Download, FileImage, FileSpreadsheet, FileText, Folder, FolderOpen, FolderPlus, History, Pencil, Plus, Receipt, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { btn, Chip, CountUp, TONES, type Tone } from "@/components/nuevo/ui";
import { BotonFiltros, FiltrosActivos } from "@/components/nuevo/TablaDatos";
import { cn } from "@/lib/utils";
import { type Archivo, type Carpeta, CATEGORIAS_GASTO, type Gasto } from "../detalle";
import { Field, fecha, fechaHora, hoyISO, IconBtn, inputCls, itemAnim, Modal, pesos, TabHeader, type TabProps, tarjeta, Vacio } from "../piezas";

// ── Documentos ─────────────────────────────────────────────────────

const SEP = " › ";

const iconoArchivo = (n: string): { icon: typeof FileText; tone: Tone } =>
	/\.(jpe?g|png)$/i.test(n) ? { icon: FileImage, tone: "violet" } : /\.(xlsx?|csv)$/i.test(n) ? { icon: FileSpreadsheet, tone: "emerald" } : { icon: FileText, tone: "rose" };

export function DocumentosTab({ d, set }: TabProps) {
	const [abiertas, setAbiertas] = useState<string[]>([d.documentos[0]?.nombre ?? ""]);
	const [destino, setDestino] = useState(d.documentos[0]?.nombre ?? "");
	const [carpeta, setCarpeta] = useState<string | null>(null);
	const [arrastrando, setArrastrando] = useState(false);
	const input = useRef<HTMLInputElement>(null);

	const toggle = (k: string) => setAbiertas((a) => (a.includes(k) ? a.filter((x) => x !== k) : [...a, k]));
	/** Aplica fn a la carpeta raíz `raiz` (o a su subcarpeta `sub`). */
	const enCarpeta = (ruta: string, fn: (c: Carpeta) => Carpeta) =>
		set((x) => ({
			...x,
			documentos: x.documentos.map((c) => (c.nombre === ruta ? fn(c) : ruta.startsWith(`${c.nombre}${SEP}`) ? { ...c, sub: c.sub?.map((s) => (`${c.nombre}${SEP}${s.nombre}` === ruta ? fn(s) : s)) } : c)),
		}));
	const subir = (nombres: string[]) => {
		const nuevos: Archivo[] = nombres.map((n) => ({ nombre: n, peso: "—", fecha: hoyISO() }));
		enCarpeta(destino, (c) => ({ ...c, archivos: [...nuevos, ...c.archivos] }));
		setAbiertas((a) => [...new Set([...a, destino, destino.split(SEP)[0]])]);
		toast.success(nombres.length === 1 ? `Subimos ${nombres[0]}` : `Subimos ${nombres.length} archivos`);
	};
	const rutas = d.documentos.flatMap((c) => [c.nombre, ...(c.sub ?? []).map((s) => `${c.nombre}${SEP}${s.nombre}`)]);

	const renderCarpeta = (c: Carpeta, ruta: string, nivel: number) => {
		const open = abiertas.includes(ruta);
		const total = c.archivos.length + (c.sub ?? []).reduce((n, s) => n + s.archivos.length, 0);
		return (
			<li key={ruta}>
				<button type="button" aria-expanded={open} onClick={() => (toggle(ruta), setDestino(ruta))} className={cn("flex min-h-11 w-full items-center gap-2 rounded-xl px-2 text-left text-sm font-semibold transition hover:bg-slate-100", destino === ruta && "bg-[#F0FAFB]")} style={{ paddingLeft: 8 + nivel * 20 }}>
					<motion.span animate={{ rotate: open ? 90 : 0 }}>
						<ChevronRight className="size-4 text-slate-500" />
					</motion.span>
					{open ? <FolderOpen className="size-5 text-amber-500" /> : <Folder className="size-5 text-amber-500" />}
					<span className="min-w-0 flex-1 truncate text-slate-800">{c.nombre}</span>
					<span className="text-xs font-medium text-slate-500">{total}</span>
				</button>
				<AnimatePresence initial={false}>
					{open && (
						<motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
							{c.sub?.map((s) => renderCarpeta(s, `${ruta}${SEP}${s.nombre}`, nivel + 1))}
							{c.archivos.length === 0 && !c.sub?.length && (
								<li className="py-2 text-xs text-slate-500" style={{ paddingLeft: 36 + nivel * 20 }}>
									Esta carpeta está vacía. Subí archivos o creá una subcarpeta.
								</li>
							)}
							{c.archivos.map((a) => {
								const t = iconoArchivo(a.nombre);
								return (
									<motion.li key={a.nombre} {...itemAnim} className="group flex items-center gap-2 rounded-xl py-1 pr-1 hover:bg-slate-50" style={{ paddingLeft: 36 + nivel * 20 }}>
										<span className={cn("flex size-8 items-center justify-center rounded-lg", TONES[t.tone].soft)}>
											<t.icon className="size-4" />
										</span>
										<span className="min-w-0 flex-1">
											<span className="block truncate text-sm font-medium text-slate-800">{a.nombre}</span>
											<span className="block text-xs text-slate-500">
												{a.peso} · {fecha(a.fecha)}
											</span>
										</span>
										<IconBtn label={`Descargar ${a.nombre}`} onClick={() => toast.success("Descargando…")}>
											<Download className="size-4" />
										</IconBtn>
										<IconBtn label={`Eliminar ${a.nombre}`} tone="danger" onClick={() => (enCarpeta(ruta, (x) => ({ ...x, archivos: x.archivos.filter((y) => y.nombre !== a.nombre) })), toast.success("Archivo eliminado"))}>
											<Trash2 className="size-4" />
										</IconBtn>
									</motion.li>
								);
							})}
						</motion.ul>
					)}
				</AnimatePresence>
			</li>
		);
	};

	return (
		<div className="flex flex-col gap-4">
			<div className={tarjeta}>
				<TabHeader icon={FolderOpen} tone="amber" title="Documentos" sub="Documentos del caso y carpetas de cada expediente">
					<button type="button" className={btn.secondary} onClick={() => setCarpeta("")}>
						<FolderPlus className="size-4" />
						Nueva carpeta
					</button>
					<button type="button" className={btn.primary} onClick={() => input.current?.click()}>
						<UploadCloud className="size-4" />
						Subir archivos
					</button>
					<input ref={input} type="file" multiple className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => (e.target.files?.length ? subir([...e.target.files].map((f) => f.name)) : null, (e.target.value = ""))} />
				</TabHeader>
				<div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
					<label htmlFor="destino">Se sube en:</label>
					<select id="destino" value={destino} onChange={(e) => setDestino(e.target.value)} className={cn(inputCls, "h-10 w-auto max-w-full text-xs")}>
						{rutas.map((r) => (
							<option key={r}>{r}</option>
						))}
					</select>
				</div>
				<ul className="flex flex-col gap-0.5">{d.documentos.map((c) => renderCarpeta(c, c.nombre, 0))}</ul>
				<button
					type="button"
					onClick={() => input.current?.click()}
					onDragOver={(e) => (e.preventDefault(), setArrastrando(true))}
					onDragLeave={() => setArrastrando(false)}
					onDrop={(e) => {
						e.preventDefault();
						setArrastrando(false);
						if (e.dataTransfer.files.length) subir([...e.dataTransfer.files].map((f) => f.name));
					}}
					className={cn("mt-4 flex w-full flex-col items-center gap-1 rounded-2xl border-2 border-dashed px-4 py-6 text-sm font-semibold transition", arrastrando ? "border-[#09A4B5] bg-[#E6F5F7] text-[#065F69]" : "border-slate-300 text-slate-600 hover:border-[#09A4B5] hover:text-[#07707C]")}
				>
					<motion.span animate={{ y: arrastrando ? -5 : 0 }}>
						<UploadCloud className="size-7" />
					</motion.span>
					Arrastrá archivos acá o tocá para elegirlos
				</button>
			</div>

			<div className={tarjeta}>
				<TabHeader icon={History} tone="blue" title="Historial de formularios SRT" />
				{d.formulariosSrt.length === 0 ? (
					<p className="text-sm text-slate-600">No se generaron formularios todavía.</p>
				) : (
					<ul className="flex flex-col gap-2">
						{d.formulariosSrt.map((f) => (
							<li key={f.nombre} className="flex items-center gap-3 rounded-2xl border border-slate-100 p-3">
								<FileText className="size-5 text-blue-600" />
								<span className="min-w-0 flex-1">
									<span className="block truncate text-sm font-semibold text-slate-900">{f.nombre}</span>
									<span className="block text-xs text-slate-500">
										{fechaHora(f.fecha)} · {f.autor}
									</span>
								</span>
								<IconBtn label="Descargar formulario" onClick={() => toast.success("Descargando…")}>
									<Download className="size-4" />
								</IconBtn>
							</li>
						))}
					</ul>
				)}
			</div>

			<Modal
				open={carpeta !== null}
				onClose={() => setCarpeta(null)}
				title="Nueva carpeta"
				description={`Dentro de: ${destino.split(SEP)[0]}`}
				footer={
					<>
						<button type="button" className={btn.secondary} onClick={() => setCarpeta(null)}>
							Cancelar
						</button>
						<button
							type="button"
							className={btn.primary}
							onClick={() => {
								const n = carpeta?.trim();
								if (!n) return void toast.error("Poné un nombre a la carpeta");
								const raiz = destino.split(SEP)[0];
								enCarpeta(raiz, (c) => ({ ...c, sub: [...(c.sub ?? []), { nombre: n, archivos: [] }] }));
								setAbiertas((a) => [...a, raiz]);
								setCarpeta(null);
								toast.success("Carpeta creada");
							}}
						>
							Crear
						</button>
					</>
				}
			>
				<Field label="Nombre">{(id) => <input id={id} autoFocus className={inputCls} placeholder="Mi carpeta" value={carpeta ?? ""} onChange={(e) => setCarpeta(e.target.value)} />}</Field>
			</Modal>
		</div>
	);
}

// ── Gastos ─────────────────────────────────────────────────────────

const ESTADO_GASTO: Record<Gasto["estado"], { tone: Tone; texto: (g: Gasto) => string }> = {
	pendiente: { tone: "amber", texto: (g) => `Pendiente de aprobación en Contabilidad · se paga el ${fecha(g.fechaPago)}` },
	pagado: { tone: "emerald", texto: (g) => `Pagado el ${fecha(g.fechaPago)} desde ${g.caja ?? "Caja"}` },
	reintegro: { tone: "violet", texto: () => "A reintegrar al abogado externo" },
};

export function GastosTab({ d, set }: TabProps) {
	const [edit, setEdit] = useState<Gasto | null>(null);
	const [cats, setCats] = useState<string[]>([]);
	const [estados, setEstados] = useState<string[]>([]);
	const [pagan, setPagan] = useState<string[]>([]);
	const total = d.gastos.reduce((n, g) => n + g.monto, 0);
	const lista = d.gastos.filter((g) => (!cats.length || cats.includes(g.categoria)) && (!estados.length || estados.includes(g.estado)) && (!pagan.length || pagan.includes(g.pagaQuien)));
	const limpiar = () => (setCats([]), setEstados([]), setPagan([]));
	const ESTADO_TXT: Record<Gasto["estado"], string> = { pendiente: "Pendiente", pagado: "Pagado", reintegro: "A reintegrar" };
	const chips = [
		...cats.map((c) => ({ id: `c-${c}`, label: `Categoría: ${c}`, quitar: () => setCats(cats.filter((x) => x !== c)) })),
		...estados.map((e) => ({ id: `e-${e}`, label: `Estado: ${ESTADO_TXT[e as Gasto["estado"]]}`, quitar: () => setEstados(estados.filter((x) => x !== e)) })),
		...pagan.map((p) => ({ id: `p-${p}`, label: `Paga: ${p}`, quitar: () => setPagan(pagan.filter((x) => x !== p)) })),
	];
	const vacio: Gasto = { id: 0, descripcion: "", categoria: CATEGORIAS_GASTO[0], monto: 0, fechaPago: new Date().toISOString().slice(0, 10), pagaQuien: "Estudio", estado: "pendiente" };
	const guardar = () => {
		if (!edit) return;
		if (!edit.descripcion.trim() || edit.monto <= 0) return void toast.error("Completá la descripción y el monto");
		const g = { ...edit, estado: edit.pagaQuien === "Abogado externo" ? ("reintegro" as const) : edit.estado };
		set((x) => ({ ...x, gastos: edit.id ? x.gastos.map((y) => (y.id === edit.id ? g : y)) : [{ ...g, id: Date.now() }, ...x.gastos] }));
		toast.success(edit.id ? "Gasto actualizado" : "Gasto agregado: pasa a Contabilidad");
		setEdit(null);
	};
	return (
		<div className={tarjeta}>
			<TabHeader icon={Receipt} tone="emerald" title="Gastos" sub={<>Total: <strong className="text-slate-800"><CountUp value={total} format={pesos} /></strong></>}>
				<BotonFiltros
					grupos={[
						{ id: "categoria", label: "Categoría", opciones: CATEGORIAS_GASTO.map((c) => ({ value: c, label: c })), valor: cats, onChange: setCats },
						{ id: "estado", label: "Estado", opciones: (Object.keys(ESTADO_TXT) as Gasto["estado"][]).map((e) => ({ value: e, label: ESTADO_TXT[e], dot: TONES[ESTADO_GASTO[e].tone].dot })), valor: estados, onChange: setEstados },
						{ id: "paga", label: "Quién paga", opciones: ["Estudio", "Abogado externo"].map((p) => ({ value: p, label: p })), valor: pagan, onChange: setPagan },
					]}
					onLimpiar={limpiar}
				/>
				<button type="button" className={btn.primary} onClick={() => setEdit(vacio)}>
					<Plus className="size-4" />
					Nuevo gasto
				</button>
			</TabHeader>
			<p className="mb-4 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">Gastos y cédulas que paga el estudio o adelantó el abogado externo. Los del estudio pasan a Contabilidad, que los aprueba y los paga. Lo que paga el cliente directamente no se carga.</p>
			{chips.length > 0 && (
				<div className="mb-4">
					<FiltrosActivos chips={chips} onLimpiar={limpiar} />
				</div>
			)}
			{lista.length === 0 ? (
				<Vacio icon={Receipt} titulo={d.gastos.length ? "No hay gastos con estos filtros." : "Sin gastos cargados"} />
			) : (
				<ul className="flex flex-col gap-2">
					<AnimatePresence initial={false}>
						{lista.map((g) => {
							const e = ESTADO_GASTO[g.estado];
							return (
								<motion.li key={g.id} {...itemAnim} className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-100 p-3 hover:bg-slate-50">
									<div className="min-w-0 flex-1">
										<p className="font-semibold text-slate-900">{g.descripcion || g.categoria || "Sin descripción"}</p>
										<div className="mt-1 flex flex-wrap items-center gap-1.5">
											<Chip tone="slate">{g.categoria}</Chip>
											<Chip tone={e.tone}>{e.texto(g)}</Chip>
											<span className="text-xs text-slate-500">Paga: {g.pagaQuien}</span>
										</div>
									</div>
									<span className="text-base font-bold tabular-nums text-slate-900">{pesos(g.monto)}</span>
									<div className="flex">
										<IconBtn label="Editar gasto" onClick={() => (g.estado === "pagado" ? toast.info("Contabilidad ya pagó este gasto. Para cambiarlo hay que anular antes el pago en la Caja.") : setEdit(g))}>
											<Pencil className="size-4" />
										</IconBtn>
										<IconBtn label="Eliminar gasto" tone="danger" onClick={() => (set((x) => ({ ...x, gastos: x.gastos.filter((y) => y.id !== g.id) })), toast.success("Gasto eliminado"))}>
											<Trash2 className="size-4" />
										</IconBtn>
									</div>
								</motion.li>
							);
						})}
					</AnimatePresence>
				</ul>
			)}
			<Modal
				open={!!edit}
				onClose={() => setEdit(null)}
				title={edit?.id ? "Editar gasto" : "Nuevo gasto"}
				description="Si lo pagó el cliente directamente, no se carga."
				footer={
					<>
						<button type="button" className={btn.secondary} onClick={() => setEdit(null)}>
							Cancelar
						</button>
						<button type="button" className={btn.primary} onClick={guardar}>
							{edit?.id ? "Guardar cambios" : "Agregar gasto"}
						</button>
					</>
				}
			>
				{edit && (
					<>
						<Field label="Descripción">{(id) => <input id={id} className={inputCls} placeholder="Ej: Cédula a la ART, tasa de justicia…" value={edit.descripcion} onChange={(e) => setEdit({ ...edit, descripcion: e.target.value })} />}</Field>
						<div className="grid gap-4 sm:grid-cols-2">
							<Field label="Monto ($)">{(id) => <input id={id} type="number" min={0} className={inputCls} placeholder="0,00" value={edit.monto || ""} onChange={(e) => setEdit({ ...edit, monto: Number(e.target.value) })} />}</Field>
							<Field label="Fecha de pago">{(id) => <input id={id} type="date" className={inputCls} value={edit.fechaPago} onChange={(e) => setEdit({ ...edit, fechaPago: e.target.value })} />}</Field>
							<Field label="Categoría">
								{(id) => (
									<select id={id} className={inputCls} value={edit.categoria} onChange={(e) => setEdit({ ...edit, categoria: e.target.value })}>
										{CATEGORIAS_GASTO.map((c) => (
											<option key={c}>{c}</option>
										))}
									</select>
								)}
							</Field>
							<Field label="¿Quién lo paga?">
								{(id) => (
									<select id={id} className={inputCls} value={edit.pagaQuien} onChange={(e) => setEdit({ ...edit, pagaQuien: e.target.value as Gasto["pagaQuien"] })}>
										<option>Estudio</option>
										<option>Abogado externo</option>
									</select>
								)}
							</Field>
						</div>
						<p className="rounded-2xl bg-slate-50 px-4 py-3 text-xs text-slate-600">
							{edit.pagaQuien === "Estudio"
								? "No descuenta de ninguna caja: queda pendiente en Gastos e Ingresos con esa fecha de pago, y Contabilidad lo aprueba y lo paga desde la caja que corresponda."
								: "Queda a reintegrarle: no sale plata de ninguna caja y se suma a lo que se le cobra al cliente."}
						</p>
					</>
				)}
			</Modal>
		</div>
	);
}
