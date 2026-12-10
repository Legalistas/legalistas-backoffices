"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Bot, CalendarOff, Plus, Ruler, Save, Stethoscope, Trash2, UserRound } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { toast } from "sonner";
import { inputCls, Switch } from "@/components/nuevo/controles";
import { btn, Card, CardTitle, Chip, WhatsAppIcon } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { type Config, type Resultado, RESULTADOS, VENDEDORAS } from "./datos";

function Campo({ label, ayuda, children, className }: { label: string; ayuda?: React.ReactNode; children: React.ReactNode; className?: string }) {
	return (
		<label className={cn("grid gap-1.5", className)}>
			<span className="text-sm font-semibold text-slate-700">{label}</span>
			{children}
			{ayuda && <span className="text-xs text-slate-500">{ayuda}</span>}
		</label>
	);
}

const textareaCls = cn(inputCls, "h-auto min-h-24 resize-y py-2.5 leading-relaxed");

export function Configuracion({ config, setConfig }: { config: Config; setConfig: (c: Config) => void }) {
	const [cambios, setCambios] = useState(false);
	const cambiar = (nueva: Config) => {
		setConfig(nueva);
		setCambios(true);
	};
	const bot = (c: Partial<Config["bot"]>) => cambiar({ ...config, bot: { ...config.bot, ...c } });
	const receso = (c: Partial<Config["bot"]["receso"]>) => bot({ receso: { ...config.bot.receso, ...c } });
	const guardar = () => {
		setCambios(false);
		toast.success("Configuración guardada. El bot la usa desde su próxima respuesta.");
	};

	const texto = (label: string, valor: string, al: (v: string) => void, ayuda?: string) => (
		<Campo label={label} ayuda={ayuda}>
			<textarea rows={4} value={valor} onChange={(e) => al(e.target.value)} className={textareaCls} />
		</Campo>
	);
	const numero = (label: string, valor: number, al: (v: number) => void) => (
		<Campo label={label}>
			<input type="number" min={1} value={valor} onChange={(e) => al(Number(e.target.value))} className={cn(inputCls, "tabular-nums")} />
		</Campo>
	);

	return (
		<div className="flex max-w-4xl flex-col gap-5">
			<motion.div
				layout
				className={cn(
					"sticky top-20 z-20 flex flex-wrap items-center justify-between gap-3 rounded-3xl border p-4 shadow-sm backdrop-blur transition-colors",
					config.bot.activo ? "border-emerald-200 bg-emerald-50/90" : "border-slate-200 bg-white/90",
				)}
			>
				<div className="flex min-w-0 flex-1 items-center gap-3">
					<span className={cn("relative flex size-12 shrink-0 items-center justify-center rounded-2xl", config.bot.activo ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-500")}>
						<Bot className="size-6" />
						{config.bot.activo && <span className="absolute -right-0.5 -top-0.5 size-3 animate-ping rounded-full bg-emerald-400" />}
					</span>
					<div className="min-w-[220px] flex-1">
						<Switch
							checked={config.bot.activo}
							onChange={(activo) => bot({ activo })}
							label={<span className="text-base font-bold">{config.bot.activo ? "El bot está prendido" : "El bot está apagado"}</span>}
							description="Prendido, responde a los números que escriben por primera vez y no están en la base. Apagado, WhatsApp funciona como siempre."
						/>
					</div>
				</div>
				<div className="flex items-center gap-2">
					<AnimatePresence>
						{cambios && (
							<motion.span initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
								<Chip tone="amber">Cambios sin guardar</Chip>
							</motion.span>
						)}
					</AnimatePresence>
					<button type="button" onClick={guardar} disabled={!cambios} className={cn(btn.primary, "disabled:pointer-events-none disabled:opacity-50")}>
						<Save className="size-4" /> Guardar cambios
					</button>
				</div>
			</motion.div>

			<Card index={1}>
				<CardTitle icon={UserRound} tone="violet">
					Quién atiende
				</CardTitle>
				<div className="grid gap-4 md:grid-cols-2">
					<Campo label="Se presenta como">
						<input value={config.bot.presentaComo} onChange={(e) => bot({ presentaComo: e.target.value })} className={inputCls} />
					</Campo>
					<Campo label="Las factibles van a">
						<select value={config.vendedoraId ?? ""} onChange={(e) => cambiar({ ...config, vendedoraId: Number(e.target.value) })} className={inputCls}>
							<option value="" disabled>
								Elegí la vendedora
							</option>
							{VENDEDORAS.map((v) => (
								<option key={v.id} value={v.id}>
									{v.name}
								</option>
							))}
						</select>
					</Campo>
				</div>
			</Card>

			<Card index={2} className={cn(config.bot.receso.activo && "ring-2 ring-amber-300")}>
				<CardTitle icon={CalendarOff} tone="amber">
					Modo receso
				</CardTitle>
				<Switch checked={config.bot.receso.activo} onChange={(activo) => receso({ activo })} label="Modo receso: el mensaje de derivación avisa cuándo volvemos" />
				<div className="mt-3 grid gap-4 md:grid-cols-2">
					<Campo label="Fecha de regreso">
						<input placeholder="11/01" value={config.bot.receso.fechaRegreso} onChange={(e) => receso({ fechaRegreso: e.target.value })} className={inputCls} />
					</Campo>
					<Campo label="Texto del receso" ayuda="{fecha} = la fecha de regreso.">
						<input value={config.bot.receso.texto} onChange={(e) => receso({ texto: e.target.value })} className={inputCls} />
					</Campo>
				</div>
			</Card>

			<Card index={3}>
				<CardTitle icon={WhatsAppIcon} tone="emerald">
					Mensajes de WhatsApp
				</CardTitle>
				<div className="grid gap-4">
					{texto("Bienvenida (primer mensaje)", config.bot.bienvenida, (v) => bot({ bienvenida: v }), "{presentaComo} = el nombre de arriba.")}
					{texto(
						"Derivación al CRM (factibles)",
						config.bot.derivacion,
						(v) => bot({ derivacion: v }),
						"{nombre} = su nombre; {receso} = el texto del receso si está activo; {android} y {ios} = los links de la app.",
					)}
					{texto("Descarte (no factibles, también en la app)", config.mensajes.noFactible, (v) => cambiar({ ...config, mensajes: { ...config.mensajes, noFactible: v } }))}
					{texto("Fuera de alcance (otros temas)", config.bot.fueraDeAlcance, (v) => bot({ fueraDeAlcance: v }))}
					{texto("Dudosas", config.bot.dudosa, (v) => bot({ dudosa: v }), "Vacío = no se le manda nada: la ve una vendedora.")}
				</div>
			</Card>

			<Card index={4}>
				<CardTitle icon={Ruler} tone="blue">
					Plazos y montos
				</CardTitle>
				<div className="grid gap-4 md:grid-cols-3">
					{numero("Plazo ART y enfermedad (años)", config.plazoArtAnios, (v) => cambiar({ ...config, plazoArtAnios: v }))}
					{numero("Plazo tránsito (años)", config.plazoTransitoAnios, (v) => cambiar({ ...config, plazoTransitoAnios: v }))}
					{numero("Monto de daños materiales ($)", config.montoDanos, (v) => cambiar({ ...config, montoDanos: v }))}
				</div>
			</Card>

			<Card index={5}>
				<CardTitle icon={Stethoscope} tone="rose">
					Patologías (enfermedades profesionales)
				</CardTitle>
				<ul className="grid gap-2">
					<AnimatePresence initial={false}>
						{config.patologias.map((p, i) => (
							<motion.li
								key={p.id}
								layout
								initial={{ opacity: 0, y: -6 }}
								animate={{ opacity: 1, y: 0 }}
								exit={{ opacity: 0, x: 20 }}
								className="flex flex-wrap items-center gap-2 rounded-2xl bg-slate-50 p-2"
							>
								<input
									aria-label="Patología"
									placeholder="Nombre de la patología"
									value={p.texto}
									onChange={(e) => cambiar({ ...config, patologias: config.patologias.map((x, j) => (j === i ? { ...x, texto: e.target.value } : x)) })}
									className={cn(inputCls, "min-w-64 flex-1")}
								/>
								<select
									aria-label="Qué pasa con esta patología"
									value={p.resultado}
									onChange={(e) =>
										cambiar({ ...config, patologias: config.patologias.map((x, j) => (j === i ? { ...x, resultado: e.target.value as Resultado } : x)) })
									}
									className={cn(inputCls, "w-full sm:w-56")}
								>
									{RESULTADOS.map((r) => (
										<option key={r.valor} value={r.valor}>
											{r.texto}
										</option>
									))}
								</select>
								<button
									type="button"
									aria-label="Quitar"
									disabled={p.id === "otra"}
									onClick={() => cambiar({ ...config, patologias: config.patologias.filter((_, j) => j !== i) })}
									className={cn(btn.icon, "text-rose-600 hover:bg-rose-50 hover:text-rose-700 disabled:pointer-events-none disabled:opacity-30")}
								>
									<Trash2 className="size-4" />
								</button>
							</motion.li>
						))}
					</AnimatePresence>
				</ul>
				<button
					type="button"
					onClick={() =>
						cambiar({ ...config, patologias: [...config.patologias, { id: `patologia-${Date.now().toString(36)}`, texto: "", resultado: "FACTIBLE" }] })
					}
					className={cn(btn.secondary, "mt-3 h-10")}
				>
					<Plus className="size-4" /> Agregar patología
				</button>
				<p className="mt-2 text-xs text-slate-500">“Otra enfermedad o dolencia” no se puede quitar: es la que pasa al CRM cuando no coincide con ninguna.</p>
			</Card>
		</div>
	);
}
