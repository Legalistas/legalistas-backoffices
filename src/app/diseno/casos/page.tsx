"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Archive, ArchiveRestore, BarChart3, CheckCircle2, FileDown, Layers, Plus, Scale, Sparkles, Trash2, Undo2, UserCheck, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { btn, Drawer, PageHeader, TONES, Tabs } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { BarraFiltros } from "./lista/BarraFiltros";
import { useColumnas } from "./lista/columnas";
import { ListaOpciones, Popover } from "./lista/controles";
import { type CasoLista, CASOS_LISTA, ETAPA_ARCHIVADO, ETAPAS_ACTIVAS, etapaDe, fecha, fechaHora, RESPONSABLES, servicioDe } from "./lista/datos-lista";
import { Estadisticas } from "./lista/Estadisticas";
import { aplicarFiltros, chipsActivos, FILTROS_VACIOS, type Filtros, type Pestana, SIN_ASIGNAR } from "./lista/filtros";
import { type Orden, ordenar, TablaCasos } from "./lista/TablaCasos";

type Vista = "casos" | "estadisticas";
type Aviso = { id: number; texto: string; deshacer?: () => void };

const CLAVE_FILTROS = "diseno-casos-filtros";

/** CSV con las mismas columnas que el Excel del gestor real (se abre en Excel). */
function exportarCsv(casos: CasoLista[]) {
	const cab = ["N° Caso", "Título", "Servicio", "Etapa", "Nota", "Abog. Responsable", "Abog. Interno", "Teléfono", "Email", "Fecha de Creación"];
	const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
	const filas = casos.map((c) =>
		[c.numero, c.titulo, servicioDe(c.servicio).label, etapaDe(c.etapa).label, c.nota?.texto ?? "", c.responsable ?? "Sin asignar", c.interno ?? "Sin asignar", c.telefono, c.email, fecha(c.creado)].map(esc).join(";"),
	);
	const blob = new Blob([`﻿${[cab.map(esc).join(";"), ...filas].join("\r\n")}`], { type: "text/csv;charset=utf-8" });
	const a = document.createElement("a");
	a.href = URL.createObjectURL(blob);
	a.download = `casos_${new Date().toISOString().slice(0, 10)}.csv`;
	a.click();
	URL.revokeObjectURL(a.href);
}

const PREGUNTAS = ["Distribución de casos por materia", "Casos con vencimientos esta semana", "Abogado con más casos activos", "Causas sin eventos cargados"];

function respuesta(p: string, casos: CasoLista[]) {
	const act = casos.filter((c) => c.etapa !== ETAPA_ARCHIVADO);
	if (p === PREGUNTAS[0]) {
		const m: Record<string, number> = {};
		for (const c of act) m[servicioDe(c.servicio).label] = (m[servicioDe(c.servicio).label] ?? 0) + 1;
		return Object.entries(m)
			.sort((a, b) => b[1] - a[1])
			.map(([k, v]) => `• ${k}: ${v} (${Math.round((v / act.length) * 100)}%)`)
			.join("\n");
	}
	if (p === PREGUNTAS[1]) {
		const v = act.filter((c) => c.vence <= 7).sort((a, b) => a.vence - b.vence);
		return `${v.length} casos vencen en los próximos 7 días:\n${v.map((c) => `• ${c.numero} — ${c.cliente}: ${c.venceQue}`).join("\n")}`;
	}
	if (p === PREGUNTAS[2]) {
		const m = RESPONSABLES.map((r) => [r, act.filter((c) => c.responsable === r).length] as const).sort((a, b) => b[1] - a[1]);
		return `${m[0][0]} lleva ${m[0][1]} casos activos. Le siguen ${m[1][0]} (${m[1][1]}) y ${m[2][0]} (${m[2][1]}).`;
	}
	const s = act.filter((c) => c.eventos === 0);
	return `${s.length} causas activas no tienen audiencias, pericias ni reuniones:\n${s.map((c) => `• ${c.numero} — ${c.cliente}`).join("\n")}`;
}

export default function CasosPage() {
	const [vista, setVista] = useState<Vista>("casos");
	const [casos, setCasos] = useState<CasoLista[]>(CASOS_LISTA);
	const [filtros, setFiltrosRaw] = useState<Filtros>(FILTROS_VACIOS);
	const [pestana, setPestanaRaw] = useState<Pestana>("activos");
	const [orden, setOrden] = useState<Orden>(null);
	const [seleccion, setSeleccion] = useState<number[]>([]);
	const [avisos, setAvisos] = useState<Aviso[]>([]);
	const [eliminar, setEliminar] = useState<CasoLista | null>(null);
	const [analista, setAnalista] = useState(false);
	const [pregunta, setPregunta] = useState<string | null>(null);
	const col = useColumnas();

	// Los filtros se recuerdan 24 h, como en el gestor real.
	useEffect(() => {
		try {
			const g = JSON.parse(localStorage.getItem(CLAVE_FILTROS) ?? "null");
			if (g && Date.now() - g.t < 86_400_000) setFiltrosRaw({ ...FILTROS_VACIOS, ...g.f });
		} catch {
			/* nada guardado */
		}
	}, []);
	const setFiltros = (f: Filtros) => {
		setFiltrosRaw(f);
		setSeleccion([]);
		try {
			localStorage.setItem(CLAVE_FILTROS, JSON.stringify({ f, t: Date.now() }));
		} catch {
			/* modo privado */
		}
	};
	const setPestana = (p: Pestana) => {
		setPestanaRaw(p);
		setSeleccion([]);
	};

	const avisar = (texto: string, deshacer?: () => void) => {
		const id = Date.now() + Math.random();
		setAvisos((a) => [...a.slice(-2), { id, texto, deshacer }]);
		setTimeout(() => setAvisos((a) => a.filter((x) => x.id !== id)), 5000);
	};

	const filtrados = useMemo(() => ordenar(aplicarFiltros(casos, filtros, pestana), orden), [casos, filtros, pestana, orden]);
	const cuenta = useMemo(
		() => ({
			activos: aplicarFiltros(casos, filtros, "activos").length,
			archivados: aplicarFiltros(casos, filtros, "archivados").length,
		}),
		[casos, filtros],
	);
	const conteos = useMemo(() => {
		const base = casos.filter((c) => (pestana === "archivados" ? c.etapa === ETAPA_ARCHIVADO : c.etapa !== ETAPA_ARCHIVADO));
		const resp: Record<string, number> = {};
		const int: Record<string, number> = {};
		for (const c of base) {
			resp[c.responsable ?? SIN_ASIGNAR] = (resp[c.responsable ?? SIN_ASIGNAR] ?? 0) + 1;
			int[c.interno ?? SIN_ASIGNAR] = (int[c.interno ?? SIN_ASIGNAR] ?? 0) + 1;
		}
		return { resp, int };
	}, [casos, pestana]);
	const hayFiltros = chipsActivos(filtros).length > 0;

	const actualizar = (ids: number[], patch: Partial<CasoLista>) => setCasos((cs) => cs.map((c) => (ids.includes(c.id) ? { ...c, ...patch } : c)));
	const conDeshacer = (ids: number[], patch: Partial<CasoLista>, texto: string) => {
		const antes = casos.filter((c) => ids.includes(c.id));
		actualizar(ids, patch);
		avisar(texto, () => setCasos((cs) => cs.map((c) => antes.find((a) => a.id === c.id) ?? c)));
	};
	const confirmarEliminar = () => {
		if (!eliminar) return;
		const borrado = eliminar;
		const idx = casos.findIndex((c) => c.id === borrado.id);
		setCasos((cs) => cs.filter((c) => c.id !== borrado.id));
		setSeleccion((s) => s.filter((x) => x !== borrado.id));
		setEliminar(null);
		avisar(`Caso ${borrado.numero} eliminado`, () =>
			setCasos((cs) => {
				const n = [...cs];
				n.splice(idx, 0, borrado);
				return n;
			}),
		);
	};

	const sel = seleccion.length;
	const archivados = pestana === "archivados";

	return (
		<div className="flex flex-col gap-6 pb-24">
			<PageHeader
				icon={Scale}
				eyebrow="Legal"
				title="Gestor de casos"
				description={`${cuenta.activos + cuenta.archivados === casos.length ? casos.length : `${cuenta.activos + cuenta.archivados} de ${casos.length}`} casos · ${casos.filter((c) => c.etapa !== ETAPA_ARCHIVADO).length} activos`}
				actions={
					<>
						<button type="button" onClick={() => setAnalista(true)} className={btn.secondary}>
							<BarChart3 className="size-[18px] text-[#07808E]" />
							Analista
							<span className="flex items-center gap-0.5 rounded-full bg-[#E6F5F7] px-1.5 py-0.5 text-[10px] font-bold text-[#065F69]">
								<Sparkles className="size-3" />
								IA
							</span>
						</button>
						<button type="button" onClick={() => avisar("En la demo no se crean casos. En el sistema abre el alta de caso.")} className={btn.primary}>
							<Plus className="size-[18px]" />
							Nuevo caso
						</button>
					</>
				}
			/>

			<Tabs
				value={vista}
				onChange={setVista}
				options={[
					{ value: "casos", label: "Casos", count: filtrados.length },
					{ value: "estadisticas", label: "Estadísticas" },
				]}
			/>

			<AnimatePresence mode="wait" initial={false}>
				{vista === "casos" ? (
					<motion.div key="casos" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.22 }} className="flex flex-col gap-4">
						<BarraFiltros
							filtros={filtros}
							setFiltros={setFiltros}
							pestana={pestana}
							setPestana={setPestana}
							cuenta={cuenta}
							conteos={conteos}
							onExportar={() => {
								exportarCsv(filtrados);
								avisar(`Exportación completada: ${filtrados.length} casos`);
							}}
							columnas={{ ...col, archivados }}
						/>
						<TablaCasos
							casos={filtrados}
							visibles={col.visibles}
							compacta={col.compacta}
							archivados={archivados}
							seleccion={seleccion}
							setSeleccion={setSeleccion}
							orden={orden}
							setOrden={setOrden}
							onUpdate={(id, p) => {
								actualizar([id], p);
								if (p.etapa !== undefined) avisar(`Etapa actualizada: ${etapaDe(p.etapa).label}`);
								if (p.resenaGoogle !== undefined) avisar(p.resenaGoogle ? "Reseña de Google marcada" : "Reseña de Google desmarcada");
							}}
							onEliminar={setEliminar}
							onLimpiar={() => setFiltros({ ...FILTROS_VACIOS })}
							hayFiltros={hayFiltros}
							resetKey={`${JSON.stringify(filtros)}|${pestana}|${orden?.col}${orden?.dir}`}
						/>
					</motion.div>
				) : (
					<motion.div key="estadisticas" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.22 }}>
						<Estadisticas casos={casos} />
					</motion.div>
				)}
			</AnimatePresence>

			{/* Acciones masivas */}
			<AnimatePresence>
				{sel > 0 && vista === "casos" && (
					<motion.div
						role="region"
						aria-label="Acciones sobre los casos seleccionados"
						initial={{ y: 120, opacity: 0 }}
						animate={{ y: 0, opacity: 1 }}
						exit={{ y: 120, opacity: 0 }}
						transition={{ type: "spring", stiffness: 380, damping: 32 }}
						className="fixed inset-x-3 bottom-4 z-40 mx-auto flex max-w-4xl flex-wrap items-center gap-2 rounded-3xl border border-slate-200 bg-white/95 p-2 pl-4 shadow-2xl backdrop-blur"
					>
						<span className="flex items-center gap-2 text-sm font-semibold text-slate-900">
							<motion.span key={sel} initial={{ scale: 0.5 }} animate={{ scale: 1 }} className="flex size-7 items-center justify-center rounded-full bg-[#07808E] text-xs text-white">
								{sel}
							</motion.span>
							{sel === 1 ? "seleccionado" : "seleccionados"}
						</span>
						{sel < filtrados.length && (
							<button type="button" onClick={() => setSeleccion(filtrados.map((c) => c.id))} className="h-10 rounded-xl px-2 text-sm font-semibold text-[#07707C] hover:bg-[#F0FAFB]">
								Seleccionar los {filtrados.length}
							</button>
						)}
						<div className="ml-auto flex flex-wrap items-center gap-1.5">
							<Popover label="Asignar abogado" icon={UserCheck} panelClassName="bottom-full top-auto mb-2 mt-0">
								{(cerrar) => (
									<ListaOpciones
										label="Asignar abogado responsable"
										options={[...RESPONSABLES.map((r) => ({ value: r, label: r })), { value: SIN_ASIGNAR, label: "Quitar asignación" }]}
										value={[]}
										onChange={([v]) => {
											cerrar();
											conDeshacer(seleccion, { responsable: v === SIN_ASIGNAR ? null : v }, v === SIN_ASIGNAR ? `Se quitó el abogado de ${sel} casos` : `${sel} casos asignados a ${v}`);
										}}
									/>
								)}
							</Popover>
							<Popover label="Cambiar etapa" icon={Layers} panelClassName="bottom-full top-auto mb-2 mt-0">
								{(cerrar) => (
									<ListaOpciones
										label="Cambiar etapa"
										options={ETAPAS_ACTIVAS.map((e) => ({ value: e.id, label: e.label, dot: TONES[e.tone].dot }))}
										value={[]}
										onChange={([v]) => {
											cerrar();
											conDeshacer(seleccion, { etapa: v }, `${sel} casos pasaron a ${etapaDe(v).label}`);
										}}
									/>
								)}
							</Popover>
							<button
								type="button"
								onClick={() => {
									exportarCsv(casos.filter((c) => seleccion.includes(c.id)));
									avisar(`Exportación completada: ${sel} casos`);
								}}
								className={cn(btn.secondary, "h-10")}
							>
								<FileDown className="size-4" />
								Exportar
							</button>
							{archivados ? (
								<button
									type="button"
									onClick={() => {
										conDeshacer(seleccion, { etapa: 6 }, `${sel} casos volvieron a Experiencia`);
										setSeleccion([]);
									}}
									className={cn(btn.secondary, "h-10")}
								>
									<ArchiveRestore className="size-4" />
									Desarchivar
								</button>
							) : (
								<button
									type="button"
									onClick={() => {
										conDeshacer(seleccion, { etapa: ETAPA_ARCHIVADO }, `${sel} casos archivados`);
										setSeleccion([]);
									}}
									className={cn(btn.secondary, "h-10 hover:border-rose-200 hover:text-rose-700")}
								>
									<Archive className="size-4" />
									Archivar
								</button>
							)}
							<button type="button" aria-label="Quitar selección" onClick={() => setSeleccion([])} className={btn.icon}>
								<X className="size-5" />
							</button>
						</div>
					</motion.div>
				)}
			</AnimatePresence>

			{/* Avisos */}
			<div aria-live="polite" className={cn("pointer-events-none fixed right-4 z-50 flex flex-col items-end gap-2", sel > 0 ? "bottom-28" : "bottom-4")}>
				<AnimatePresence>
					{avisos.map((a) => (
						<motion.div
							key={a.id}
							layout
							initial={{ opacity: 0, y: 20, scale: 0.95 }}
							animate={{ opacity: 1, y: 0, scale: 1 }}
							exit={{ opacity: 0, x: 40 }}
							className="pointer-events-auto flex items-center gap-3 rounded-2xl bg-slate-900 py-2 pl-4 pr-2 text-sm text-white shadow-xl"
						>
							<CheckCircle2 className="size-4 text-emerald-400" />
							{a.texto}
							{a.deshacer && (
								<button
									type="button"
									onClick={() => {
										a.deshacer?.();
										setAvisos((x) => x.filter((y) => y.id !== a.id));
									}}
									className="inline-flex h-10 items-center gap-1 rounded-xl px-3 font-semibold text-[#7FDCE6] hover:bg-white/10"
								>
									<Undo2 className="size-4" />
									Deshacer
								</button>
							)}
						</motion.div>
					))}
				</AnimatePresence>
			</div>

			{/* Confirmar eliminación */}
			<AnimatePresence>
				{eliminar && (
					<div className="fixed inset-0 z-50 flex items-center justify-center p-4">
						<motion.button type="button" aria-label="Cancelar" className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={() => setEliminar(null)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
						<motion.div
							role="alertdialog"
							aria-modal="true"
							aria-labelledby="eliminar-titulo"
							initial={{ opacity: 0, scale: 0.9, y: 20 }}
							animate={{ opacity: 1, scale: 1, y: 0 }}
							exit={{ opacity: 0, scale: 0.95 }}
							transition={{ type: "spring", stiffness: 380, damping: 28 }}
							className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
						>
							<span className="flex size-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-700">
								<Trash2 className="size-6" />
							</span>
							<h2 id="eliminar-titulo" className="mt-4 text-lg font-bold text-slate-900">
								¿Eliminar el caso {eliminar.numero}?
							</h2>
							<p className="mt-1 text-sm text-slate-600">
								{eliminar.titulo}. Se borra con sus notas y eventos. Si te equivocaste, podés deshacerlo enseguida.
							</p>
							<div className="mt-6 flex justify-end gap-2">
								<button type="button" autoFocus onClick={() => setEliminar(null)} className={btn.secondary}>
									Cancelar
								</button>
								<button type="button" onClick={confirmarEliminar} className="inline-flex h-11 items-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white shadow-lg shadow-rose-600/25 transition hover:bg-rose-700">
									<Trash2 className="size-4" />
									Eliminar
								</button>
							</div>
						</motion.div>
					</div>
				)}
			</AnimatePresence>

			{/* Analista IA (en el sistema: LEXIA Analista) */}
			<Drawer open={analista} onClose={() => setAnalista(false)} title="LEXIA Analista">
				<div className="mb-4 flex items-center justify-between">
					<h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
						<span className="flex size-9 items-center justify-center rounded-xl bg-[#E6F5F7] text-[#07808E]">
							<Sparkles className="size-5" />
						</span>
						LEXIA Analista
					</h2>
					<button type="button" aria-label="Cerrar analista" onClick={() => setAnalista(false)} className={btn.icon}>
						<X className="size-5" />
					</button>
				</div>
				<p className="text-sm text-slate-600">Preguntale sobre los casos del estudio. En la demo responde con los datos de ejemplo.</p>
				<div className="mt-4 flex flex-col gap-2">
					{PREGUNTAS.map((p, i) => (
						<motion.button
							key={p}
							type="button"
							initial={{ opacity: 0, x: 16 }}
							animate={{ opacity: 1, x: 0, transition: { delay: 0.1 + i * 0.05 } }}
							onClick={() => setPregunta(p)}
							className={cn("min-h-11 rounded-2xl border px-4 py-2 text-left text-sm font-semibold transition", pregunta === p ? "border-[#09A4B5] bg-[#F0FAFB] text-[#065F69]" : "border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50")}
						>
							{p}
						</motion.button>
					))}
				</div>
				<AnimatePresence mode="wait">
					{pregunta && (
						<motion.div key={pregunta} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-5 rounded-2xl bg-slate-50 p-4">
							<p className="mb-2 text-xs font-semibold text-[#07707C]">Respuesta · {fechaHora(new Date().toISOString())}</p>
							<p className="whitespace-pre-line text-sm leading-relaxed text-slate-800">{respuesta(pregunta, casos)}</p>
						</motion.div>
					)}
				</AnimatePresence>
			</Drawer>
		</div>
	);
}
