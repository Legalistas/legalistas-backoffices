"use client";

// "Filtrar" y "Ordenar" del tablero, como BoardFilterPanel y workspace-filters del original.
import { ArrowDownAZ, CalendarCheck, CalendarClock, CalendarDays, CalendarPlus, CalendarX, CheckCircle2, Clock, Flag, GripVertical, ThumbsUp, UserRound, UserRoundPen } from "lucide-react";
import { BotonFiltros, type GrupoFiltro } from "@/components/nuevo/TablaDatos";
import { cn } from "@/lib/utils";
import { dayKey, type Persona, type Prioridad, PRIORITY_LABEL, PRIORITY_RANK, type Tarea, todayKey } from "../datos";

export type DuePreset = "overdue" | "today" | "thisWeek" | "nextWeek" | "none";
export type PastPreset = "today" | "7d" | "30d";

export interface BoardFilters {
	completion: "all" | "open" | "done";
	mine: boolean;
	assignees: number[];
	creators: number[];
	due: DuePreset | null;
	created: PastPreset | null;
	updated: PastPreset | null;
	completed: PastPreset | null;
	priorities: Prioridad[];
}

export const EMPTY_FILTERS: BoardFilters = { completion: "all", mine: false, assignees: [], creators: [], due: null, created: null, updated: null, completed: null, priorities: [] };

export const DUE_LABEL: Record<DuePreset, string> = { overdue: "Vencidas", today: "Hoy", thisWeek: "Esta semana", nextWeek: "La próxima semana", none: "Sin fecha" };
export const PAST_LABEL: Record<PastPreset, string> = { today: "Hoy", "7d": "En los últimos 7 días", "30d": "En los últimos 30 días" };

export const countFilters = (f: BoardFilters) =>
	(f.completion !== "all" ? 1 : 0) + (f.mine ? 1 : 0) + (f.assignees.length ? 1 : 0) + (f.creators.length ? 1 : 0) + (f.due ? 1 : 0) + (f.created ? 1 : 0) + (f.updated ? 1 : 0) + (f.completed ? 1 : 0) + (f.priorities.length ? 1 : 0);

const semana = (d: Date) => {
	const lunes = new Date(d);
	lunes.setDate(d.getDate() - ((d.getDay() + 6) % 7));
	const domingo = new Date(lunes);
	domingo.setDate(lunes.getDate() + 6);
	return [dayKey(lunes), dayKey(domingo)];
};

const matchesDue = (due: string | null, p: DuePreset) => {
	if (p === "none") return due === null;
	if (due === null) return false;
	const hoy = todayKey();
	if (p === "overdue") return due < hoy;
	if (p === "today") return due === hoy;
	const base = new Date();
	if (p === "nextWeek") base.setDate(base.getDate() + 7);
	const [a, b] = semana(base);
	return due >= a && due <= b;
};
const matchesPast = (iso: string | null, p: PastPreset) => {
	if (!iso) return false;
	if (p === "today") return dayKey(new Date(iso)) === todayKey();
	return Date.now() - new Date(iso).getTime() <= (p === "7d" ? 7 : 30) * 86_400_000;
};

export const matchesFilters = (t: Tarea, f: BoardFilters, myId: number) => {
	const done = !!t.completedAt;
	if (f.completion === "open" && done) return false;
	if (f.completion === "done" && !done) return false;
	if (f.mine && !t.assignees.includes(myId)) return false;
	if (f.assignees.length && !f.assignees.some((id) => (id === 0 ? t.assignees.length === 0 : t.assignees.includes(id)))) return false;
	if (f.creators.length && !f.creators.includes(t.createdBy)) return false;
	if (f.due && !matchesDue(t.dueDate, f.due)) return false;
	if (f.created && !matchesPast(t.createdAt, f.created)) return false;
	if (f.updated && !matchesPast(t.updatedAt, f.updated)) return false;
	if (f.completed && !matchesPast(t.completedAt, f.completed)) return false;
	if (f.priorities.length && !f.priorities.includes(t.priority)) return false;
	return true;
};

export type SortKey = "manual" | "due" | "assignee" | "creator" | "created" | "updated" | "completed" | "priority" | "likes" | "title";

export const SORT_OPTIONS: { key: SortKey; label: string; icon: typeof Clock }[] = [
	{ key: "manual", label: "Sin ordenar (a mano)", icon: GripVertical },
	{ key: "due", label: "Fecha de vencimiento", icon: CalendarDays },
	{ key: "assignee", label: "Responsable", icon: UserRound },
	{ key: "creator", label: "Creador", icon: UserRoundPen },
	{ key: "created", label: "Fecha de creación", icon: CalendarPlus },
	{ key: "updated", label: "Última modificación", icon: Clock },
	{ key: "completed", label: "Fecha de finalización", icon: CalendarCheck },
	{ key: "priority", label: "Prioridad", icon: Flag },
	{ key: "likes", label: "Me gusta", icon: ThumbsUp },
	{ key: "title", label: "Orden alfabético", icon: ArrowDownAZ },
];

const asc = (x?: string | null, y?: string | null) => (x && y ? x.localeCompare(y, "es") : x ? -1 : y ? 1 : 0);
const desc = (x?: string | null, y?: string | null) => (x && y ? y.localeCompare(x) : x ? -1 : y ? 1 : 0);

export function sorter(key: SortKey, nombre: (id: number) => string) {
	const pos = (a: Tarea, b: Tarea) => a.position - b.position;
	const map: Record<SortKey, (a: Tarea, b: Tarea) => number> = {
		manual: pos,
		due: (a, b) => asc(a.dueDate, b.dueDate) || pos(a, b),
		assignee: (a, b) => asc(a.assignees[0] ? nombre(a.assignees[0]) : null, b.assignees[0] ? nombre(b.assignees[0]) : null) || pos(a, b),
		creator: (a, b) => asc(nombre(a.createdBy), nombre(b.createdBy)) || pos(a, b),
		created: (a, b) => desc(a.createdAt, b.createdAt) || pos(a, b),
		updated: (a, b) => desc(a.updatedAt, b.updatedAt) || pos(a, b),
		completed: (a, b) => desc(a.completedAt, b.completedAt) || pos(a, b),
		priority: (a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] || pos(a, b),
		likes: (a, b) => b.likes.length - a.likes.length || pos(a, b),
		title: (a, b) => a.title.localeCompare(b.title, "es"),
	};
	return map[key];
}

// ── Panel: un solo botón "Filtros" con secciones (kit compartido) ──

const PRIORIDADES: Prioridad[] = ["URGENT", "HIGH", "MEDIUM", "LOW"];

/** Todos los filtros del original (rápidos + "Agregar filtro") agrupados en el botón Filtros. */
export function FilterPanel({ filters: f, onChange, people }: { filters: BoardFilters; onChange: (f: BoardFilters) => void; people: Persona[] }) {
	const set = (patch: Partial<BoardFilters>) => onChange({ ...f, ...patch });
	const personas = people.map((p) => ({ value: String(p.id), label: p.name }));
	const uno = <T extends string>(v: T | null) => (v ? [v] : []);
	const pasado = (Object.keys(PAST_LABEL) as PastPreset[]).map((d) => ({ value: d, label: PAST_LABEL[d] }));
	const grupos: GrupoFiltro[] = [
		{
			id: "completion",
			label: "Estado de finalización",
			multiple: false,
			todos: "Todas",
			opciones: [
				{ value: "open", label: "Tareas sin finalizar", icon: CheckCircle2 },
				{ value: "done", label: "Tareas finalizadas", icon: CheckCircle2 },
			],
			valor: f.completion === "all" ? [] : [f.completion],
			onChange: (v) => set({ completion: (v[0] as BoardFilters["completion"]) ?? "all", ...(v[0] === "done" ? {} : { completed: null }) }),
		},
		{
			id: "due",
			label: "Fecha de vencimiento",
			multiple: false,
			todos: "Cualquier fecha",
			opciones: [
				{ value: "overdue", label: "Vencidas", icon: CalendarX },
				{ value: "today", label: "Hoy", icon: CalendarDays },
				{ value: "thisWeek", label: "Vencen esta semana", icon: CalendarClock },
				{ value: "nextWeek", label: "Vencen la próxima semana", icon: CalendarDays },
				{ value: "none", label: "Sin fecha", icon: CalendarDays },
			],
			valor: uno(f.due),
			onChange: (v) => set({ due: (v[0] as DuePreset) ?? null }),
		},
		{ id: "assignees", label: "Responsable", opciones: [{ value: "0", label: "Sin asignar" }, ...personas], valor: f.assignees.map(String), onChange: (v) => set({ assignees: v.map(Number) }) },
		{ id: "priorities", label: "Prioridad", opciones: PRIORIDADES.map((p) => ({ value: p, label: PRIORITY_LABEL[p], icon: Flag })), valor: f.priorities, onChange: (v) => set({ priorities: v as Prioridad[] }) },
		{ id: "creators", label: "Creador", opciones: personas, valor: f.creators.map(String), onChange: (v) => set({ creators: v.map(Number) }) },
		{ id: "created", label: "Fecha de creación", multiple: false, todos: "Cualquier fecha", opciones: pasado, valor: uno(f.created), onChange: (v) => set({ created: (v[0] as PastPreset) ?? null }) },
		{ id: "updated", label: "Última modificación", multiple: false, todos: "Cualquier fecha", opciones: pasado, valor: uno(f.updated), onChange: (v) => set({ updated: (v[0] as PastPreset) ?? null }) },
		{
			id: "completed",
			label: "Fecha de finalización",
			multiple: false,
			todos: "Cualquier fecha",
			opciones: pasado,
			valor: uno(f.completed),
			onChange: (v) => set({ completed: (v[0] as PastPreset) ?? null, ...(v[0] ? { completion: "done" as const } : {}) }),
		},
	];
	return (
		<BotonFiltros
			grupos={grupos}
			extraActivos={f.mine ? 1 : 0}
			onLimpiar={() => onChange(EMPTY_FILTERS)}
			extra={
				<button
					type="button"
					role="switch"
					aria-checked={f.mine}
					onClick={() => set({ mine: !f.mine })}
					className="flex h-11 w-full items-center gap-2.5 rounded-xl px-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
				>
					<UserRound className="size-4 text-slate-500" />
					<span className="flex-1">Solo mis tareas</span>
					<span className={cn("relative h-6 w-10 rounded-full transition-colors", f.mine ? "bg-[#07808E]" : "bg-slate-200")}>
						<span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", f.mine ? "left-[18px]" : "left-0.5")} />
					</span>
				</button>
			}
		/>
	);
}

/** Chips de "Filtros activos" para mostrar debajo de la barra del tablero. */
export function chipsActivos(f: BoardFilters, onChange: (f: BoardFilters) => void, people: Persona[]) {
	const set = (patch: Partial<BoardFilters>) => onChange({ ...f, ...patch });
	const nombre = (id: number) => (id === 0 ? "Sin asignar" : (people.find((p) => p.id === id)?.name ?? "?"));
	const chips: { id: string; label: string; quitar: () => void }[] = [];
	if (f.completion !== "all") chips.push({ id: "completion", label: f.completion === "open" ? "Sin finalizar" : "Finalizadas", quitar: () => set({ completion: "all", completed: null }) });
	if (f.mine) chips.push({ id: "mine", label: "Solo mis tareas", quitar: () => set({ mine: false }) });
	if (f.due) chips.push({ id: "due", label: `Vence: ${DUE_LABEL[f.due]}`, quitar: () => set({ due: null }) });
	for (const id of f.assignees) chips.push({ id: `a${id}`, label: `Responsable: ${nombre(id)}`, quitar: () => set({ assignees: f.assignees.filter((x) => x !== id) }) });
	for (const id of f.creators) chips.push({ id: `c${id}`, label: `Creador: ${nombre(id)}`, quitar: () => set({ creators: f.creators.filter((x) => x !== id) }) });
	for (const p of f.priorities) chips.push({ id: `p${p}`, label: `Prioridad ${PRIORITY_LABEL[p].toLowerCase()}`, quitar: () => set({ priorities: f.priorities.filter((x) => x !== p) }) });
	if (f.created) chips.push({ id: "created", label: `Creada: ${PAST_LABEL[f.created].toLowerCase()}`, quitar: () => set({ created: null }) });
	if (f.updated) chips.push({ id: "updated", label: `Modificada: ${PAST_LABEL[f.updated].toLowerCase()}`, quitar: () => set({ updated: null }) });
	if (f.completed) chips.push({ id: "completed", label: `Finalizada: ${PAST_LABEL[f.completed].toLowerCase()}`, quitar: () => set({ completed: null }) });
	return chips;
}
