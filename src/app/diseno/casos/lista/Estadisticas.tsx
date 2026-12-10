"use client";

import { motion } from "framer-motion";
import { CalendarClock, CheckCircle2, CircleSlash, FolderOpen, Layers, PieChart, Scale, Users } from "lucide-react";
import { useState } from "react";
import { Avatar, Card, CardTitle, CountUp, StatCard, type Tone, TONES } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { type CasoLista, ETAPA_ARCHIVADO, ETAPAS_ACTIVAS, RESPONSABLES, SERVICIOS } from "./datos-lista";

const HEX: Record<Tone, string> = {
	teal: "#09A4B5",
	rose: "#F43F5E",
	amber: "#F59E0B",
	violet: "#8B5CF6",
	blue: "#3B82F6",
	emerald: "#10B981",
	slate: "#94A3B8",
};

function Barras({ datos }: { datos: { label: string; valor: number; tone: Tone; avatar?: boolean }[] }) {
	const max = Math.max(1, ...datos.map((d) => d.valor));
	return (
		<ul className="flex flex-col gap-3">
			{datos.map((d, i) => (
				<li key={d.label} className="flex items-center gap-3">
					{d.avatar && <Avatar name={d.label} size="sm" />}
					<span className="w-32 shrink-0 truncate text-sm font-medium text-slate-700">{d.label}</span>
					<div className="relative h-7 flex-1 overflow-hidden rounded-lg bg-slate-100">
						<motion.div
							className="absolute inset-y-0 left-0 rounded-lg"
							style={{ backgroundColor: HEX[d.tone] }}
							initial={{ width: 0 }}
							animate={{ width: `${(d.valor / max) * 100}%` }}
							transition={{ delay: 0.15 + i * 0.06, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
						/>
					</div>
					<span className="w-8 text-right text-sm font-bold tabular-nums text-slate-900">
						<CountUp value={d.valor} />
					</span>
				</li>
			))}
		</ul>
	);
}

function Dona({ datos }: { datos: { label: string; valor: number; tone: Tone }[] }) {
	const [hover, setHover] = useState<string | null>(null);
	const total = datos.reduce((a, d) => a + d.valor, 0) || 1;
	const r = 60;
	const C = 2 * Math.PI * r;
	let acum = 0;
	const activo = datos.find((d) => d.label === hover);
	return (
		<div className="flex flex-col items-center gap-5 sm:flex-row">
			<div className="relative size-48 shrink-0">
				<svg viewBox="0 0 160 160" className="size-full -rotate-90" role="img" aria-label={`Casos por servicio: ${datos.map((d) => `${d.label} ${d.valor}`).join(", ")}`}>
					<circle cx="80" cy="80" r={r} fill="none" stroke="#F1F5F9" strokeWidth="22" />
					{datos.map((d, i) => {
						const frac = d.valor / total;
						const off = acum;
						acum += frac;
						return (
							<motion.circle
								key={d.label}
								cx="80"
								cy="80"
								r={r}
								fill="none"
								stroke={HEX[d.tone]}
								strokeWidth={hover === d.label ? 28 : 22}
								strokeDasharray={`${frac * C} ${C}`}
								initial={{ strokeDashoffset: C, opacity: 0 }}
								animate={{ strokeDashoffset: -off * C, opacity: hover && hover !== d.label ? 0.35 : 1 }}
								transition={{ delay: 0.1 + i * 0.08, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
								onMouseEnter={() => setHover(d.label)}
								onMouseLeave={() => setHover(null)}
							/>
						);
					})}
				</svg>
				<div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
					<span className="text-3xl font-bold tabular-nums text-slate-900">{activo ? activo.valor : <CountUp value={total} />}</span>
					<span className="max-w-24 text-xs font-medium text-slate-600">{activo ? activo.label : "casos"}</span>
				</div>
			</div>
			<ul className="grid w-full grid-cols-1 gap-1">
				{datos.map((d) => (
					<li key={d.label}>
						<button
							type="button"
							onMouseEnter={() => setHover(d.label)}
							onMouseLeave={() => setHover(null)}
							onFocus={() => setHover(d.label)}
							onBlur={() => setHover(null)}
							className={cn("flex h-10 w-full items-center gap-2 rounded-xl px-2 text-left text-sm transition", hover === d.label ? "bg-slate-100" : "hover:bg-slate-50")}
						>
							<span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: HEX[d.tone] }} />
							<span className="flex-1 truncate text-slate-700">{d.label}</span>
							<span className="font-bold tabular-nums text-slate-900">{d.valor}</span>
							<span className="w-10 text-right text-xs tabular-nums text-slate-500">{Math.round((d.valor / total) * 100)}%</span>
						</button>
					</li>
				))}
			</ul>
		</div>
	);
}

export function Estadisticas({ casos }: { casos: CasoLista[] }) {
	const activos = casos.filter((c) => c.etapa !== ETAPA_ARCHIVADO);
	const stats = [
		{ label: "Casos activos", value: activos.length, icon: FolderOpen, tone: "teal" as const },
		{ label: "En etapa judicial", value: activos.filter((c) => c.etapa === 3).length, icon: Scale, tone: "amber" as const },
		{ label: "Vencen esta semana", value: activos.filter((c) => c.vence <= 7).length, icon: CalendarClock, tone: "rose" as const, hint: "Incluye vencidos" },
		{ label: "Sin eventos cargados", value: activos.filter((c) => c.eventos === 0).length, icon: CircleSlash, tone: "violet" as const, hint: "Audiencias, pericias o reuniones" },
		{ label: "Archivados", value: casos.length - activos.length, icon: CheckCircle2, tone: "emerald" as const },
	];

	const porEtapa = ETAPAS_ACTIVAS.map((e) => ({ label: e.label, valor: activos.filter((c) => c.etapa === e.id).length, tone: e.tone }));
	const porServicio = SERVICIOS.map((s, i) => ({
		label: s.label,
		valor: activos.filter((c) => c.servicio === s.id).length,
		tone: (["teal", "blue", "violet", "amber", "rose", "emerald", "slate"] as Tone[])[i % 7],
	}))
		.filter((d) => d.valor > 0)
		.sort((a, b) => b.valor - a.valor);
	const porAbogado = [
		...RESPONSABLES.map((n) => ({ label: n, valor: activos.filter((c) => c.responsable === n).length, tone: "teal" as Tone, avatar: true })),
		{ label: "Sin asignar", valor: activos.filter((c) => !c.responsable).length, tone: "slate" as Tone, avatar: false },
	].sort((a, b) => b.valor - a.valor);

	return (
		<div className="flex flex-col gap-4">
			<div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-5">
				{stats.map((s, i) => (
					<StatCard key={s.label} index={i + 1} {...s} />
				))}
			</div>
			<div className="grid gap-4 lg:grid-cols-2">
				<Card index={2}>
					<CardTitle icon={Layers}>Casos por etapa</CardTitle>
					<Barras datos={porEtapa} />
				</Card>
				<Card index={3}>
					<CardTitle icon={PieChart} tone="violet">
						Casos por servicio
					</CardTitle>
					<Dona datos={porServicio} />
				</Card>
				<Card index={4} className="lg:col-span-2">
					<CardTitle icon={Users} tone="blue" action={<span className={cn("text-xs font-semibold", TONES.slate.text)}>Abogado responsable · casos activos</span>}>
						Casos por abogado
					</CardTitle>
					<Barras datos={porAbogado} />
				</Card>
			</div>
		</div>
	);
}
