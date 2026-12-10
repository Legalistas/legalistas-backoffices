"use client";

import { motion } from "framer-motion";
import { ArrowUpRight, Briefcase, Calculator, Car, HardHat, LineChart, TriangleAlert } from "lucide-react";
import Link from "next/link";
import type React from "react";
import { HeroDecor, type Tone, TONES } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { ars, MESES, RIPTES } from "./datos";

const ultimo = RIPTES[RIPTES.length - 1];
const faltantes = MESES.slice(MESES.indexOf(ultimo.month as (typeof MESES)[number]) + 1);

const CALCULADORAS: {
	href: string;
	titulo: string;
	sub: string;
	texto: string;
	icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
	tone: Tone;
	pasos: string[];
}[] = [
	{
		href: "/diseno/calculadoras/lrt",
		titulo: "LRT",
		sub: "Accidentes de trabajo",
		texto: "IBM actualizado por RIPTE (DNU 669/19), fórmula del art. 14, 20 % adicional, piso mínimo e intereses.",
		icon: HardHat,
		tone: "teal",
		pasos: ["Parámetros", "Remuneraciones", "Resultado"],
	},
	{
		href: "/diseno/calculadoras/transito",
		titulo: "Accidentes de tránsito",
		sub: "Daños y perjuicios",
		texto: "Incapacidad sobreviniente por Vuotto, Méndez o Las Heras-Requena, rubros indemnizatorios e intereses.",
		icon: Car,
		tone: "violet",
		pasos: ["Parámetros", "Rubros", "Resultado"],
	},
	{
		href: "/diseno/calculadoras/despidos",
		titulo: "Despidos",
		sub: "Liquidación final e indemnización",
		texto: "Antigüedad, preaviso, integración, art. 245 con tope CCT, multas de las leyes 25.323 y art. 80 LCT.",
		icon: Briefcase,
		tone: "amber",
		pasos: ["Parámetros", "Rubros", "Resultado"],
	},
	{
		href: "/diseno/calculadoras/ripte",
		titulo: "RIPTE",
		sub: "Índice que usa la LRT",
		texto: "Valores mensuales y variaciones porcentuales. Cargá el del mes cuando sale publicado.",
		icon: LineChart,
		tone: "blue",
		pasos: ["Valores mensuales", "Variaciones %"],
	},
];

export default function CalculadorasPage() {
	return (
		<div className="flex flex-col gap-6">
			<motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B6E7A] to-[#07505A] p-6 text-white shadow-lg shadow-[#07808E]/20 md:p-8">
				<HeroDecor icon={Calculator} />
				<span aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-1/3 size-64 rounded-full bg-[#09A4B5]/40 blur-3xl" />
				<div className="relative max-w-2xl">
					<p className="text-sm font-semibold text-[#BFEFF4]">Herramientas</p>
					<h1 className="mt-1 text-3xl font-bold tracking-tight md:text-4xl">Calculadoras</h1>
					<p className="mt-2 text-[15px] text-white/80">Liquidá un caso en minutos. Podés vincular la causa para traer fecha del accidente, edad e incapacidad del expediente.</p>
					<div className="mt-5 flex flex-wrap gap-2">
						<span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-sm font-medium backdrop-blur">
							<LineChart className="size-4" />
							Último RIPTE: {ultimo.month} {ultimo.year} · {ars(Number(ultimo.value))}
						</span>
						{faltantes.length > 0 && (
							<Link href="/diseno/calculadoras/ripte" className="inline-flex items-center gap-2 rounded-full bg-amber-400/90 px-3 py-1.5 text-sm font-semibold text-amber-950 transition hover:bg-amber-300">
								<TriangleAlert className="size-4" />
								Faltan {faltantes.length} meses de {ultimo.year}
							</Link>
						)}
					</div>
				</div>
			</motion.section>

			<div className="grid gap-4 md:grid-cols-2">
				{CALCULADORAS.map((c, i) => (
					<motion.div key={c.href} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 + i * 0.06, duration: 0.4 }} whileHover={{ y: -4 }}>
						<Link
							href={c.href}
							className={cn(
								"group relative flex h-full flex-col gap-4 overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-br p-6 shadow-[0_1px_2px_rgba(16,41,58,0.04),0_8px_24px_-12px_rgba(16,41,58,0.12)] transition-shadow hover:shadow-xl",
								TONES[c.tone].card,
							)}
						>
							<div className="flex items-start justify-between gap-3">
								<span className={cn("flex size-14 items-center justify-center rounded-2xl shadow-sm transition group-hover:rotate-[-6deg] group-hover:scale-105", TONES[c.tone].tile)}>
									<c.icon className="size-7" strokeWidth={1.8} />
								</span>
								<ArrowUpRight className="size-5 text-slate-400 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-slate-700" />
							</div>
							<div>
								<p className={cn("text-sm font-semibold", TONES[c.tone].text)}>{c.sub}</p>
								<h2 className="text-xl font-bold tracking-tight text-slate-900">{c.titulo}</h2>
								<p className="mt-1.5 text-sm leading-relaxed text-slate-600">{c.texto}</p>
							</div>
							<ol className="mt-auto flex flex-wrap items-center gap-1.5">
								{c.pasos.map((p, n) => (
									<li key={p} className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-xs font-semibold text-slate-600 ring-1 ring-inset ring-slate-200">
										<span className={cn("flex size-4 items-center justify-center rounded-full text-[10px] text-white", TONES[c.tone].dot)}>{n + 1}</span>
										{p}
									</li>
								))}
							</ol>
						</Link>
					</motion.div>
				))}
			</div>
		</div>
	);
}
