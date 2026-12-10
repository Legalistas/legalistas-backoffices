"use client";

import { motion } from "framer-motion";
import { BarChart3, CheckCircle2, Info, MessagesSquare, Percent, Trophy } from "lucide-react";
import { useMemo, useState } from "react";
import { Segmentado } from "@/components/nuevo/controles";
import { type ColumnaTabla, TablaDatos } from "@/components/nuevo/TablaDatos";
import { Card, CardTitle, EmptyState, StatCard, TONES, type Tone } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { type Cifra, factibilidad, type FilaKpi, type Fuente, FUENTES, KPIS, MESES, pct } from "./datos";

const GRUPOS: { clave: Fuente | "TOTAL"; texto: string; tone: Tone }[] = [
	{ clave: "PAGA", texto: "Pagas", tone: "rose" },
	{ clave: "ORGANICA", texto: "Orgánicas", tone: "teal" },
	{ clave: "APP", texto: "App", tone: "blue" },
	{ clave: "TOTAL", texto: "Total", tone: "slate" },
];

function CeldaCifra({ c, fuerte }: { c: Cifra; fuerte?: boolean }) {
	const f = factibilidad(c);
	return (
		<div className="flex items-center justify-end gap-3 tabular-nums">
			<span className={cn("text-right", fuerte ? "font-bold text-slate-900" : "text-slate-700")}>
				{c.consultas} <span className="text-slate-400">/</span> <span className="text-emerald-700">{c.factibles}</span>
			</span>
			<span className={cn("w-16 rounded-lg px-1.5 py-0.5 text-right text-xs font-semibold", f === null ? "text-slate-400" : f >= 0.35 ? "bg-emerald-50 text-emerald-700" : f >= 0.25 ? "bg-amber-50 text-amber-800" : "bg-rose-50 text-rose-700")}>
				{pct(f)}
			</span>
		</div>
	);
}

export function Kpis() {
	const [anio, setAnio] = useState(2026);
	const filas = useMemo(() => (KPIS[anio] ?? []).filter((f) => f.TOTAL.consultas > 0), [anio]);
	const suma = (k: Fuente | "TOTAL"): Cifra =>
		filas.reduce((a, f) => ({ consultas: a.consultas + f[k].consultas, factibles: a.factibles + f[k].factibles }), { consultas: 0, factibles: 0 });
	const total = suma("TOTAL");
	const porFuente = (["PAGA", "ORGANICA", "APP"] as Fuente[]).map((k) => ({ k, c: suma(k) }));
	const mejor = [...porFuente].sort((a, b) => (factibilidad(b.c) ?? 0) - (factibilidad(a.c) ?? 0))[0];
	const max = Math.max(1, ...filas.map((f) => f.TOTAL.consultas));

	const columnas: ColumnaTabla<FilaKpi>[] = [
		{ id: "mes", label: "Mes", fija: true, orden: (f) => f.mes, render: (f) => <span className="font-semibold text-slate-900">{MESES[f.mes - 1]}</span> },
		...GRUPOS.map(
			(g): ColumnaTabla<FilaKpi> => ({
				id: g.clave,
				label: `${g.texto} · consultas / factibles / %`,
				align: "right",
				orden: (f) => factibilidad(f[g.clave]) ?? -1,
				className: "whitespace-nowrap",
				render: (f) => <CeldaCifra c={f[g.clave]} fuerte={g.clave === "TOTAL"} />,
			}),
		),
	];

	return (
		<div className="flex flex-col gap-5">
			<div className="flex flex-wrap items-center gap-3">
				<Segmentado label="Año" value={anio} onChange={setAnio} options={[2026, 2025].map((a) => ({ value: a, label: String(a) }))} />
				<p className="flex items-center gap-1.5 text-sm text-slate-600">
					<Info className="size-4 shrink-0 text-slate-400" />
					Consulta = cada conversación nueva o “Nuevo accidente” de la app. Factible = llegó al embudo.
				</p>
			</div>

			{filas.length === 0 ? (
				<EmptyState text={`Todavía no hay consultas en ${anio}.`} icon={BarChart3} />
			) : (
				<>
					<div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
						<StatCard key={`c${anio}`} label={`Consultas en ${anio}`} value={total.consultas} icon={MessagesSquare} tone="violet" index={0} />
						<StatCard key={`f${anio}`} label="Factibles (llegaron al embudo)" value={total.factibles} icon={CheckCircle2} tone="emerald" index={1} />
						<StatCard
							key={`p${anio}`}
							label="Factibilidad del año"
							value={Math.round((factibilidad(total) ?? 0) * 1000)}
							format={(n) => pct(n / 1000)}
							icon={Percent}
							tone="teal"
							index={2}
						/>
						<StatCard
							key={`m${anio}`}
							label={`Mejor fuente: ${FUENTES[mejor.k].texto}`}
							value={Math.round((factibilidad(mejor.c) ?? 0) * 1000)}
							format={(n) => pct(n / 1000)}
							icon={Trophy}
							tone="amber"
							index={3}
							hint={`${mejor.c.factibles} de ${mejor.c.consultas} consultas`}
						/>
					</div>

					<div className="grid gap-4 lg:grid-cols-[1fr_320px]">
						<Card index={4}>
							<CardTitle icon={BarChart3} tone="violet">
								Consultas y factibles por mes
							</CardTitle>
							<div className="flex h-56 items-end gap-2 sm:gap-3">
								{filas.map((f, i) => (
									<div key={f.mes} className="group relative flex h-full flex-1 flex-col items-center justify-end gap-1.5">
										<span className="pointer-events-none absolute -top-1 z-10 -translate-y-full whitespace-nowrap rounded-lg bg-slate-900 px-2 py-1 text-[11px] font-semibold text-white opacity-0 transition group-hover:opacity-100">
											{f.TOTAL.consultas} consultas · {f.TOTAL.factibles} factibles
										</span>
										<div className="relative flex w-full max-w-10 flex-1 items-end">
											<motion.div
												initial={{ height: 0 }}
												animate={{ height: `${(f.TOTAL.consultas / max) * 100}%` }}
												transition={{ delay: i * 0.04, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
												className="relative w-full overflow-hidden rounded-t-xl bg-violet-200 group-hover:bg-violet-300"
											>
												<motion.div
													initial={{ height: 0 }}
													animate={{ height: `${(f.TOTAL.factibles / f.TOTAL.consultas) * 100}%` }}
													transition={{ delay: 0.3 + i * 0.04, duration: 0.6 }}
													className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-emerald-600 to-emerald-400"
												/>
											</motion.div>
										</div>
										<span className="text-xs font-semibold text-slate-500">{MESES[f.mes - 1]}</span>
									</div>
								))}
							</div>
							<div className="mt-3 flex gap-4 text-xs text-slate-600">
								<span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-violet-200" /> Consultas</span>
								<span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-emerald-500" /> Factibles</span>
							</div>
						</Card>
						<Card index={5}>
							<CardTitle icon={Percent} tone="teal">
								Factibilidad por fuente
							</CardTitle>
							<ul className="grid gap-4">
								{porFuente.map(({ k, c }, i) => {
									const v = factibilidad(c) ?? 0;
									return (
										<li key={k}>
											<div className="mb-1.5 flex items-baseline justify-between text-sm">
												<span className="flex items-center gap-2 font-semibold text-slate-800">
													<span className={cn("size-2.5 rounded-full", TONES[FUENTES[k].tone].dot)} />
													{FUENTES[k].texto}
												</span>
												<span className="tabular-nums text-slate-600">
													<b className="text-slate-900">{pct(v)}</b> · {c.factibles}/{c.consultas}
												</span>
											</div>
											<div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
												<motion.div
													initial={{ width: 0 }}
													animate={{ width: `${v * 100}%` }}
													transition={{ delay: 0.2 + i * 0.1, duration: 0.7 }}
													className={cn("h-full rounded-full", TONES[FUENTES[k].tone].dot)}
												/>
											</div>
										</li>
									);
								})}
							</ul>
						</Card>
					</div>

					<TablaDatos
						id="diseno-potenciales-kpis"
						titulo={<h3 className="text-base font-bold text-slate-900">Detalle por mes</h3>}
						columnas={columnas}
						filas={filas}
						clave={(f) => f.mes}
						paginar={false}
					/>
				</>
			)}
		</div>
	);
}
