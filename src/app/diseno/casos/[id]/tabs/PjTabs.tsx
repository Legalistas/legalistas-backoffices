"use client";

// Pestañas PJ (novedades del SISFE por expediente) y Análisis (informe IA de un PDF) (demo).
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Bell, Brain, FileText, Gavel, Landmark, Loader2, RefreshCw, Scale, UploadCloud, XCircle } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { btn, Chip, TONES, type Tone } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import type { Analisis, NovedadPJ } from "../detalle";
import { fecha, fechaHora, hoyISO, IconBtn, TabHeader, type TabProps, tarjeta, Vacio } from "../piezas";

// ── PJ (SISFE) ─────────────────────────────────────────────────────

const NOV: Record<NovedadPJ["tipo"], { icon: typeof Bell; tone: Tone }> = {
	notificacion: { icon: Bell, tone: "rose" },
	resolucion: { icon: Gavel, tone: "violet" },
	cargo: { icon: FileText, tone: "blue" },
	otro: { icon: Scale, tone: "slate" },
};

export function PjTab({ d }: TabProps) {
	const [sinc, setSinc] = useState(false);
	const conCuij = d.expedientes.filter((e) => e.cuij?.trim());
	if (!conCuij.length)
		return (
			<div className={tarjeta}>
				<TabHeader icon={Landmark} title="PJ — Poder Judicial (SISFE)" />
				<Vacio icon={Landmark} titulo="Sin CUIJ" texto="Ningún expediente de esta causa tiene CUIJ. Cargalo en Expedientes para traer sus novedades del SISFE." />
			</div>
		);
	return (
		<div className="flex flex-col gap-4">
			{conCuij.map((e) => {
				const pj = d.pj[e.id];
				return (
					<div key={e.id} className={tarjeta}>
						<TabHeader icon={Landmark} title={e.titulo} sub={`CUIJ ${e.cuij}${pj ? ` · ${pj.organismo}` : ""} · ${pj ? `Sincronizado el ${fechaHora(pj.sincronizado)}` : "Todavía no sincronizado"}`}>
							<IconBtn label="Sincronizar ahora" onClick={() => (setSinc(true), setTimeout(() => (setSinc(false), toast.success("SISFE sincronizado: sin novedades nuevas")), 1000))}>
								<RefreshCw className={cn("size-4", sinc && "animate-spin")} />
							</IconBtn>
						</TabHeader>
						{!pj ? (
							<p className="flex items-start gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
								<AlertTriangle className="mt-0.5 size-4 shrink-0" />
								Se va a traer en la próxima sincronización. Si el SISFE no está conectado, conectalo en Configuración → Conexiones.
							</p>
						) : pj.novedades.length === 0 ? (
							<p className="text-sm text-slate-600">Sin novedades en el SISFE.</p>
						) : (
							<ul className="flex flex-col gap-2">
								{pj.novedades.map((n, i) => {
									const c = NOV[n.tipo];
									return (
										<motion.li key={n.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className={cn("flex items-start gap-3 rounded-2xl border p-3", n.reciente ? "border-rose-200 bg-rose-50/50" : "border-slate-100")}>
											<span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", TONES[c.tone].soft)}>
												<c.icon className="size-4" />
											</span>
											<div className="min-w-0 flex-1">
												<div className="flex flex-wrap items-center gap-1.5">
													<span className="text-xs font-semibold tabular-nums text-slate-500">{fecha(n.fecha)}</span>
													{n.tipo === "notificacion" && <Chip tone="rose">Notificación</Chip>}
													{n.reciente && (
														<span className="relative inline-flex">
															<span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/40" />
															<Chip tone="emerald">Nueva</Chip>
														</span>
													)}
												</div>
												<p className="mt-1 text-sm text-slate-800">{n.novedad}</p>
											</div>
										</motion.li>
									);
								})}
							</ul>
						)}
					</div>
				);
			})}
		</div>
	);
}

// ── Análisis IA ────────────────────────────────────────────────────

const ESTADO_AN: Record<Analisis["estado"], { label: string; tone: Tone }> = { DONE: { label: "Listo", tone: "emerald" }, RUNNING: { label: "En progreso", tone: "amber" }, FAILED: { label: "Falló", tone: "rose" } };

export function AnalisisTab({ d, set }: TabProps) {
	const [sel, setSel] = useState<number | null>(d.analisis.find((a) => a.estado === "DONE")?.id ?? null);
	const [arr, setArr] = useState(false);
	const input = useRef<HTMLInputElement>(null);
	const a = d.analisis.find((x) => x.id === sel);

	const subir = (nombre: string) => {
		if (!/\.pdf$/i.test(nombre)) return void toast.error("Subí el expediente en PDF");
		const id = Date.now();
		const modelo = d.analisis.find((x) => x.estado === "DONE");
		set((x) => ({ ...x, analisis: [{ id, archivo: nombre, fecha: hoyISO(), estado: "RUNNING" }, ...x.analisis] }));
		setSel(id);
		toast.info("PDF subido. El análisis arranca en unos segundos.");
		setTimeout(() => {
			set((x) => ({ ...x, analisis: x.analisis.map((y) => (y.id === id ? { ...(modelo ?? y), id, archivo: nombre, fecha: y.fecha, estado: "DONE" } : y)) }));
			toast.success("Análisis listo");
		}, 3500);
	};

	return (
		<div className="flex flex-col gap-4">
			<div className={tarjeta}>
				<TabHeader icon={Brain} tone="violet" title="Análisis IA del expediente" sub="Subí el PDF completo del expediente y la IA genera un informe con estado procesal, pruebas, probabilidad de éxito y próximo escrito." />
				<button
					type="button"
					onClick={() => input.current?.click()}
					onDragOver={(e) => (e.preventDefault(), setArr(true))}
					onDragLeave={() => setArr(false)}
					onDrop={(e) => {
						e.preventDefault();
						setArr(false);
						const f = e.dataTransfer.files[0];
						if (f) subir(f.name);
					}}
					className={cn("flex w-full flex-col items-center gap-1 rounded-2xl border-2 border-dashed px-4 py-7 text-sm font-semibold transition", arr ? "border-violet-500 bg-violet-50 text-violet-800" : "border-slate-300 text-slate-600 hover:border-violet-400 hover:text-violet-700")}
				>
					<motion.span animate={{ y: arr ? -5 : 0 }}>
						<UploadCloud className="size-8" />
					</motion.span>
					Arrastrá el PDF del expediente o tocá para elegirlo
				</button>
				<input ref={input} type="file" accept="application/pdf" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => (e.target.files?.[0] ? subir(e.target.files[0].name) : null, (e.target.value = ""))} />
			</div>

			<div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
				<div className={tarjeta}>
					<TabHeader icon={FileText} tone="slate" title="Análisis previos">
						<IconBtn label="Refrescar" onClick={() => toast.info("Lista actualizada")}>
							<RefreshCw className="size-4" />
						</IconBtn>
					</TabHeader>
					<ul className="flex flex-col gap-1">
						<AnimatePresence initial={false}>
							{d.analisis.map((x) => (
								<motion.li key={x.id} layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
									<button type="button" onClick={() => setSel(x.id)} className={cn("relative w-full rounded-2xl p-3 text-left", sel !== x.id && "hover:bg-slate-50")}>
										{sel === x.id && <motion.span layoutId="an-sel" className="absolute inset-0 rounded-2xl bg-violet-50 ring-1 ring-violet-200" />}
										<span className="relative block truncate text-sm font-semibold text-slate-900">{x.archivo}</span>
										<span className="relative mt-1 flex items-center justify-between gap-2 text-xs text-slate-500">
											{fechaHora(x.fecha)}
											<Chip tone={ESTADO_AN[x.estado].tone}>{ESTADO_AN[x.estado].label}</Chip>
										</span>
									</button>
								</motion.li>
							))}
						</AnimatePresence>
					</ul>
				</div>

				<div className={tarjeta}>
					<AnimatePresence mode="wait">
						<motion.div key={`${a?.id}-${a?.estado}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
							{!a ? (
								<Vacio icon={Brain} titulo="Elegí un análisis" texto="Seleccioná un análisis de la lista para ver el informe, o subí un PDF nuevo arriba." />
							) : a.estado === "RUNNING" ? (
								<div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-slate-600">
									<Loader2 className="size-8 animate-spin text-violet-600" />
									<p className="font-semibold text-slate-800">Análisis en progreso</p>
									<p>Se actualiza automáticamente cada 20 s.</p>
								</div>
							) : a.estado === "FAILED" ? (
								<div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-slate-600">
									<XCircle className="size-8 text-rose-600" />
									<p className="font-semibold text-slate-800">Este análisis falló</p>
									<p>Probá subir el PDF de nuevo.</p>
									<button type="button" className={btn.secondary} onClick={() => subir(a.archivo)}>
										Reintentar
									</button>
								</div>
							) : (
								<Informe a={a} />
							)}
						</motion.div>
					</AnimatePresence>
				</div>
			</div>
		</div>
	);
}

function Informe({ a }: { a: Analisis }) {
	const p = a.probabilidad ?? 0;
	const tono = p >= 65 ? "#059669" : p >= 40 ? "#D97706" : "#E11D48";
	return (
		<div className="flex flex-col gap-5">
			<div className="flex flex-wrap items-center gap-5">
				<div className="relative size-28">
					<svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
						<circle cx="50" cy="50" r="42" fill="none" stroke="#E2E8F0" strokeWidth="10" />
						<motion.circle cx="50" cy="50" r="42" fill="none" stroke={tono} strokeWidth="10" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: p / 100 }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }} />
					</svg>
					<span className="absolute inset-0 flex flex-col items-center justify-center">
						<span className="text-2xl font-bold tabular-nums text-slate-900">{p}%</span>
						<span className="text-[11px] font-medium text-slate-500">éxito</span>
					</span>
				</div>
				<div className="min-w-0 flex-1">
					<p className="text-xs font-semibold uppercase tracking-wide text-violet-700">Estado procesal</p>
					<p className="mt-1 text-sm leading-relaxed text-slate-800">{a.estadoProcesal}</p>
				</div>
			</div>
			<div>
				<p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Pruebas</p>
				<ul className="mt-2 flex flex-col gap-1.5">
					{a.pruebas?.map((x) => (
						<li key={x} className="flex gap-2 text-sm text-slate-800">
							<span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-violet-500" />
							{x}
						</li>
					))}
				</ul>
			</div>
			<div className="rounded-2xl bg-[#E6F5F7] px-4 py-3">
				<p className="text-xs font-semibold uppercase tracking-wide text-[#065F69]">Próximo escrito sugerido</p>
				<p className="mt-1 text-sm font-medium text-slate-900">{a.proximoEscrito}</p>
			</div>
			{a.riesgos?.length ? (
				<div className="rounded-2xl bg-amber-50 px-4 py-3">
					<p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-900">
						<AlertTriangle className="size-3.5" />
						Riesgos
					</p>
					<ul className="mt-1 list-disc pl-5 text-sm text-slate-800">
						{a.riesgos.map((r) => (
							<li key={r}>{r}</li>
						))}
					</ul>
				</div>
			) : null}
		</div>
	);
}
