"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Bot, FlaskConical } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { btn, Chip, PageHeader, Tabs } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { Bandeja } from "./bandeja";
import { Configuracion } from "./configuracion";
import { ABIERTAS, CONFIG, type Config, POTENCIALES, type Potencial } from "./datos";
import { Kpis } from "./kpis";

type Tab = "bandeja" | "kpis" | "configuracion";

// Módulo Potenciales: consultas nuevas del bot de WhatsApp y de la app (datos de ejemplo).
export default function PotencialesPage() {
	const [tab, setTab] = useState<Tab>("bandeja");
	const [filas, setFilas] = useState<Potencial[]>(POTENCIALES);
	const [config, setConfig] = useState<Config>(CONFIG);
	const abiertas = filas.filter((p) => ABIERTAS.includes(p.estado)).length;

	return (
		<div className="flex flex-col gap-6">
			<PageHeader
				eyebrow="Comercial"
				title="Potenciales"
				icon={Bot}
				tone="violet"
				description="Consultas nuevas por WhatsApp (las atiende el bot) y por la app. Las factibles pasan solas al embudo; las dudosas esperan a una vendedora."
				actions={
					<>
						<Chip tone={config.bot.activo ? "emerald" : "slate"} className="h-9 px-3">
							<span className={cn("size-2 rounded-full", config.bot.activo ? "animate-pulse bg-emerald-500" : "bg-slate-400")} />
							{config.bot.activo ? "Bot prendido" : "Bot apagado"}
						</Chip>
						<Link href="/diseno/pruebas-bot" className={btn.secondary}>
							<FlaskConical className="size-4" /> Probar el bot
						</Link>
					</>
				}
			/>
			<div className="flex flex-wrap items-center justify-between gap-3">
				<Tabs
					value={tab}
					onChange={setTab}
					options={[
						{ value: "bandeja", label: "Bandeja", count: abiertas },
						{ value: "kpis", label: "KPIs" },
						{ value: "configuracion", label: "Configuración del bot" },
					]}
				/>
				{tab === "bandeja" && (
					<span className="flex items-center gap-2 text-xs font-medium text-slate-500">
						<span className="relative flex size-2">
							<span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
							<span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
						</span>
						Se actualiza sola cada 30 segundos
					</span>
				)}
			</div>
			<AnimatePresence mode="wait">
				<motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
					{tab === "bandeja" && <Bandeja filas={filas} setFilas={setFilas} />}
					{tab === "kpis" && <Kpis />}
					{tab === "configuracion" && <Configuracion config={config} setConfig={setConfig} />}
				</motion.div>
			</AnimatePresence>
		</div>
	);
}
