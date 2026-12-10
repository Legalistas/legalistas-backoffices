"use client";

import { motion } from "framer-motion";
import type React from "react";
import { BarChart3, CheckCircle2, Filter, Megaphone, PieChart, Target, Timer, TrendingUp, Users, XCircle } from "lucide-react";
import { Avatar, Card, CardTitle, Chip, Progress, StatCard, Stagger, Item } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { CANAL_ICON } from "./comun";
import { canal, type Lead, MOTIVOS_PERDIDA, ordenEtapa, SERVICIOS, VENDEDORAS } from "./datos";

const FUNNEL_COLORES = ["from-blue-500 to-blue-600", "from-amber-400 to-amber-500", "from-violet-500 to-violet-600", "from-[#09A4B5] to-[#07808E]", "from-emerald-500 to-emerald-600"];

function Funnel({ leads }: { leads: Lead[] }) {
	const llego = (col: number) => leads.filter((l) => ordenEtapa(l.alcanzo) >= ordenEtapa(col)).length;
	const pasos = [
		{ label: "Nuevas consultas", valor: leads.length },
		{ label: "Reunión coordinada", valor: llego(3) },
		{ label: "En tratamiento", valor: llego(4) },
		{ label: "Reunión poder", valor: llego(6) },
		{ label: "Ganadas (trajo poder)", valor: llego(9) },
	];
	const max = Math.max(1, pasos[0].valor);
	return (
		<Card index={1} className="lg:col-span-2">
			<CardTitle icon={Filter} tone="blue">
				Embudo del período
			</CardTitle>
			<div className="flex flex-col items-center gap-1">
				{pasos.map((paso, i) => {
					const prev = pasos[i - 1];
					return (
						<div key={paso.label} className="flex w-full flex-col items-center">
							{prev && (
								<motion.span
									initial={{ opacity: 0, scale: 0.6 }}
									animate={{ opacity: 1, scale: 1 }}
									transition={{ delay: 0.5 + i * 0.12, type: "spring", stiffness: 300, damping: 18 }}
									className="my-0.5 flex items-center gap-1 text-xs font-semibold text-slate-600"
								>
									<TrendingUp className="size-3.5 text-emerald-600" />
									{prev.valor ? Math.round((paso.valor / prev.valor) * 100) : 0}% pasa
								</motion.span>
							)}
							<motion.div
								initial={{ width: "0%", opacity: 0 }}
								animate={{ width: `${Math.max(34, (paso.valor / max) * 100)}%`, opacity: 1 }}
								transition={{ delay: 0.15 + i * 0.12, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
								className={cn("flex h-11 min-w-0 items-center justify-between gap-2 rounded-2xl bg-gradient-to-r px-4 text-white shadow-md", FUNNEL_COLORES[i])}
							>
								<span className="truncate text-sm font-semibold">{paso.label}</span>
								<span className="text-lg font-bold tabular-nums">{paso.valor}</span>
							</motion.div>
						</div>
					);
				})}
			</div>
		</Card>
	);
}

function Barras({ filas, tone = "teal" }: { filas: { label: string; valor: number; icon?: React.ComponentType<{ className?: string }> }[]; tone?: "teal" | "rose" | "violet" }) {
	const max = Math.max(1, ...filas.map((f) => f.valor));
	const color = tone === "rose" ? "bg-rose-500" : tone === "violet" ? "bg-violet-500" : "bg-gradient-to-r from-[#09A4B5] to-emerald-500";
	return (
		<Stagger as="ul" className="flex flex-col gap-2.5">
			{filas.map((f) => (
				<Item as="li" key={f.label} className="grid grid-cols-[minmax(0,9rem)_1fr_2rem] items-center gap-3 text-sm">
					<span className="flex min-w-0 items-center gap-1.5 truncate text-slate-700">
						{f.icon && <f.icon className="size-4 shrink-0 text-slate-500" />}
						<span className="truncate">{f.label}</span>
					</span>
					<span className="h-2.5 overflow-hidden rounded-full bg-slate-100">
						<motion.span className={cn("block h-full rounded-full", color)} initial={{ width: 0 }} animate={{ width: `${(f.valor / max) * 100}%` }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} />
					</span>
					<span className="text-right font-bold tabular-nums text-slate-900">{f.valor}</span>
				</Item>
			))}
		</Stagger>
	);
}

export function Estadisticas({ leads, periodo }: { leads: Lead[]; periodo: string }) {
	const creadas = leads.length;
	const ganadas = leads.filter((l) => l.status === "WON").length;
	const perdidas = leads.filter((l) => l.status === "LOST").length;
	const conversion = creadas ? Math.round((ganadas / creadas) * 100) : 0;
	const respuesta = creadas ? Math.round(leads.reduce((s, l) => s + l.respuestaMin, 0) / creadas) : 0;

	const porCanal = Object.entries(
		leads.reduce<Record<number, number>>((acc, l) => {
			acc[l.canalId] = (acc[l.canalId] ?? 0) + 1;
			return acc;
		}, {}),
	)
		.map(([id, valor]) => ({ label: canal(Number(id)), valor, icon: CANAL_ICON[Number(id)] }))
		.sort((a, b) => b.valor - a.valor);
	const porServicio = SERVICIOS.map((s) => ({ label: s.label, valor: leads.filter((l) => l.servicioId === s.id).length })).filter((x) => x.valor > 0);
	const motivos = MOTIVOS_PERDIDA.map((m) => ({ label: m.label, valor: leads.filter((l) => l.motivoPerdida === m.value).length }));

	return (
		<div className="flex flex-col gap-4">
			<p className="text-sm text-slate-600">
				Período: <strong className="text-slate-900">{periodo}</strong> · respeta los filtros del tablero.
			</p>
			<div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
				<StatCard index={0} label="Oportunidades Creadas" value={creadas} icon={Target} tone="blue" hint="En el período elegido" />
				<StatCard index={1} label="Oportunidades Ganadas" value={ganadas} icon={CheckCircle2} tone="emerald" hint="Trajeron poder" />
				<StatCard index={2} label="Oportunidades Perdidas" value={perdidas} icon={XCircle} tone="rose" hint="Con motivo cargado" />
				<StatCard index={3} label="Tasa de Conversión" value={conversion} format={(n) => `${n}%`} icon={TrendingUp} tone="violet" hint="Ganadas / creadas" />
			</div>

			<div className="grid gap-4 lg:grid-cols-3">
				<Funnel leads={leads} />
				<Card index={2}>
					<CardTitle icon={Timer} tone="amber">
						Respuesta
					</CardTitle>
					<p className="text-4xl font-bold tracking-tight text-slate-900">
						{respuesta} <span className="text-lg font-semibold text-slate-500">min</span>
					</p>
					<p className="mt-1 text-sm text-slate-600">Tiempo medio hasta el primer contacto.</p>
					<div className="mt-5 flex flex-col gap-2 text-sm">
						{[
							{ label: "Menos de 15 min", n: leads.filter((l) => l.respuestaMin < 15).length, tone: "emerald" as const },
							{ label: "15 a 60 min", n: leads.filter((l) => l.respuestaMin >= 15 && l.respuestaMin <= 60).length, tone: "amber" as const },
							{ label: "Más de 1 hora", n: leads.filter((l) => l.respuestaMin > 60).length, tone: "rose" as const },
						].map((r) => (
							<div key={r.label}>
								<div className="mb-1 flex justify-between text-slate-700">
									<span>{r.label}</span>
									<strong className="tabular-nums">{r.n}</strong>
								</div>
								<Progress value={creadas ? (r.n / creadas) * 100 : 0} tone={r.tone} />
							</div>
						))}
					</div>
				</Card>
			</div>

			<div className="grid gap-4 lg:grid-cols-3">
				<Card index={3}>
					<CardTitle icon={Users} tone="violet">
						Por vendedora
					</CardTitle>
					<ul className="flex flex-col gap-4">
						{VENDEDORAS.map((v) => {
							const suyas = leads.filter((l) => l.vendedorId === v.id);
							const g = suyas.filter((l) => l.status === "WON").length;
							const pct = suyas.length ? Math.round((g / suyas.length) * 100) : 0;
							return (
								<li key={v.id} className="flex items-center gap-3">
									<Avatar name={v.nombre} />
									<div className="min-w-0 flex-1">
										<div className="flex items-baseline justify-between gap-2">
											<p className="truncate text-sm font-semibold text-slate-900">{v.nombre}</p>
											<Chip tone={pct >= 20 ? "emerald" : "amber"}>{pct}%</Chip>
										</div>
										<p className="mb-1.5 text-xs text-slate-600">
											{suyas.length} creadas · {g} ganadas
										</p>
										<Progress value={pct * 2} />
									</div>
								</li>
							);
						})}
					</ul>
				</Card>
				<Card index={4}>
					<CardTitle icon={Megaphone} tone="teal">
						Por canal de ingreso
					</CardTitle>
					<Barras filas={porCanal} />
				</Card>
				<div className="flex flex-col gap-4">
					<Card index={5}>
						<CardTitle icon={PieChart} tone="blue">
							Por servicio
						</CardTitle>
						<Barras filas={porServicio} tone="violet" />
					</Card>
					<Card index={6}>
						<CardTitle icon={BarChart3} tone="rose">
							Motivos de pérdida
						</CardTitle>
						<Barras filas={motivos} tone="rose" />
					</Card>
				</div>
			</div>
		</div>
	);
}
