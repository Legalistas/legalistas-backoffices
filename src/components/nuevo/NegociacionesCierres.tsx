"use client";

/**
 * Negociaciones y cierres (panel de Legales). Mismos estados que el
 * backoffice: negociaciones Iniciar / JMP / En curso / Suspenso /
 * Finalizadas / Perdidas, y en cierres el cobro de honorarios
 * (Cobrado, Pendiente, Parcial, Acuerdo en gestión). Datos de ejemplo.
 */
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Building2, Handshake, Scale, TrendingUp } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { type ColumnaTabla, TablaDatos } from "@/components/nuevo/TablaDatos";
import { Avatar, Card, CardTitle, Chip, CountUp, Tabs, type Tone, useTo } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";

const plata = (n: number) =>
	new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(n);
const millones = (n: number) => `$ ${(n / 1_000_000).toLocaleString("es-AR", { maximumFractionDigits: 1 })} M`;

type EstadoNeg = "INICIAR" | "JMP" | "CURSO" | "SUSPENSO" | "FINALIZADAS" | "PERDIDAS";
const ESTADO_NEG: Record<EstadoNeg, { label: string; tone: Tone }> = {
	INICIAR: { label: "Iniciar", tone: "slate" },
	JMP: { label: "JMP", tone: "violet" },
	CURSO: { label: "En curso", tone: "blue" },
	SUSPENSO: { label: "Suspenso", tone: "amber" },
	FINALIZADAS: { label: "Finalizada", tone: "emerald" },
	PERDIDAS: { label: "Perdida", tone: "rose" },
};

const NEGOCIACIONES: {
	id: number;
	casoId: number;
	caso: string;
	aseguradora: string;
	estado: EstadoNeg;
	ofertaAseg: number;
	pedidoNuestro: number;
	diasSinRespuesta: number;
	abogado: string;
}[] = [
	{ id: 1, casoId: 101, caso: "Gómez c/ Aseguradora", aseguradora: "Aseguradora del Litoral", estado: "CURSO", ofertaAseg: 7_800_000, pedidoNuestro: 9_500_000, diasSinRespuesta: 2, abogado: "Dra. Ríos" },
	{ id: 2, casoId: 104, caso: "Ferreyra c/ Aseguradora", aseguradora: "Seguros Centro", estado: "JMP", ofertaAseg: 4_200_000, pedidoNuestro: 6_000_000, diasSinRespuesta: 6, abogado: "Dr. Paz" },
	{ id: 3, casoId: 102, caso: "Suárez c/ ART", aseguradora: "ART Pampeana", estado: "CURSO", ofertaAseg: 5_600_000, pedidoNuestro: 6_100_000, diasSinRespuesta: 1, abogado: "Dr. Paz" },
	{ id: 4, casoId: 103, caso: "Molina c/ Empleador", aseguradora: "Empleador (directo)", estado: "SUSPENSO", ofertaAseg: 2_100_000, pedidoNuestro: 3_800_000, diasSinRespuesta: 12, abogado: "Dra. Ríos" },
	{ id: 5, casoId: 105, caso: "Paredes c/ Transportes del Sur", aseguradora: "Seguros Centro", estado: "INICIAR", ofertaAseg: 0, pedidoNuestro: 8_400_000, diasSinRespuesta: 0, abogado: "Dra. Benítez" },
];

type EstadoCobro = "CHARGED" | "EARRINGS" | "PARTIAL" | "AGREEMENT_IN_MANAGEMENT";
const ESTADO_COBRO: Record<EstadoCobro, { label: string; tone: Tone }> = {
	CHARGED: { label: "Cobrado", tone: "emerald" },
	EARRINGS: { label: "Pendiente", tone: "amber" },
	PARTIAL: { label: "Parcial", tone: "blue" },
	AGREEMENT_IN_MANAGEMENT: { label: "Acuerdo en gestión", tone: "violet" },
};

type Cierre = { id: number; casoId: number; caso: string; fecha: string; tipo: string; capital: number; honorarios: number; cobro: EstadoCobro; abogado: string };
const CIERRES: Cierre[] = [
	{ id: 1, casoId: 106, caso: "Ledesma c/ ART", fecha: "05/12", tipo: "Acuerdo", capital: 6_900_000, honorarios: 1_380_000, cobro: "CHARGED", abogado: "Dr. Acosta" },
	{ id: 2, casoId: 107, caso: "Ortiz c/ Aseguradora", fecha: "02/12", tipo: "Acuerdo", capital: 8_250_000, honorarios: 1_650_000, cobro: "PARTIAL", abogado: "Dra. Ríos" },
	{ id: 3, casoId: 108, caso: "Vega c/ Empleador", fecha: "28/11", tipo: "Sentencia", capital: 12_400_000, honorarios: 2_480_000, cobro: "EARRINGS", abogado: "Dr. Paz" },
	{ id: 4, casoId: 109, caso: "Ramos c/ Aseguradora", fecha: "25/11", tipo: "Acuerdo", capital: 3_700_000, honorarios: 740_000, cobro: "AGREEMENT_IN_MANAGEMENT", abogado: "Dra. Benítez" },
];

const COLUMNAS_CIERRES: ColumnaTabla<Cierre>[] = [
	{
		id: "caso",
		label: "Caso",
		fija: true,
		orden: (c) => c.caso,
		className: "min-w-[220px]",
		render: (c) => (
			<span className="flex items-center gap-3">
				<Avatar name={c.abogado} size="sm" />
				<span className="flex flex-col">
					<span className="font-semibold text-slate-900">{c.caso}</span>
					<span className="text-xs text-slate-500">
						{c.tipo} · {c.abogado}
					</span>
				</span>
			</span>
		),
	},
	{ id: "fecha", label: "Fecha", orden: (c) => c.fecha.split("/").reverse().join(""), className: "whitespace-nowrap", render: (c) => <span className="tabular-nums text-slate-600">{c.fecha}</span> },
	{ id: "tipo", label: "Tipo", oculta: true, orden: (c) => c.tipo, className: "whitespace-nowrap", render: (c) => c.tipo },
	{ id: "abogado", label: "Abogado", oculta: true, orden: (c) => c.abogado, className: "whitespace-nowrap", render: (c) => c.abogado },
	{ id: "capital", label: "Capital", align: "right", orden: (c) => c.capital, className: "whitespace-nowrap", render: (c) => <span className="font-semibold tabular-nums text-slate-900">{plata(c.capital)}</span> },
	{ id: "honorarios", label: "Honorarios", align: "right", orden: (c) => c.honorarios, className: "whitespace-nowrap", render: (c) => <span className="font-semibold tabular-nums text-emerald-700">{plata(c.honorarios)}</span> },
	{ id: "cobro", label: "Cobro", orden: (c) => ESTADO_COBRO[c.cobro].label, className: "whitespace-nowrap", render: (c) => <Chip tone={ESTADO_COBRO[c.cobro].tone}>{ESTADO_COBRO[c.cobro].label}</Chip> },
];

export default function NegociacionesCierres({ index = 0 }: { index?: number }) {
	const to = useTo();
	const [vista, setVista] = useState<"negociaciones" | "cierres">("negociaciones");
	const activas = NEGOCIACIONES.filter((n) => n.estado !== "FINALIZADAS" && n.estado !== "PERDIDAS");
	const enJuego = activas.reduce((a, n) => a + n.ofertaAseg, 0);
	const honorariosMes = CIERRES.reduce((a, c) => a + c.honorarios, 0);
	const porCobrar = CIERRES.filter((c) => c.cobro !== "CHARGED").reduce((a, c) => a + c.honorarios, 0);

	return (
		<Card index={index}>
			<CardTitle
				icon={Handshake}
				tone="violet"
				action={
					<div className="flex flex-wrap items-center gap-2">
						<Tabs
							value={vista}
							onChange={setVista}
							options={[
								{ value: "negociaciones", label: "Negociaciones", count: activas.length },
								{ value: "cierres", label: "Cierres", count: CIERRES.length },
							]}
						/>
					</div>
				}
			>
				Negociaciones y cierres
			</CardTitle>

			{/* Resumen */}
			<div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
				{[
					{ l: "Ofertas en juego", v: enJuego, t: "from-violet-50", I: Scale, c: "text-violet-700" },
					{ l: "Honorarios cerrados del mes", v: honorariosMes, t: "from-emerald-50", I: TrendingUp, c: "text-emerald-700" },
					{ l: "Honorarios por cobrar", v: porCobrar, t: "from-amber-50", I: Building2, c: "text-amber-800" },
				].map((r, i) => (
					<motion.div key={r.l} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.06 }} className={cn("rounded-2xl bg-gradient-to-br to-white p-4 ring-1 ring-slate-100", r.t)}>
						<p className={cn("flex items-center gap-1.5 text-xs font-semibold", r.c)}>
							<r.I className="size-3.5" /> {r.l}
						</p>
						<p className="mt-1 text-2xl font-bold tabular-nums tracking-tight text-slate-900">
							<CountUp value={r.v} format={millones} />
						</p>
					</motion.div>
				))}
			</div>

			<AnimatePresence mode="wait" initial={false}>
				{vista === "negociaciones" ? (
					<motion.ul key="neg" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} transition={{ duration: 0.25 }} className="flex flex-col gap-2">
						{NEGOCIACIONES.map((n, i) => {
							const est = ESTADO_NEG[n.estado];
							const pct = n.pedidoNuestro ? Math.min(100, (n.ofertaAseg / n.pedidoNuestro) * 100) : 0;
							return (
								<motion.li key={n.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
									<Link
										href={to(`/admin/legal-cases/${n.casoId}`)}
										className="group grid grid-cols-1 items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 transition hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-md md:grid-cols-[minmax(0,1.3fr)_minmax(0,1.6fr)_auto]"
									>
										<span className="flex min-w-0 items-center gap-3">
											<Avatar name={n.abogado} size="sm" />
											<span className="flex min-w-0 flex-col">
												<span className="truncate text-sm font-semibold text-slate-900 group-hover:text-violet-800">{n.caso}</span>
												<span className="truncate text-xs text-slate-500">{n.aseguradora}</span>
											</span>
										</span>
										<span className="flex flex-col gap-1">
											{n.ofertaAseg ? (
												<>
													<span className="flex items-center justify-between text-xs text-slate-600">
														<span>
															Ofrecen <strong className="text-slate-900">{plata(n.ofertaAseg)}</strong>
														</span>
														<span>
															Pedimos <strong className="text-slate-900">{plata(n.pedidoNuestro)}</strong>
														</span>
													</span>
													<span className="relative h-2 overflow-hidden rounded-full bg-violet-100" title={`La oferta cubre el ${Math.round(pct)}% de lo pedido`}>
														<motion.span
															className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-violet-500 to-[#09A4B5]"
															initial={{ width: 0 }}
															animate={{ width: `${pct}%` }}
															transition={{ duration: 0.9, delay: 0.1 + i * 0.05, ease: [0.22, 1, 0.36, 1] }}
														/>
													</span>
													<span className="text-[11px] font-semibold text-violet-800">Cubre el {Math.round(pct)}% de lo pedido</span>
												</>
											) : (
												<span className="text-xs text-slate-600">
													Pedimos <strong className="text-slate-900">{plata(n.pedidoNuestro)}</strong> · todavía sin oferta
												</span>
											)}
										</span>
										<span className="flex items-center gap-2 md:justify-end">
											<Chip tone={est.tone}>{est.label}</Chip>
											{n.diasSinRespuesta >= 5 && (
												<Chip tone="rose">
													<motion.span className="size-1.5 rounded-full bg-rose-500" animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.4, repeat: Number.POSITIVE_INFINITY }} />
													{n.diasSinRespuesta} días sin respuesta
												</Chip>
											)}
										</span>
									</Link>
								</motion.li>
							);
						})}
					</motion.ul>
				) : (
					<motion.div key="cie" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.25 }}>
						<TablaDatos id="legales-cierres" columnas={COLUMNAS_CIERRES} filas={CIERRES} clave={(c) => c.id} paginar={false} />
					</motion.div>
				)}
			</AnimatePresence>

			<div className="mt-4 flex flex-wrap justify-end gap-4">
				<Link href={to("/admin/negotiation")} className="inline-flex items-center gap-1 text-sm font-semibold text-[#07707C] hover:text-[#055A63]">
					Ver negociaciones <ArrowRight className="size-3.5" />
				</Link>
				<Link href={to("/admin/closing-manager")} className="inline-flex items-center gap-1 text-sm font-semibold text-[#07707C] hover:text-[#055A63]">
					Gestor de cierres <ArrowRight className="size-3.5" />
				</Link>
			</div>
		</Card>
	);
}
