"use client";

import { Columns3, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Popover, Switch } from "./controles";

export type ColId =
	| "numero"
	| "titulo"
	| "servicio"
	| "etapa"
	| "nota"
	| "responsable"
	| "interno"
	| "eventos"
	| "resena"
	| "vence"
	| "avance"
	| "resultado"
	| "demandado"
	| "creado"
	| "telefono"
	| "email"
	| "accion";

export interface Columna {
	id: ColId;
	label: string;
	/** Visible de entrada. */
	defecto: boolean;
	ordenable: boolean;
	/** Columna del original (para la ayuda del popover). */
	original?: boolean;
	/** Solo existe en la pestaña Archivados (como en el original). */
	soloArchivados?: boolean;
	/** No se puede ocultar. */
	fija?: boolean;
	align?: "left" | "center" | "right";
	ancho?: string;
	/** Encabezado corto en la tabla (el popover usa el nombre completo). */
	corto?: string;
}

/** Mismo orden que la tabla del gestor real; las nuevas van antes de Acción. */
export const COLUMNAS: Columna[] = [
	{ id: "numero", label: "Caso #", corto: "N.º", defecto: true, ordenable: true, original: true, fija: true, ancho: "w-[1%]" },
	{ id: "titulo", label: "Título", defecto: true, ordenable: true, original: true, fija: true, ancho: "min-w-[180px]" },
	{ id: "servicio", label: "Servicio", defecto: true, ordenable: true, original: true },
	{ id: "etapa", label: "Etapa", defecto: true, ordenable: true, original: true },
	{ id: "nota", label: "Nota", defecto: true, ordenable: true, original: true, ancho: "min-w-[112px]" },
	{ id: "responsable", label: "Abog. responsable", corto: "Responsable", defecto: true, ordenable: true, original: true },
	{ id: "interno", label: "Abog. interno", corto: "Interno", defecto: true, ordenable: true, original: true },
	{ id: "eventos", label: "Eventos", defecto: true, ordenable: true, original: true },
	{ id: "resena", label: "Reseña Google", defecto: true, ordenable: true, original: true, soloArchivados: true, align: "center" },
	{ id: "vence", label: "Próximo vencimiento", corto: "Vence", defecto: false, ordenable: true },
	{ id: "avance", label: "Avance", defecto: false, ordenable: true },
	{ id: "resultado", label: "Resultado", defecto: false, ordenable: true },
	{ id: "demandado", label: "Demandado", defecto: false, ordenable: true },
	{ id: "creado", label: "Fecha de creación", corto: "Creado", defecto: false, ordenable: true },
	{ id: "telefono", label: "Teléfono", defecto: false, ordenable: false },
	{ id: "email", label: "Email", defecto: false, ordenable: true },
	{ id: "accion", label: "Acción", defecto: true, ordenable: false, original: true, fija: true, align: "right" },
];

const CLAVE = "diseno-casos-columnas";
const DEFECTO = COLUMNAS.filter((c) => c.defecto).map((c) => c.id);

/** Columnas visibles, guardadas en localStorage. */
export function useColumnas() {
	const [visibles, setVisibles] = useState<ColId[]>(DEFECTO);
	const [compacta, setCompacta] = useState(false);
	useEffect(() => {
		try {
			const raw = localStorage.getItem(CLAVE);
			if (!raw) return;
			const g = JSON.parse(raw) as { visibles?: ColId[]; compacta?: boolean };
			if (Array.isArray(g.visibles)) setVisibles(g.visibles.filter((id) => COLUMNAS.some((c) => c.id === id)));
			if (typeof g.compacta === "boolean") setCompacta(g.compacta);
		} catch {
			/* sin preferencias guardadas */
		}
	}, []);
	const guardar = useCallback((v: ColId[], c: boolean) => {
		try {
			localStorage.setItem(CLAVE, JSON.stringify({ visibles: v, compacta: c }));
		} catch {
			/* modo privado */
		}
	}, []);
	const toggle = (id: ColId) => {
		const next = visibles.includes(id) ? visibles.filter((x) => x !== id) : [...visibles, id];
		setVisibles(next);
		guardar(next, compacta);
	};
	const restablecer = () => {
		setVisibles(DEFECTO);
		setCompacta(false);
		guardar(DEFECTO, false);
	};
	const setCompactaG = (c: boolean) => {
		setCompacta(c);
		guardar(visibles, c);
	};
	return { visibles, toggle, restablecer, compacta, setCompacta: setCompactaG };
}

export type ColumnasProps = ReturnType<typeof useColumnas> & { archivados: boolean };

export function ColumnasPopover({ visibles, toggle, restablecer, compacta, setCompacta, archivados }: ColumnasProps) {
	const ocultables = COLUMNAS.filter((c) => !c.fija && (!c.soloArchivados || archivados));
	const ocultas = ocultables.filter((c) => !visibles.includes(c.id)).length;
	return (
		<Popover label={<span className="hidden sm:inline">Columnas</span>} ariaLabel="Mostrar u ocultar columnas" icon={Columns3} count={ocultas || undefined} align="right" panelClassName="w-80">
			<div className="flex items-center justify-between px-3 pb-1 pt-1.5">
				<p className="text-sm font-bold text-slate-900">Columnas visibles</p>
				<button type="button" onClick={restablecer} className="inline-flex h-10 items-center gap-1.5 rounded-xl px-2 text-xs font-semibold text-slate-600 hover:bg-slate-100">
					<RotateCcw className="size-3.5" />
					Restablecer
				</button>
			</div>
			<div className="max-h-[50vh] overflow-y-auto">
				{ocultables.map((c) => (
					<Switch key={c.id} checked={visibles.includes(c.id)} onChange={() => toggle(c.id)} label={c.label} description={c.original ? undefined : "Nueva"} />
				))}
			</div>
			<div className="mt-1 border-t border-slate-100 pt-1">
				<Switch checked={compacta} onChange={setCompacta} label="Filas compactas" description="Más casos en pantalla" />
			</div>
			<p className="px-3 pb-1 pt-2 text-xs text-slate-500">Caso #, Título y Acción siempre se muestran. Se guarda en este navegador.</p>
		</Popover>
	);
}
