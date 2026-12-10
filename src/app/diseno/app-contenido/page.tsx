"use client";

import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { CircleDot, Clock, Loader2, Plus, Save, Smartphone } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { btn, Card, EmptyState, PageHeader, Tabs } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { type ClaveContenido, INICIAL, type Item, SECCIONES } from "./datos";
import { TarjetaItem } from "./editor";
import { VistaApp } from "./vista-app";

type Estado = { items: Item[]; actualizado: string | null; cambios: boolean };
const CLAVES: ClaveContenido[] = ["app_recursos", "app_urgencias", "app_faq"];
const fechaHora = (iso: string) => new Date(iso).toLocaleString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

export default function ContenidoAppPage() {
	const [tab, setTab] = useState<ClaveContenido>("app_recursos");
	const [datos, setDatos] = useState<Record<ClaveContenido, Estado>>(() => {
		const r = {} as Record<ClaveContenido, Estado>;
		for (const k of CLAVES) r[k] = { items: INICIAL[k].items.map((i, n) => ({ ...i, _k: `${k}-${n}` })), actualizado: INICIAL[k].actualizado, cambios: false };
		return r;
	});
	const [abierto, setAbierto] = useState<Record<ClaveContenido, number>>({ app_recursos: 0, app_urgencias: -1, app_faq: -1 });
	const [guardando, setGuardando] = useState(false);

	const seccion = SECCIONES[tab];
	const actual = datos[tab];
	const setItems = (fn: (l: Item[]) => Item[]) => setDatos((d) => ({ ...d, [tab]: { ...d[tab], items: fn(d[tab].items), cambios: true } }));

	const cambiar = (indice: number, campo: string, valor: unknown) => setItems((l) => l.map((it, i) => (i === indice ? { ...it, [campo]: valor } : it)));
	const mover = (indice: number, hacia: -1 | 1) => {
		setItems((l) => {
			const otra = [...l];
			[otra[indice], otra[indice + hacia]] = [otra[indice + hacia], otra[indice]];
			return otra;
		});
		if (abierto[tab] === indice) setAbierto((a) => ({ ...a, [tab]: indice + hacia }));
	};
	const quitar = (indice: number) => {
		setItems((l) => l.filter((_, i) => i !== indice));
		setAbierto((a) => ({ ...a, [tab]: -1 }));
	};
	const agregar = () => {
		setItems((l) => [...l, { ...seccion.nuevo(), _k: `nuevo-${Date.now()}` }]);
		setAbierto((a) => ({ ...a, [tab]: actual.items.length }));
	};
	const guardar = () => {
		setGuardando(true);
		setTimeout(() => {
			setDatos((d) => ({
				...d,
				[tab]: {
					...d[tab],
					items: d[tab].items.map((it) => (Array.isArray(it.pasos) ? { ...it, pasos: (it.pasos as string[]).filter((p) => p.trim() !== "") } : it)),
					actualizado: new Date().toISOString(),
					cambios: false,
				},
			}));
			setGuardando(false);
			toast.success("Listo. La app lo muestra la próxima vez que se abra.");
		}, 700);
	};

	return (
		<div className="flex flex-col gap-6">
			<PageHeader
				icon={Smartphone}
				tone="violet"
				eyebrow="Recursos"
				title="Contenido de la app"
				description="Lo que se guarda acá aparece en la app de clientes la próxima vez que la abren, sin publicar una versión nueva."
			/>

			<div className="flex flex-wrap items-center justify-between gap-3">
				<Tabs
					value={tab}
					onChange={setTab}
					options={CLAVES.map((k) => ({ value: k, label: SECCIONES[k].label + (datos[k].cambios ? " •" : ""), count: datos[k].items.length }))}
				/>
			</div>

			<div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
				<Card className="flex flex-col gap-4">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div className="min-w-0">
							<p className="text-sm text-slate-600">{seccion.vacio}</p>
							<p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
								<span className="inline-flex items-center gap-1">
									<Clock className="size-3.5" />
									{actual.actualizado ? `Última actualización: ${fechaHora(actual.actualizado)}` : "Todavía no se guardó nada."}
								</span>
								<AnimatePresence>
									{actual.cambios && (
										<motion.span initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="inline-flex items-center gap-1 font-semibold text-amber-700">
											<CircleDot className="size-3.5" /> Hay cambios sin guardar
										</motion.span>
									)}
								</AnimatePresence>
							</p>
						</div>
						<div className="flex gap-2">
							<button type="button" onClick={agregar} className={btn.secondary}>
								<Plus className="size-4" /> Agregar {seccion.singular}
							</button>
							<button type="button" onClick={guardar} disabled={!actual.cambios || guardando} className={cn(btn.primary, "disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none")}>
								{guardando ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
								Guardar cambios
							</button>
						</div>
					</div>

					{actual.items.length === 0 ? (
						<EmptyState icon={Smartphone} text="No hay nada cargado. Mientras esté vacía, la app no muestra esta sección." />
					) : (
						<LayoutGroup>
							<div className="flex flex-col gap-2.5">
								<AnimatePresence initial={false}>
									{actual.items.map((item, i) => (
										<TarjetaItem
											key={String(item._k)}
											clave={tab}
											item={item}
											indice={i}
											total={actual.items.length}
											abierto={abierto[tab] === i}
											onToggle={() => setAbierto((a) => ({ ...a, [tab]: a[tab] === i ? -1 : i }))}
											onCambiar={(campo, v) => cambiar(i, campo, v)}
											onMover={(h) => mover(i, h)}
											onQuitar={() => quitar(i)}
										/>
									))}
								</AnimatePresence>
							</div>
						</LayoutGroup>
					)}
				</Card>

				<motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="lg:sticky lg:top-24">
					<VistaApp clave={tab} items={actual.items} />
				</motion.div>
			</div>
		</div>
	);
}
