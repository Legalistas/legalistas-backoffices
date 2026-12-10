"use client";

/**
 * Gráficos simples del rediseño (RR.HH. y KPIs): barras verticales agrupadas o
 * apiladas, con leyenda, tooltip al pasar el mouse y una tabla oculta para
 * lectores de pantalla. Colores de series en orden fijo.
 */
import { motion } from "framer-motion";
import { useState } from "react";
import { cn } from "@/lib/utils";

/** Orden fijo de colores de series (nunca se recicla por posición en un filtro). */
export const SERIES = ["#0A97A8", "#7C5CE0", "#E0A100", "#E0527A", "#3B82F6", "#16A34A", "#94A3B8"] as const;

export interface Serie {
	nombre: string;
	color: string;
	valores: number[];
}

const corto = (n: number) =>
	Math.abs(n) >= 1_000_000 ? `${(n / 1_000_000).toLocaleString("es-AR", { maximumFractionDigits: 1 })} M` : Math.abs(n) >= 1000 ? `${Math.round(n / 1000)} k` : String(n);

export function Leyenda({ series }: { series: { nombre: string; color: string }[] }) {
	if (series.length < 2) return null;
	return (
		<ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-slate-600">
			{series.map((s) => (
				<li key={s.nombre} className="flex items-center gap-1.5">
					<span className="size-2.5 rounded-sm" style={{ background: s.color }} />
					{s.nombre}
				</li>
			))}
		</ul>
	);
}

export function Barras({
	etiquetas,
	series,
	apilado = false,
	formato = (n: number) => n.toLocaleString("es-AR"),
	alto = 200,
	titulo,
}: {
	etiquetas: string[];
	series: Serie[];
	apilado?: boolean;
	formato?: (n: number) => string;
	alto?: number;
	/** Para la tabla accesible. */
	titulo: string;
}) {
	const [hover, setHover] = useState<number | null>(null);
	const totales = etiquetas.map((_, i) => series.reduce((s, x) => s + (x.valores[i] ?? 0), 0));
	const max = Math.max(1, ...(apilado ? totales : series.flatMap((s) => s.valores)));
	const guias = [0, 0.5, 1].map((p) => max * p);

	return (
		<div className="flex flex-col gap-3">
			<Leyenda series={series} />
			<div className="relative flex gap-2" style={{ height: alto }}>
				<div className="flex w-10 shrink-0 flex-col justify-between pb-6 text-right text-[11px] tabular-nums text-slate-400" aria-hidden>
					{[...guias].reverse().map((g) => (
						<span key={g}>{corto(Math.round(g))}</span>
					))}
				</div>
				<div className="relative flex min-w-0 flex-1 flex-col">
					<div className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between" aria-hidden>
						{guias.map((g) => (
							<span key={g} className="border-t border-dashed border-slate-200" />
						))}
					</div>
					<div className="relative flex flex-1 items-end gap-1" aria-hidden>
						{etiquetas.map((et, i) => (
							<div
								key={et}
								className={cn("relative flex h-full flex-1 items-end justify-center rounded-lg transition-colors", hover === i && "bg-slate-100/70")}
								onMouseEnter={() => setHover(i)}
								onMouseLeave={() => setHover(null)}
							>
								{apilado ? (
									<div className="flex w-full max-w-7 flex-col-reverse gap-[2px]" style={{ height: `${(totales[i] / max) * 100}%` }}>
										{series.map((s, k) => {
											const v = s.valores[i] ?? 0;
											if (!v) return null;
											return (
												<motion.span
													key={s.nombre}
													className={cn("block w-full", k === series.length - 1 || series.slice(k + 1).every((x) => !(x.valores[i] ?? 0)) ? "rounded-t" : "")}
													style={{ background: s.color }}
													initial={{ height: 0 }}
													animate={{ height: `${(v / Math.max(1, totales[i])) * 100}%` }}
													transition={{ duration: 0.7, delay: i * 0.03, ease: [0.22, 1, 0.36, 1] }}
												/>
											);
										})}
									</div>
								) : (
									<div className="flex h-full w-full items-end justify-center gap-[2px]">
										{series.map((s) => (
											<motion.span
												key={s.nombre}
												className="block w-full max-w-4 rounded-t"
												style={{ background: s.color }}
												initial={{ height: 0 }}
												animate={{ height: `${((s.valores[i] ?? 0) / max) * 100}%` }}
												transition={{ duration: 0.7, delay: i * 0.03, ease: [0.22, 1, 0.36, 1] }}
											/>
										))}
									</div>
								)}
								{hover === i && (
									<div className="pointer-events-none absolute bottom-full z-10 mb-1 min-w-36 rounded-xl bg-[#0E2733] px-3 py-2 text-xs text-white shadow-xl">
										<p className="mb-1 font-semibold">{et}</p>
										{series.map((s) => (
											<p key={s.nombre} className="flex items-center justify-between gap-3">
												<span className="flex items-center gap-1.5">
													<span className="size-2 rounded-sm" style={{ background: s.color }} />
													{s.nombre}
												</span>
												<span className="tabular-nums">{formato(s.valores[i] ?? 0)}</span>
											</p>
										))}
										{apilado && series.length > 1 && (
											<p className="mt-1 flex justify-between border-t border-white/20 pt-1 font-semibold">
												<span>Total</span>
												<span className="tabular-nums">{formato(totales[i])}</span>
											</p>
										)}
									</div>
								)}
							</div>
						))}
					</div>
					<div className="flex h-6 gap-1 pt-1.5" aria-hidden>
						{etiquetas.map((et) => (
							<span key={et} className="flex-1 truncate text-center text-[11px] text-slate-500">
								{et}
							</span>
						))}
					</div>
				</div>
			</div>
			<table className="sr-only">
				<caption>{titulo}</caption>
				<thead>
					<tr>
						<th scope="col">Período</th>
						{series.map((s) => (
							<th key={s.nombre} scope="col">
								{s.nombre}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{etiquetas.map((et, i) => (
						<tr key={et}>
							<th scope="row">{et}</th>
							{series.map((s) => (
								<td key={s.nombre}>{formato(s.valores[i] ?? 0)}</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}

/** Barras horizontales (una serie), para rankings o distribuciones. */
export function BarrasH({ filas, color = SERIES[0], formato = (n: number) => n.toLocaleString("es-AR") }: { filas: { label: string; valor: number }[]; color?: string; formato?: (n: number) => string }) {
	const max = Math.max(1, ...filas.map((f) => f.valor));
	return (
		<ul className="flex flex-col gap-2.5">
			{filas.map((f, i) => (
				<li key={f.label} className="grid grid-cols-[minmax(90px,140px)_1fr_auto] items-center gap-3 text-sm">
					<span className="truncate text-slate-600">{f.label}</span>
					<span className="h-3 overflow-hidden rounded-r bg-slate-100">
						<motion.span
							className="block h-full rounded-r"
							style={{ background: color }}
							initial={{ width: 0 }}
							animate={{ width: `${(f.valor / max) * 100}%` }}
							transition={{ duration: 0.7, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
						/>
					</span>
					<span className="w-16 text-right font-semibold tabular-nums text-slate-800">{formato(f.valor)}</span>
				</li>
			))}
		</ul>
	);
}
