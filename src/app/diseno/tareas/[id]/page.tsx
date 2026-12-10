"use client";

// Tablero de un proyecto (como Board.tsx del original): secciones que se
// arrastran, tarjetas que se arrastran entre secciones, filtros, orden,
// búsqueda, dictado, compartir, opciones y el panel de la tarea (?task=ID).
import {
	type CollisionDetection,
	closestCenter,
	closestCorners,
	DndContext,
	type DragEndEvent,
	type DragOverEvent,
	DragOverlay,
	type DragStartEvent,
	PointerSensor,
	TouchSensor,
	useDroppable,
	useSensor,
	useSensors,
} from "@dnd-kit/core";
import { arrayMove, horizontalListSortingStrategy, SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AnimatePresence, motion } from "framer-motion";
import {
	ArrowDownUp,
	ArrowLeft,
	ArrowLeftToLine,
	ArrowRight,
	ArrowRightToLine,
	CalendarDays,
	Check,
	CheckCircle2,
	Columns3,
	EyeOff,
	ListTree,
	Lock,
	MoreHorizontal,
	Pencil,
	Plus,
	Search,
	Settings2,
	Star,
	Trash2,
	UserPlus,
	UserRound,
	X,
} from "lucide-react";
import Link from "next/link";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import type React from "react";
import { Suspense, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { FiltrosActivos } from "@/components/nuevo/TablaDatos";
import { Avatar, btn } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { formatDay, type Persona, type Seccion, YO } from "../datos";
import { ProjectSettingsDialog, ShareDialog } from "../dialogos";
import { AvatarStack, DueCalendar, MenuGroup, MenuItem, MenuSep, PeopleList, Pop, ProjectBadge, useConfirm } from "../piezas";
import { acciones, columnasDe, type NuevaTarea, useTareas } from "../store";
import { TaskDetail } from "./detalle";
import { DictarTarea } from "./dictar";
import { type BoardFilters, chipsActivos, countFilters, EMPTY_FILTERS, FilterPanel, matchesFilters, SORT_OPTIONS, type SortKey, sorter } from "./filtros";
import { type CardActions, TaskCard } from "./tarjeta";

export default function BoardPage() {
	return (
		<Suspense>
			<Board />
		</Suspense>
	);
}

const leer = <T,>(k: string, def: T): T => {
	try {
		const v = localStorage.getItem(k);
		return v ? (JSON.parse(v) as T) : def;
	} catch {
		return def;
	}
};
const guardar = (k: string, v: unknown) => {
	try {
		localStorage.setItem(k, JSON.stringify(v));
	} catch {
		// Modo privado: no se recuerda.
	}
};

const cid = (id: number) => `col-${id}`;
const tid = (id: number) => `t-${id}`;
const num = (s: string | number) => Number(String(s).replace(/^\D+-/, ""));

function Board() {
	const e = useTareas();
	const params = useParams<{ id: string }>();
	const projectId = Number(params.id);
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const openTaskId = Number(searchParams.get("task")) || null;
	const dndId = useId();
	const { confirm, dialog } = useConfirm();

	const project = e.projects.find((p) => p.id === projectId);
	const team = e.teams.find((t) => t.id === project?.teamId);
	const columns = columnasDe(e, projectId);
	const tasks = useMemo(() => e.tasks.filter((t) => t.projectId === projectId && t.parentId === null), [e.tasks, projectId]);
	const people: Persona[] = useMemo(() => {
		if (!project) return [];
		const ids = new Set([...(project.privacy === "TEAM" ? (team?.members.map((m) => m.userId) ?? []) : []), ...project.members.map((m) => m.userId), ...e.direction.map((d) => d.userId)]);
		return e.people.filter((p) => ids.has(p.id));
	}, [project, team, e.people, e.direction]);
	const nombre = useCallback((id: number) => e.people.find((p) => p.id === id)?.name ?? "", [e.people]);

	const [query, setQuery] = useState("");
	const [searchOpen, setSearchOpen] = useState(false);
	const [filters, setFilters] = useState<BoardFilters>(EMPTY_FILTERS);
	const [sort, setSort] = useState<SortKey>("manual");
	const [collapsed, setCollapsed] = useState<number[]>([]);
	const [expanded, setExpanded] = useState<number[]>([]);
	const [adding, setAdding] = useState<{ columnId: number; atStart: boolean } | null>(null);
	const [addingSection, setAddingSection] = useState(false);
	const [renaming, setRenaming] = useState<{ id: number; name: string } | null>(null);
	const [shareOpen, setShareOpen] = useState(false);
	const [settingsOpen, setSettingsOpen] = useState(false);
	const [activo, setActivo] = useState<string | null>(null);
	const [preview, setPreview] = useState<{ taskId: number; columnId: number } | null>(null);
	const [recien, setRecien] = useState<number | null>(null);

	useEffect(() => {
		setCollapsed(leer(`diseno-collapsed-${projectId}`, []));
		setSort(leer(`diseno-sort-${projectId}`, "manual"));
	}, [projectId]);
	const saveCollapsed = (next: number[]) => {
		setCollapsed(next);
		guardar(`diseno-collapsed-${projectId}`, next);
	};
	const toggleCollapsed = (id: number) => saveCollapsed(collapsed.includes(id) ? collapsed.filter((x) => x !== id) : [...collapsed, id]);
	const chooseSort = (k: SortKey) => {
		setSort(k);
		guardar(`diseno-sort-${projectId}`, k);
	};

	const openTask = (id: number | null) => {
		const p = new URLSearchParams(searchParams.toString());
		if (id) p.set("task", String(id));
		else p.delete("task");
		const qs = p.toString();
		router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
	};

	const filterCount = countFilters(filters);
	const visible = useMemo(() => {
		const q = query.trim().toLowerCase();
		return tasks.filter((t) => (!q || t.title.toLowerCase().includes(q)) && matchesFilters(t, filters, YO));
	}, [tasks, query, filters]);
	const reorderLocked = filterCount > 0 || !!query.trim() || sort !== "manual";

	const columnTasks = (c: Seccion) => {
		const cmp = sorter(sort, nombre);
		return visible.filter((t) => (preview?.taskId === t.id ? preview.columnId : t.columnId) === c.id).sort(cmp);
	};

	const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }));

	const collision: CollisionDetection = (args) => {
		if (String(args.active.id).startsWith("col-")) return closestCenter({ ...args, droppableContainers: args.droppableContainers.filter((d) => String(d.id).startsWith("col-")) });
		return closestCorners({ ...args, droppableContainers: args.droppableContainers.filter((d) => !String(d.id).startsWith("col-")) });
	};

	const colDe = (id: string): number | null => {
		if (id.startsWith("drop-")) return num(id);
		if (id.startsWith("t-")) {
			const t = tasks.find((x) => x.id === num(id));
			if (!t) return null;
			return preview?.taskId === t.id ? preview.columnId : t.columnId;
		}
		return null;
	};

	const onDragStart = (ev: DragStartEvent) => setActivo(String(ev.active.id));
	const onDragOver = ({ active, over }: DragOverEvent) => {
		const a = String(active.id);
		if (!a.startsWith("t-") || !over) return;
		const desde = colDe(a);
		const hacia = colDe(String(over.id));
		if (hacia !== null && desde !== hacia) setPreview({ taskId: num(a), columnId: hacia });
	};
	const onDragEnd = ({ active, over }: DragEndEvent) => {
		const a = String(active.id);
		setActivo(null);
		if (!over) {
			setPreview(null);
			return;
		}
		if (a.startsWith("col-")) {
			const ids = columns.map((c) => cid(c.id));
			const from = ids.indexOf(a);
			const to = ids.indexOf(String(over.id));
			if (from !== to && to >= 0) acciones.moveColumn(num(a), to);
			return;
		}
		const taskId = num(a);
		const colId = colDe(String(over.id)) ?? colDe(a);
		setPreview(null);
		if (colId === null) return;
		const col = columns.find((c) => c.id === colId);
		if (!col) return;
		const ids = columnTasks(col).map((t) => tid(t.id));
		if (!ids.includes(a)) ids.push(a);
		const oldIndex = ids.indexOf(a);
		const newIndex = String(over.id).startsWith("t-") ? ids.indexOf(String(over.id)) : ids.length - 1;
		const final = arrayMove(ids, oldIndex, newIndex < 0 ? ids.length - 1 : newIndex);
		const before = tasks.find((t) => t.id === taskId);
		acciones.move(taskId, colId, final.indexOf(a));
		if (before && before.columnId !== colId) {
			setRecien(taskId);
			if (col.isDone && !before.completedAt) toast.success(`Marcada como hecha al pasar a "${col.name}"`);
		}
	};

	const cardActions: CardActions = {
		toggle: (id, completed) => {
			const t = e.tasks.find((x) => x.id === id);
			const r = acciones.toggle(id, completed);
			if (!completed || !r || !t) return;
			const doneName = columns.find((c) => c.id === r.movedTo)?.name;
			toast.success(doneName ? `Marcada como hecha y pasada a "${doneName}"` : "Marcada como hecha", {
				action: { label: "Deshacer", onClick: () => (r.movedTo ? acciones.restaurar(id, r.antes.columnId, r.antes.position) : acciones.toggle(id, false)) },
			});
		},
		rename: (id, title) => acciones.patch(id, { title }, "cambió el título"),
		setDue: (id, dueDate) => acciones.patch(id, { dueDate }, dueDate ? `cambió el vencimiento a ${formatDay(dueDate)}` : "quitó el vencimiento"),
		setPriority: (id, priority) => acciones.patch(id, { priority }, "cambió la prioridad"),
		setAssignees: (id, assignees) => acciones.patch(id, { assignees }, "cambió los responsables"),
		remove: async (id, title) => {
			const ok = await confirm({ title: "Eliminar tarea", description: `"${title}" deja de verse en el tablero. Queda guardada en el historial por si hay que recuperarla.`, confirmLabel: "Eliminar" });
			if (!ok) return;
			const t = acciones.archive(id);
			toast.success("Tarea eliminada", { action: t ? { label: "Deshacer", onClick: () => acciones.devolver(t) } : undefined });
		},
	};

	const startAddingAtTop = (columnId: number) => {
		if (collapsed.includes(columnId)) toggleCollapsed(columnId);
		setSort("manual");
		setAdding({ columnId, atStart: true });
	};
	const addTask = (columnId: number, input: NuevaTarea, atStart: boolean) => {
		const id = acciones.add(projectId, columnId, input, atStart);
		setRecien(id);
	};
	const saveColumnName = (id: number, name: string) => {
		setRenaming(null);
		const c = columns.find((x) => x.id === id);
		if (name.trim() && name.trim() !== c?.name) acciones.renameColumn(id, name.trim());
	};
	const addSectionBeside = (besideId: number, side: "left" | "right") => {
		const id = acciones.addColumn(projectId, "Nueva sección", besideId, side);
		setRenaming({ id, name: "Nueva sección" });
	};
	const deleteSection = async (c: Seccion) => {
		if (tasks.some((t) => t.columnId === c.id)) return void toast.error("La sección tiene tareas: movelas o archivalas antes de eliminarla");
		if (await confirm({ title: "Eliminar sección", description: `"${c.name}" deja de verse en el tablero.`, confirmLabel: "Eliminar" })) {
			acciones.archiveColumn(c.id);
			toast.success("Sección eliminada");
		}
	};
	const setSubtasksExpanded = (c: Seccion, open: boolean) => {
		const ids = tasks.filter((t) => t.columnId === c.id && e.tasks.some((s) => s.parentId === t.id)).map((t) => t.id);
		setExpanded((prev) => (open ? [...new Set([...prev, ...ids])] : prev.filter((x) => !ids.includes(x))));
	};
	const clearAll = () => {
		setQuery("");
		setSearchOpen(false);
		setFilters(EMPTY_FILTERS);
	};

	if (!project) {
		return (
			<div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
				<p className="text-sm font-medium text-slate-700">No se encontró el tablero (puede que lo hayan eliminado).</p>
				<Link href="/diseno/tareas" className={btn.secondary}>
					Volver a Tareas
				</Link>
			</div>
		);
	}

	const sortLabel = SORT_OPTIONS.find((s) => s.key === sort)?.label;
	const tareaActiva = activo?.startsWith("t-") ? tasks.find((t) => t.id === num(activo)) : null;
	const columnaActiva = activo?.startsWith("col-") ? columns.find((c) => c.id === num(activo)) : null;
	const subtasksOf = (id: number) => e.tasks.filter((s) => s.parentId === id).sort((a, b) => a.position - b.position);

	const renderColumn = (column: Seccion, handle?: React.HTMLAttributes<HTMLElement>) => {
		const list = columnTasks(column);
		if (collapsed.includes(column.id)) {
			return (
				<button type="button" {...handle} onClick={() => toggleCollapsed(column.id)} aria-label={`Expandir la sección ${column.name}`} title="Expandir la sección" className="flex h-full w-12 shrink-0 flex-col items-center gap-3 rounded-2xl bg-slate-100/80 py-3 text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-900">
					<ArrowRightToLine className="size-4" />
					<span className="text-sm font-semibold text-slate-800 [writing-mode:vertical-rl]">{column.name}</span>
					<span className="rounded-full bg-white px-1.5 text-xs tabular-nums">{list.length}</span>
				</button>
			);
		}
		return (
			<section aria-label={column.name} className="flex h-full w-[19rem] shrink-0 flex-col gap-2">
				<div {...handle} className="flex min-h-12 cursor-grab items-center gap-1.5 rounded-2xl bg-slate-100/80 py-2 pr-1.5 pl-3 active:cursor-grabbing">
					{renaming?.id === column.id ? (
						<input
							autoFocus
							onFocus={(ev) => ev.currentTarget.select()}
							value={renaming.name}
							aria-label="Nombre de la sección"
							onPointerDown={(ev) => ev.stopPropagation()}
							onChange={(ev) => setRenaming({ id: column.id, name: ev.target.value })}
							onBlur={() => saveColumnName(column.id, renaming.name)}
							onKeyDown={(ev) => {
								if (ev.key === "Enter") saveColumnName(column.id, renaming.name);
								if (ev.key === "Escape") setRenaming(null);
							}}
							maxLength={80}
							className="h-8 min-w-0 flex-1 rounded-lg border border-[#09A4B5] bg-white px-2 text-[15px] font-semibold outline-none"
						/>
					) : (
						<button type="button" onClick={() => setRenaming({ id: column.id, name: column.name })} title="Renombrar la sección" className="min-w-0 truncate rounded-lg px-1 py-0.5 text-left text-[15px] font-semibold text-slate-800 hover:bg-white">
							{column.name}
						</button>
					)}
					{column.isDone && <CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-label="Completa las tareas" />}
					<span className="rounded-full bg-white px-2 text-xs font-semibold tabular-nums text-slate-500">{list.length}</span>
					<span className="ml-auto flex shrink-0 items-center" onPointerDown={(ev) => ev.stopPropagation()}>
						<button type="button" className={cn(btn.icon, "size-8")} aria-label={`Contraer la sección ${column.name}`} title="Contraer la sección" onClick={() => toggleCollapsed(column.id)}>
							<ArrowLeftToLine className="size-4" />
						</button>
						<button type="button" className={cn(btn.icon, "size-8")} aria-label={`Agregar tarea arriba de ${column.name}`} title="Agregar tarea" onClick={() => startAddingAtTop(column.id)}>
							<Plus className="size-4" />
						</button>
						<Pop label={`Más opciones de ${column.name}`} title="Más opciones" align="end" className={cn(btn.icon, "size-8")} button={<MoreHorizontal className="size-4" />}>
							{(cerrar) => {
								const run = (fn: () => void) => () => {
									cerrar();
									fn();
								};
								return (
									<div className="w-72">
										<MenuItem icon={Pencil} onClick={run(() => setRenaming({ id: column.id, name: column.name }))}>
											Renombrar la sección
										</MenuItem>
										<MenuGroup icon={Columns3} label="Agregar sección">
											<MenuItem icon={ArrowLeft} onClick={run(() => addSectionBeside(column.id, "left"))}>
												Agregar sección a la izquierda
											</MenuItem>
											<MenuItem icon={ArrowRight} onClick={run(() => addSectionBeside(column.id, "right"))}>
												Agregar sección a la derecha
											</MenuItem>
										</MenuGroup>
										<MenuSep />
										<MenuGroup icon={ListTree} label="Expandir o contraer las subtareas">
											<MenuItem onClick={run(() => setSubtasksExpanded(column, true))}>Expandir todo</MenuItem>
											<MenuItem onClick={run(() => setSubtasksExpanded(column, false))}>Contraer todo</MenuItem>
										</MenuGroup>
										<MenuGroup icon={Columns3} label="Expandir o contraer las columnas">
											<MenuItem onClick={run(() => saveCollapsed([]))}>Expandir todo</MenuItem>
											<MenuItem onClick={run(() => saveCollapsed(columns.map((c) => c.id)))}>Contraer todo</MenuItem>
										</MenuGroup>
										<MenuItem icon={EyeOff} onClick={run(() => saveCollapsed([...new Set([...collapsed, ...columns.filter((c) => columnTasks(c).length === 0).map((c) => c.id)])]))}>
											Ocultar todas las columnas vacías
										</MenuItem>
										<MenuItem icon={CheckCircle2} checked={column.isDone} onClick={() => acciones.setColumnDone(column.id, !column.isDone)}>
											Las tareas que entran se completan
										</MenuItem>
										<MenuSep />
										<MenuItem danger icon={Trash2} onClick={run(() => deleteSection(column))}>
											Eliminar sección
										</MenuItem>
									</div>
								);
							}}
						</Pop>
					</span>
				</div>
				<ColumnBody columnId={column.id} disabled={reorderLocked}>
					<SortableContext items={list.map((t) => tid(t.id))} strategy={verticalListSortingStrategy}>
						<AnimatePresence initial={false}>
							{adding?.columnId === column.id && adding.atStart && <TaskComposer key="top" people={people} onCreate={(i) => addTask(column.id, i, true)} onClose={() => setAdding(null)} />}
						</AnimatePresence>
						{list.map((task) => (
							<SortableCard key={task.id} id={tid(task.id)} disabled={reorderLocked} recien={recien === task.id}>
								<TaskCard
									task={task}
									subtasks={subtasksOf(task.id)}
									people={people}
									color={project.color}
									onOpen={openTask}
									actions={cardActions}
									onLike={acciones.like}
									expanded={expanded.includes(task.id)}
									onToggleExpand={() => setExpanded((p) => (p.includes(task.id) ? p.filter((x) => x !== task.id) : [...p, task.id]))}
								/>
							</SortableCard>
						))}
					</SortableContext>
					{list.length === 0 && (filterCount > 0 || query.trim()) && <p className="px-2 py-6 text-center text-xs text-slate-500">Nada con ese filtro</p>}
					{list.length === 0 && !(filterCount > 0 || query.trim()) && !adding && <p className="rounded-2xl border-2 border-dashed border-slate-200 px-3 py-5 text-center text-xs text-slate-400">Soltá una tarea acá</p>}
					{adding?.columnId === column.id && !adding.atStart ? (
						<TaskComposer people={people} onCreate={(i) => addTask(column.id, i, false)} onClose={() => setAdding(null)} />
					) : (
						<button type="button" onClick={() => setAdding({ columnId: column.id, atStart: false })} className="flex h-10 w-full items-center gap-2 rounded-xl px-3 text-sm font-medium text-slate-500 transition hover:bg-white hover:text-[#07808E]">
							<Plus className="size-4" /> Agregar tarea
						</button>
					)}
				</ColumnBody>
			</section>
		);
	};

	return (
		<div className="flex h-[calc(100vh-8.5rem)] min-h-[560px] flex-col">
			<motion.header initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center gap-x-3 gap-y-2 pb-4">
				<Link href="/diseno/tareas" aria-label="Volver a Tareas" className={btn.icon}>
					<ArrowLeft className="size-5" />
				</Link>
				<motion.span initial={{ rotate: -12, scale: 0.6 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 16 }}>
					<ProjectBadge color={project.color} icon={project.icon} size="lg" />
				</motion.span>
				<div className="min-w-0">
					<h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900">
						{project.name}
						{project.privacy === "PRIVATE" && <Lock className="size-4 text-slate-400" aria-label="Privado" />}
						<button type="button" onClick={() => acciones.updateProject(project.id, { favorito: !project.favorito })} aria-pressed={!!project.favorito} aria-label={project.favorito ? "Quitar de favoritos" : "Agregar a favoritos"} title={project.favorito ? "Quitar de favoritos" : "Agregar a favoritos"} className={cn("grid size-8 place-items-center rounded-lg transition hover:bg-slate-100", project.favorito ? "text-amber-500" : "text-slate-300 hover:text-slate-500")}>
							<Star className={cn("size-4", project.favorito && "fill-current")} />
						</button>
					</h1>
					<p className="text-sm text-slate-500">
						{team && `Equipo ${team.name}`}
						{project.description && <span className="hidden md:inline"> · {project.description}</span>}
					</p>
				</div>
				<div className="ml-auto flex items-center gap-2">
					<AvatarStack names={people.map((p) => p.name)} max={5} />
					<button type="button" className={cn(btn.secondary, "h-10")} onClick={() => setShareOpen(true)}>
						<UserPlus className="size-4" /> Compartir
					</button>
				</div>
			</motion.header>

			<motion.div initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.08 } }} className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-white p-2 shadow-sm">
				<button type="button" className={cn(btn.primary, "h-10")} onClick={() => columns[0] && startAddingAtTop(columns[0].id)} disabled={columns.length === 0}>
					<Plus className="size-4" /> Agregar tarea
				</button>
				<DictarTarea projectId={projectId} columnId={columns[0]?.id ?? null} onCreated={(id) => openTask(id)} />
				<div className="ml-auto flex flex-wrap items-center gap-1">
					<FilterPanel filters={filters} onChange={setFilters} people={people} />
					<Pop
						align="end"
						className={cn(btn.ghost, "h-9 px-3", sort !== "manual" && "bg-[#E6F5F7] text-[#065F69]")}
						button={
							<>
								<ArrowDownUp className="size-4" />
								{sort === "manual" ? "Ordenar" : sortLabel}
							</>
						}
					>
						{(cerrar) => (
							<div className="w-64">
								{SORT_OPTIONS.map(({ key, label, icon }) => (
									<MenuItem
										key={key}
										icon={icon}
										checked={sort === key}
										onClick={() => {
											chooseSort(key);
											cerrar();
										}}
									>
										{label}
									</MenuItem>
								))}
							</div>
						)}
					</Pop>
					<button type="button" className={cn(btn.ghost, "h-9 px-3")} onClick={() => setSettingsOpen(true)}>
						<Settings2 className="size-4" /> Opciones
					</button>
					<AnimatePresence mode="wait" initial={false}>
						{searchOpen ? (
							<motion.label key="input" initial={{ width: 40, opacity: 0 }} animate={{ width: 220, opacity: 1 }} exit={{ width: 40, opacity: 0 }} className="relative flex h-9 items-center overflow-hidden rounded-xl border border-[#09A4B5] ring-4 ring-[#09A4B5]/15">
								<Search className="pointer-events-none absolute left-2.5 size-4 text-[#07808E]" />
								<input
									autoFocus
									value={query}
									onChange={(ev) => setQuery(ev.target.value)}
									onBlur={() => !query && setSearchOpen(false)}
									onKeyDown={(ev) => {
										if (ev.key === "Escape") {
											setQuery("");
											setSearchOpen(false);
										}
									}}
									placeholder="Buscar tarea"
									aria-label="Buscar tarea"
									className="h-full w-full bg-transparent pr-2 pl-8 text-sm outline-none"
								/>
							</motion.label>
						) : (
							<motion.button key="btn" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} type="button" className={cn(btn.icon, "size-9")} aria-label="Buscar tarea" onClick={() => setSearchOpen(true)}>
								<Search className="size-4" />
							</motion.button>
						)}
					</AnimatePresence>
				</div>
			</motion.div>

			<AnimatePresence>
				{(filterCount > 0 || query.trim() || sort !== "manual") && (
					<motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="space-y-1.5 overflow-hidden pt-3">
						<FiltrosActivos
							chips={[...(query.trim() ? [{ id: "q", label: `Búsqueda: «${query.trim()}»`, quitar: () => (setQuery(""), setSearchOpen(false)) }] : []), ...chipsActivos(filters, setFilters, people)]}
							onLimpiar={clearAll}
						/>
						<p className="flex flex-wrap gap-x-3 text-xs text-slate-500">
							{(filterCount > 0 || query.trim()) && (
								<span className="tabular-nums">
									{visible.length} de {tasks.length} tareas
								</span>
							)}
							<span>Con filtros, búsqueda u orden activos no se arrastran tarjetas.</span>
						</p>
					</motion.div>
				)}
			</AnimatePresence>

			<DndContext id={dndId} sensors={sensors} collisionDetection={collision} onDragStart={onDragStart} onDragOver={onDragOver} onDragEnd={onDragEnd} onDragCancel={() => (setActivo(null), setPreview(null))}>
				<div className="flex min-h-0 flex-1 gap-3 overflow-x-auto pt-4 pb-2 [scrollbar-width:thin]">
					<SortableContext items={columns.map((c) => cid(c.id))} strategy={horizontalListSortingStrategy}>
						{columns.map((column, i) => (
							<SortableColumn key={column.id} id={cid(column.id)} index={i} disabled={renaming?.id === column.id}>
								{(handle) => renderColumn(column, handle)}
							</SortableColumn>
						))}
					</SortableContext>
					<div className="w-[19rem] shrink-0">
						{addingSection ? (
							<InlineAdd
								placeholder="Nombre de la sección y Enter"
								onAdd={(name) => {
									acciones.addColumn(projectId, name);
									toast.success("Sección agregada");
								}}
								onClose={() => setAddingSection(false)}
							/>
						) : (
							<button type="button" onClick={() => setAddingSection(true)} className="flex h-12 w-full items-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 px-4 text-sm font-medium text-slate-500 transition hover:border-[#09A4B5]/50 hover:bg-[#E6F5F7]/40 hover:text-[#07808E]">
								<Plus className="size-4" /> Agregar sección
							</button>
						)}
					</div>
				</div>
				<DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(0.22,1,0.36,1)" }}>
					{tareaActiva && (
						<div className="w-[19rem] rotate-2 cursor-grabbing rounded-2xl shadow-2xl ring-2 ring-[#09A4B5]/40">
							<TaskCard task={tareaActiva} subtasks={subtasksOf(tareaActiva.id)} people={people} color={project.color} onOpen={() => {}} />
						</div>
					)}
					{columnaActiva && (
						<div className="flex w-[19rem] rotate-1 items-center gap-2 rounded-2xl bg-white p-3 shadow-2xl ring-2 ring-[#09A4B5]/40">
							<span className="text-[15px] font-semibold">{columnaActiva.name}</span>
							<span className="text-xs text-slate-500">{columnTasks(columnaActiva).length}</span>
						</div>
					)}
				</DragOverlay>
			</DndContext>

			<TaskDetail taskId={openTaskId} onClose={() => openTask(null)} onOpenTask={openTask} />
			<ShareDialog open={shareOpen} projectId={projectId} onClose={() => setShareOpen(false)} />
			<ProjectSettingsDialog project={settingsOpen ? project : null} onClose={() => setSettingsOpen(false)} onArchived={() => router.push("/diseno/tareas")} />
			{dialog}
		</div>
	);
}

// ── Piezas del tablero ─────────────────────────────────────────────

function SortableColumn({ id, index, disabled, children }: { id: string; index: number; disabled?: boolean; children: (handle: React.HTMLAttributes<HTMLElement>) => React.ReactNode }) {
	const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id, disabled });
	return (
		<motion.div
			ref={setNodeRef}
			initial={{ opacity: 0, y: 16 }}
			animate={{ opacity: isDragging ? 0.35 : 1, y: 0 }}
			transition={{ delay: 0.05 + index * 0.05, type: "spring", stiffness: 300, damping: 28 }}
			style={{ transform: CSS.Translate.toString(transform), transition }}
			className="flex h-full"
		>
			{children({ ...attributes, ...listeners } as React.HTMLAttributes<HTMLElement>)}
		</motion.div>
	);
}

function ColumnBody({ columnId, disabled, children }: { columnId: number; disabled: boolean; children: React.ReactNode }) {
	const { setNodeRef, isOver } = useDroppable({ id: `drop-${columnId}`, disabled });
	return (
		<div ref={setNodeRef} className={cn("min-h-24 flex-1 space-y-2 overflow-y-auto rounded-2xl bg-slate-100/60 p-2 transition-colors [scrollbar-width:thin]", isOver && "bg-[#E6F5F7]/80 ring-2 ring-inset ring-[#09A4B5]/40")}>
			{children}
		</div>
	);
}

function SortableCard({ id, disabled, recien, children }: { id: string; disabled: boolean; recien: boolean; children: React.ReactNode }) {
	const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id, disabled });
	return (
		<div ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className={cn("relative touch-manipulation", isDragging && "opacity-30")} {...attributes} {...listeners} role={undefined} tabIndex={undefined}>
			<motion.div initial={recien ? { opacity: 0, scale: 0.9, y: -8 } : false} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 420, damping: 30 }}>
				{children}
			</motion.div>
			{recien && <motion.span aria-hidden initial={{ opacity: 0.8 }} animate={{ opacity: 0 }} transition={{ duration: 1.4 }} className="pointer-events-none absolute inset-0 rounded-2xl ring-4 ring-[#09A4B5]" />}
		</div>
	);
}

function InlineAdd({ placeholder, onAdd, onClose }: { placeholder: string; onAdd: (t: string) => void; onClose: () => void }) {
	const [text, setText] = useState("");
	return (
		<form
			onSubmit={(ev) => {
				ev.preventDefault();
				if (!text.trim()) return;
				onAdd(text.trim());
				setText("");
			}}
		>
			<input
				autoFocus
				value={text}
				onChange={(ev) => setText(ev.target.value)}
				onKeyDown={(ev) => ev.key === "Escape" && onClose()}
				onBlur={() => !text.trim() && onClose()}
				placeholder={placeholder}
				aria-label="Nombre de la sección"
				className="h-12 w-full rounded-2xl border border-[#09A4B5] bg-white px-4 text-sm font-semibold outline-none ring-4 ring-[#09A4B5]/15"
			/>
		</form>
	);
}

/** Alta rápida en una sección (como TaskComposer): queda abierta para cargar varias seguidas. */
function TaskComposer({ people, onCreate, onClose }: { people: Persona[]; onCreate: (i: NuevaTarea) => void; onClose: () => void }) {
	const [title, setTitle] = useState("");
	const [assignee, setAssignee] = useState<number | null>(null);
	const [due, setDue] = useState<string | null>(null);
	const [picking, setPicking] = useState(false);
	const box = useRef<HTMLDivElement>(null);
	const input = useRef<HTMLInputElement>(null);
	const submit = () => {
		const t = title.trim();
		if (!t) return;
		onCreate({ title: t, ...(assignee ? { assigneeIds: [assignee] } : {}), dueDate: due });
		setTitle("");
		setAssignee(null);
		setDue(null);
		input.current?.focus();
	};
	const persona = people.find((p) => p.id === assignee);
	const dashed = "grid size-7 place-items-center rounded-full border border-dashed border-slate-300 text-slate-400 hover:border-slate-500 hover:text-slate-700";
	return (
		<motion.div
			ref={box}
			initial={{ opacity: 0, height: 0 }}
			animate={{ opacity: 1, height: "auto" }}
			exit={{ opacity: 0, height: 0 }}
			onBlur={(ev) => {
				if (picking || box.current?.contains(ev.relatedTarget as Node | null)) return;
				if (!title.trim()) onClose();
			}}
			className="overflow-hidden rounded-2xl border-2 border-[#09A4B5] bg-white p-3 shadow-md"
		>
			<div className="flex items-start gap-2.5">
				<span className="mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full border-[1.5px] border-slate-300 text-slate-300" aria-hidden>
					<Check className="size-3" strokeWidth={3} />
				</span>
				<input
					ref={input}
					autoFocus
					value={title}
					onChange={(ev) => setTitle(ev.target.value)}
					onKeyDown={(ev) => {
						if (ev.key === "Enter") {
							ev.preventDefault();
							submit();
						}
						if (ev.key === "Escape") onClose();
					}}
					placeholder="Escribí el nombre de la tarea"
					aria-label="Nombre de la tarea nueva"
					className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
				/>
			</div>
			<div className="mt-3 flex items-center gap-2 pl-7">
				<Pop onOpenChange={setPicking} label="Responsable" title="Responsable" className={persona ? "rounded-2xl" : dashed} button={persona ? <Avatar name={persona.name} size="sm" /> : <UserRound className="size-3.5" />}>
					{(cerrar) => (
						<PeopleList
							people={people}
							selected={assignee ? [assignee] : []}
							onPick={(id) => {
								setAssignee(assignee === id ? null : id);
								cerrar();
								input.current?.focus();
							}}
						/>
					)}
				</Pop>
				<Pop
					onOpenChange={setPicking}
					label="Fecha de vencimiento"
					title="Fecha de vencimiento"
					className={due ? "inline-flex h-7 items-center gap-1 rounded-full border border-slate-200 px-2 text-xs tabular-nums text-slate-700" : dashed}
					button={
						<>
							<CalendarDays className="size-3.5" />
							{due && formatDay(due)}
						</>
					}
				>
					{(cerrar) => (
						<DueCalendar
							value={due}
							onPick={(d) => {
								setDue(d);
								cerrar();
								input.current?.focus();
							}}
						/>
					)}
				</Pop>
				{due && (
					<button type="button" aria-label="Quitar la fecha" onClick={() => setDue(null)} className="text-slate-400 hover:text-slate-700">
						<X className="size-3.5" />
					</button>
				)}
				<span className="ml-auto text-[11px] text-slate-400">Enter para crear</span>
			</div>
		</motion.div>
	);
}

