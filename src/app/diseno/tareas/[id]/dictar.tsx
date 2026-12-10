"use client";

// "Dictar": grabar o subir un audio y que se arme la tarea sola (en la demo se simula).
import { motion } from "framer-motion";
import { ChevronDown, Loader2, Mic, Square, Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { btn } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { enDias, YO } from "../datos";
import { MenuItem, Pop } from "../piezas";
import { acciones } from "../store";

const reloj = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

const EJEMPLOS = [
	{ title: "Llamar al perito por la pericia de Suárez", description: "Dictado: llamar al perito médico, confirmar el turno del jueves y pedirle que mande los puntos de pericia por mail." },
	{ title: "Pedir copia del expediente en mesa de entradas", description: "Dictado: ir a mesa de entradas el lunes a primera hora y pedir copia certificada del expediente." },
	{ title: "Mandar presupuesto al cliente nuevo", description: "Dictado: armar el presupuesto con los honorarios de la consulta y mandarlo por WhatsApp hoy." },
];

export function DictarTarea({ projectId, columnId, onCreated }: { projectId: number; columnId: number | null; onCreated: (id: number) => void }) {
	const [estado, setEstado] = useState<"listo" | "grabando" | "enviando">("listo");
	const [segundos, setSegundos] = useState(0);
	const selector = useRef<HTMLInputElement>(null);
	const n = useRef(0);

	useEffect(() => {
		if (estado !== "grabando") return;
		const t = setInterval(() => setSegundos((s) => s + 1), 1000);
		return () => clearInterval(t);
	}, [estado]);

	const enviar = (archivo: string) => {
		setEstado("enviando");
		setTimeout(() => {
			const ej = EJEMPLOS[n.current++ % EJEMPLOS.length];
			const id = acciones.add(projectId, columnId, { title: ej.title, description: ej.description, assigneeIds: [YO], dueDate: enDias(2) }, true);
			acciones.attach(id, [{ fileName: archivo, size: "312 KB", kind: "audio" }]);
			setEstado("listo");
			toast.success("Tarea creada desde el audio. Revisala antes de seguir.");
			onCreated(id);
		}, 1600);
	};

	if (estado === "grabando") {
		return (
			<motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex h-10 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 pr-1 pl-3">
				<span className="size-2 animate-pulse rounded-full bg-rose-600" aria-hidden />
				<span role="status" className="min-w-20 text-sm font-medium tabular-nums text-rose-700">
					Grabando {reloj(segundos)}
				</span>
				<button type="button" onClick={() => enviar(`dictado-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.webm`)} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#07808E] px-2.5 text-xs font-semibold text-white hover:bg-[#065F69]">
					<Square className="size-3 fill-current" /> Listo
				</button>
				<button type="button" aria-label="Cancelar la grabación" onClick={() => setEstado("listo")} className={cn(btn.icon, "size-8")}>
					<X className="size-4" />
				</button>
			</motion.div>
		);
	}

	return (
		<>
			<Pop
				disabled={estado === "enviando"}
				className={cn(btn.secondary, "h-10")}
				button={
					estado === "enviando" ? (
						<>
							<Loader2 className="size-4 animate-spin" /> Armando la tarea…
						</>
					) : (
						<>
							<Mic className="size-4" /> Dictar <ChevronDown className="size-3.5 opacity-60" />
						</>
					)
				}
			>
				{(cerrar) => (
					<div className="w-64">
						<MenuItem
							icon={Mic}
							onClick={() => {
								cerrar();
								setSegundos(0);
								setEstado("grabando");
							}}
						>
							Grabar con el micrófono
						</MenuItem>
						<MenuItem
							icon={Upload}
							onClick={() => {
								cerrar();
								selector.current?.click();
							}}
						>
							Subir un audio
						</MenuItem>
					</div>
				)}
			</Pop>
			<input
				ref={selector}
				type="file"
				accept="audio/*,.mp3,.m4a,.ogg,.opus,.wav,.webm"
				className="hidden"
				onChange={(e) => {
					const f = e.target.files?.[0];
					e.target.value = "";
					if (f) enviar(f.name);
				}}
			/>
		</>
	);
}
