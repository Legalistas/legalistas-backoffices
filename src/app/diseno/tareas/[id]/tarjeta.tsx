"use client";

// Tarjeta del tablero, como TaskCard del original: completar, editar el título
// en el lugar, "Agregar campo", responsable, fecha, prioridad, contadores,
// subtareas desplegables y "Me gusta".
import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays, ChevronLeft, ChevronRight, Contact, Flag, ImageIcon, ListTree, MessageSquare, Paperclip, Pencil, Plus, Scale, ThumbsUp, Trash2, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { formatDay, isOverdue, type Persona, type Prioridad, PRIORITY_LABEL, type Tarea, YO } from "../datos";
import { AvatarStack, CompleteToggle, DueCalendar, MenuItem, PeopleList, Pop, PRIORITY_STYLE, PriorityList } from "../piezas";

export interface CardActions {
	toggle: (id: number, done: boolean) => void;
	rename: (id: number, title: string) => void;
	setAssignees: (id: number, ids: number[]) => void;
	setDue: (id: number, day: string | null) => void;
	setPriority: (id: number, p: Prioridad) => void;
	remove: (id: number, title: string) => void;
}

const onHover = "opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100";
const dashedIcon = "grid size-7 place-items-center rounded-full border border-dashed border-slate-300 text-slate-400 transition hover:border-slate-500 hover:text-slate-700";

export function TaskCard({
	task,
	subtasks,
	people,
	color,
	onOpen,
	actions,
	onLike,
	expanded,
	onToggleExpand,
}: {
	task: Tarea;
	subtasks: Tarea[];
	people: Persona[];
	color: string;
	onOpen: (id: number) => void;
	actions?: CardActions;
	onLike?: (id: number) => void;
	expanded?: boolean;
	onToggleExpand?: () => void;
}) {
	const done = !!task.completedAt;
	const overdue = isOverdue(task.dueDate, done);
	const flag = task.priority === "HIGH" || task.priority === "URGENT" ? task.priority : null;
	const liked = task.likes.includes(YO);
	const pendientes = subtasks.filter((s) => !s.completedAt);
	const hechas = subtasks.length - pendientes.length;
	const cover = task.attachments.find((a) => a.cover);
	const [editing, setEditing] = useState(false);
	const [title, setTitle] = useState(task.title);
	const [campo, setCampo] = useState<"menu" | "due" | "assignee" | "priority">("menu");
	const [campoAbierto, setCampoAbierto] = useState(false);
	const ref = useRef<HTMLTextAreaElement>(null);
	const nombres = (ids: number[]) => ids.map((id) => people.find((p) => p.id === id)?.name ?? "Sin nombre");
	const counters = [
		{ n: task.comments.length, icon: MessageSquare, label: "Comentarios" },
		{ n: task.cases.length, icon: Scale, label: "Causas vinculadas" },
		{ n: task.leads.length, icon: Contact, label: "Leads vinculados" },
		{ n: task.attachments.length, icon: Paperclip, label: "Adjuntos" },
	].filter((c) => c.n > 0);

	useEffect(() => {
		if (!editing) setTitle(task.title);
	}, [task.title, editing]);
	useEffect(() => {
		if (editing) {
			ref.current?.focus();
			ref.current?.select();
		}
	}, [editing]);

	const save = () => {
		setEditing(false);
		const t = title.trim();
		if (t && t !== task.title) actions?.rename(task.id, t);
		else setTitle(task.title);
	};
	const toggleAssignee = (id: number) => actions?.setAssignees(task.id, task.assignees.includes(id) ? task.assignees.filter((x) => x !== id) : [...task.assignees, id]);

	return (
		// biome-ignore lint/a11y/useSemanticElements: contiene otros botones.
		<div
			role="button"
			tabIndex={0}
			onClick={() => !editing && onOpen(task.id)}
			onKeyDown={(e) => {
				if (e.key === "Enter" && e.target === e.currentTarget) onOpen(task.id);
			}}
			className={cn(
				"group relative w-full cursor-pointer overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-3.5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.05)] transition-[box-shadow,border-color,transform] hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_10px_24px_-12px_rgba(15,23,42,0.3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#09A4B5]",
				editing && "cursor-default border-[#09A4B5] hover:translate-y-0",
				done && "bg-slate-50/80",
			)}
		>
			{actions && !editing && (
				<span className="absolute top-2.5 right-2.5 z-10 flex gap-1">
					<button
						type="button"
						onPointerDown={(e) => e.stopPropagation()}
						onClick={(e) => {
							e.stopPropagation();
							actions.remove(task.id, task.title);
						}}
						aria-label={`Eliminar "${task.title}"`}
						title="Eliminar la tarjeta"
						className={cn("grid size-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-rose-600", onHover)}
					>
						<Trash2 className="size-4" />
					</button>
					<button
						type="button"
						onPointerDown={(e) => e.stopPropagation()}
						onClick={(e) => {
							e.stopPropagation();
							setEditing(true);
						}}
						aria-label={`Editar "${task.title}"`}
						title="Editar la tarjeta"
						className={cn("grid size-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-slate-900", onHover)}
					>
						<Pencil className="size-4" />
					</button>
				</span>
			)}

			{cover && (
				<div className="-mx-3.5 -mt-3.5 mb-3 grid h-28 place-items-center text-white/90" style={{ background: `linear-gradient(135deg, ${color}, #0f172a)` }}>
					<span className="flex items-center gap-1.5 text-xs font-medium">
						<ImageIcon className="size-4" /> {cover.fileName}
					</span>
				</div>
			)}

			<div className="flex items-start gap-2.5">
				<span className="mt-px">
					<CompleteToggle
						done={done}
						label={done ? `Reabrir "${task.title}"` : `Completar "${task.title}"`}
						onClick={(e) => {
							e.stopPropagation();
							actions?.toggle(task.id, !done);
						}}
					/>
				</span>
				{editing ? (
					<textarea
						ref={ref}
						value={title}
						rows={Math.min(5, Math.max(1, Math.ceil(title.length / 30)))}
						onClick={(e) => e.stopPropagation()}
						onPointerDown={(e) => e.stopPropagation()}
						onChange={(e) => setTitle(e.target.value)}
						onBlur={() => !campoAbierto && save()}
						onKeyDown={(e) => {
							e.stopPropagation();
							if (e.key === "Enter" && !e.shiftKey) {
								e.preventDefault();
								save();
							}
							if (e.key === "Escape") {
								setTitle(task.title);
								setEditing(false);
							}
						}}
						aria-label="Nombre de la tarea"
						className="min-w-0 flex-1 resize-none bg-transparent text-sm leading-snug outline-none"
					/>
				) : (
					<p className={cn("text-sm leading-snug font-medium text-slate-800 wrap-anywhere", actions && !cover ? "pr-16" : "pr-2", done && "text-slate-500")}>{task.title}</p>
				)}
			</div>

			{editing && actions && (
				<div className="mt-2 pl-7">
					<Pop
						open={campoAbierto}
						onOpenChange={(o) => {
							setCampoAbierto(o);
							if (o) setCampo("menu");
							else setTimeout(() => ref.current?.focus());
						}}
						className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-slate-200 px-2 text-xs text-slate-500 hover:text-slate-900"
						button={
							<>
								<Plus className="size-3.5" /> Agregar campo
							</>
						}
					>
						{campo === "menu" && (
							<div className="w-60">
								<MenuItem icon={CalendarDays} onClick={() => setCampo("due")}>
									Fecha de vencimiento
								</MenuItem>
								<MenuItem icon={UserRound} onClick={() => setCampo("assignee")}>
									Responsable
								</MenuItem>
								<MenuItem icon={Flag} onClick={() => setCampo("priority")}>
									Prioridad
								</MenuItem>
							</div>
						)}
						{campo !== "menu" && (
							<button type="button" onClick={() => setCampo("menu")} className="mb-1 flex items-center gap-1 px-2 text-xs text-slate-500 hover:text-slate-900">
								<ChevronLeft className="size-3.5" /> Campos
							</button>
						)}
						{campo === "due" && (
							<DueCalendar
								value={task.dueDate}
								onPick={(d) => {
									actions.setDue(task.id, d);
									setCampoAbierto(false);
								}}
							/>
						)}
						{campo === "assignee" && <PeopleList people={people} selected={task.assignees} onPick={toggleAssignee} />}
						{campo === "priority" && (
							<PriorityList
								value={task.priority}
								onPick={(p) => {
									actions.setPriority(task.id, p);
									setCampoAbierto(false);
								}}
							/>
						)}
					</Pop>
				</div>
			)}

			{(flag || task.dueDate) && (
				<div className="mt-2.5 flex flex-wrap items-center gap-1.5 pl-7 text-xs">
					{flag && <span className={cn("rounded-md px-1.5 py-0.5 font-semibold", PRIORITY_STYLE[flag])}>{PRIORITY_LABEL[flag]}</span>}
					{task.dueDate && (
						<span className={cn("inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 tabular-nums text-slate-500", overdue && "bg-rose-50 font-semibold text-rose-600")} title={overdue ? "Vencida" : "Vence"}>
							<CalendarDays className="size-3.5" />
							{formatDay(task.dueDate)}
						</span>
					)}
				</div>
			)}

			<div className="mt-3 flex min-h-7 items-center gap-2 pl-7 text-xs text-slate-500">
				{actions ? (
					<Pop label="Responsable" title="Responsable" className={task.assignees.length ? "rounded-2xl" : dashedIcon} button={task.assignees.length ? <AvatarStack names={nombres(task.assignees)} max={3} /> : <UserRound className="size-3.5" />}>
						<PeopleList people={people} selected={task.assignees} onPick={toggleAssignee} />
					</Pop>
				) : task.assignees.length ? (
					<AvatarStack names={nombres(task.assignees)} max={3} />
				) : (
					<span className={dashedIcon} title="Sin asignar">
						<UserRound className="size-3.5" />
					</span>
				)}
				{actions && !task.dueDate && (
					<Pop label="Fecha de vencimiento" title="Fecha de vencimiento" className={cn(dashedIcon, onHover)} button={<CalendarDays className="size-3.5" />}>
						{(cerrar) => (
							<DueCalendar
								value={null}
								onPick={(d) => {
									actions.setDue(task.id, d);
									cerrar();
								}}
							/>
						)}
					</Pop>
				)}
				<span className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-x-2 gap-y-1">
					{counters.map(({ n, icon: Icon, label }) => (
						<span key={label} className="inline-flex items-center gap-1 tabular-nums" title={label}>
							{n}
							<Icon className="size-3.5" />
						</span>
					))}
					{subtasks.length > 0 && (
						<button
							type="button"
							onPointerDown={(e) => e.stopPropagation()}
							onClick={(e) => {
								e.stopPropagation();
								onToggleExpand?.();
							}}
							aria-expanded={!!expanded}
							aria-label={`${expanded ? "Contraer" : "Expandir"} las subtareas: ${hechas} de ${subtasks.length} hechas`}
							title={`${hechas} de ${subtasks.length} subtareas hechas`}
							className={cn("inline-flex items-center gap-1 rounded-md px-1 py-0.5 tabular-nums hover:bg-slate-100 hover:text-slate-900", hechas === subtasks.length && "text-emerald-600")}
						>
							{hechas}/{subtasks.length}
							<ListTree className="size-3.5" />
							<ChevronRight className={cn("size-3.5 transition-transform", expanded && "rotate-90")} />
						</button>
					)}
					{(task.likes.length > 0 || onLike) && (
						<motion.button
							type="button"
							whileTap={{ scale: 1.4 }}
							disabled={!onLike}
							onPointerDown={(e) => e.stopPropagation()}
							onClick={(e) => {
								e.stopPropagation();
								onLike?.(task.id);
							}}
							aria-pressed={liked}
							aria-label={liked ? "Quitar me gusta" : "Me gusta"}
							title={liked ? "Quitar me gusta" : "Me gusta"}
							className={cn("inline-flex items-center gap-1 rounded-md px-1 py-0.5 tabular-nums hover:bg-slate-100 hover:text-slate-900", liked && "text-[#07808E] hover:text-[#07808E]", task.likes.length === 0 && onHover)}
						>
							{task.likes.length > 0 && task.likes.length}
							<ThumbsUp className={cn("size-3.5", liked && "fill-current")} />
						</motion.button>
					)}
				</span>
			</div>

			<AnimatePresence initial={false}>
				{expanded && subtasks.length > 0 && (
					<motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
						<ul className="mt-3 space-y-1.5 border-t border-slate-100 pt-2.5 pl-7">
							{pendientes.length === 0 && <li className="text-xs text-slate-500">Todas las subtareas están hechas.</li>}
							{pendientes.map((s) => (
								<li key={s.id} className="flex items-center gap-2">
									<CompleteToggle
										size="sm"
										done={!!s.completedAt}
										label={`Completar "${s.title}"`}
										onClick={(e) => {
											e.stopPropagation();
											actions?.toggle(s.id, true);
										}}
									/>
									<button
										type="button"
										onPointerDown={(e) => e.stopPropagation()}
										onClick={(e) => {
											e.stopPropagation();
											onOpen(s.id);
										}}
										className="min-w-0 flex-1 truncate text-left text-xs text-slate-700 hover:underline"
									>
										{s.title}
									</button>
								</li>
							))}
						</ul>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}
