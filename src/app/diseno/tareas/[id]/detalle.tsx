"use client";

// Panel de la tarea (como TaskDetailSheet del original): se abre a la derecha
// con ?task=ID y tiene campos, proyecto/sección, descripción, adjuntos,
// subtareas y el feed de comentarios y actividad.
import { AnimatePresence, motion } from "framer-motion";
import {
	ArrowDownUp,
	ArrowUp,
	ArrowUpRight,
	CalendarDays,
	Check,
	ChevronDown,
	Contact,
	FileAudio,
	FileText,
	ImageIcon,
	ImageOff,
	Link2,
	Loader2,
	Maximize2,
	Minimize2,
	MoreHorizontal,
	PanelRightClose,
	Paperclip,
	Plus,
	Scale,
	Search,
	Sparkles,
	ThumbsUp,
	Trash2,
	X,
} from "lucide-react";
import Link from "next/link";
import type React from "react";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { Avatar, btn } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { type Adjunto, ago, CASOS_DEMO, formatDay, isOverdue, LEADS_DEMO, PRIORITY_LABEL, YO } from "../datos";
import { AvatarStack, CompleteToggle, DueCalendar, MenuItem, MenuSep, PeopleList, Pop, PRIORITY_STYLE, PriorityList, useConfirm } from "../piezas";
import { acciones, columnasDe, useTareas } from "../store";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
	return (
		<div className="grid grid-cols-[9.5rem_minmax(0,1fr)] items-start gap-3">
			<span className="text-sm leading-9 text-slate-500">{label}</span>
			<div className="flex min-h-9 flex-wrap items-center gap-1.5">{children}</div>
		</div>
	);
}

const fieldBtn = "inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-sm text-slate-700 transition hover:bg-slate-100";

function Buscador<T extends { id: number }>({ items, texto, placeholder, vacio, onPick }: { items: T[]; texto: (t: T) => [string, string]; placeholder: string; vacio: string; onPick: (t: T) => void }) {
	const [q, setQ] = useState("");
	const lista = items.filter((i) => texto(i).join(" ").toLowerCase().includes(q.trim().toLowerCase()));
	return (
		<div className="w-80">
			<label className="flex items-center gap-2 border-b border-slate-100 px-2.5 pb-2 pt-1">
				<Search className="size-4 text-slate-400" />
				<input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="h-8 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400" />
			</label>
			<ul className="max-h-64 overflow-y-auto pt-1">
				{lista.length === 0 && <li className="px-3 py-4 text-center text-sm text-slate-500">{vacio}</li>}
				{lista.map((i) => (
					<li key={i.id}>
						<button type="button" onClick={() => onPick(i)} className="flex w-full flex-col rounded-xl px-2.5 py-1.5 text-left hover:bg-slate-100">
							<span className="text-sm font-medium text-slate-800">{texto(i)[0]}</span>
							<span className="text-xs text-slate-500">{texto(i)[1]}</span>
						</button>
					</li>
				))}
			</ul>
		</div>
	);
}

export function TaskDetail({ taskId, onClose, onOpenTask }: { taskId: number | null; onClose: () => void; onOpenTask: (id: number) => void }) {
	const [montado, setMontado] = useState(false);
	useEffect(() => setMontado(true), []);
	useEffect(() => {
		if (!taskId) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape" && !document.querySelector("[data-pop]") && !document.querySelector("[aria-modal]")) onClose();
		};
		document.addEventListener("keydown", onKey);
		return () => document.removeEventListener("keydown", onKey);
	}, [taskId, onClose]);
	const [wide, setWide] = useState(false);
	if (!montado) return null;
	return createPortal(
		<AnimatePresence>
			{taskId && (
				<div className="fixed inset-0 z-50">
					<motion.button type="button" aria-label="Cerrar" className="absolute inset-0 bg-slate-900/25 backdrop-blur-[1px]" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
					<motion.aside
						role="dialog"
						aria-label="Detalle de la tarea"
						layout
						className={cn("absolute inset-y-0 right-0 flex w-full flex-col bg-white shadow-2xl", wide ? "max-w-5xl" : "max-w-2xl")}
						initial={{ x: "100%" }}
						animate={{ x: 0 }}
						exit={{ x: "100%" }}
						transition={{ type: "spring", stiffness: 320, damping: 34 }}
					>
						<Contenido key={taskId} taskId={taskId} wide={wide} setWide={setWide} onClose={onClose} onOpenTask={onOpenTask} />
					</motion.aside>
				</div>
			)}
		</AnimatePresence>,
		document.body,
	);
}

function Contenido({ taskId, wide, setWide, onClose, onOpenTask }: { taskId: number; wide: boolean; setWide: (fn: (w: boolean) => boolean) => void; onClose: () => void; onOpenTask: (id: number) => void }) {
	const e = useTareas();
	const task = e.tasks.find((t) => t.id === taskId);
	const project = e.projects.find((p) => p.id === task?.projectId);
	const { confirm, dialog } = useConfirm();
	const feedId = useId();
	const [title, setTitle] = useState(task?.title ?? "");
	const [description, setDescription] = useState(task?.description ?? "");
	const [ordenando, setOrdenando] = useState(false);
	const [subtarea, setSubtarea] = useState("");
	const [verHechas, setVerHechas] = useState(false);
	const [feedTab, setFeedTab] = useState<"comments" | "all">("comments");
	const [newestFirst, setNewestFirst] = useState(false);
	const [comment, setComment] = useState("");
	const [dropping, setDropping] = useState(false);
	const fileInput = useRef<HTMLInputElement>(null);
	const subInput = useRef<HTMLInputElement>(null);

	useEffect(() => {
		if (task) setTitle(task.title);
	}, [task?.title]); // eslint-disable-line react-hooks/exhaustive-deps

	if (!task || !project) return <div className="p-6 text-sm text-slate-500">No se encontró la tarea (puede que la hayan eliminado).</div>;

	const done = !!task.completedAt;
	const liked = task.likes.includes(YO);
	const columns = columnasDe(e, project.id);
	const column = columns.find((c) => c.id === task.columnId);
	const parent = task.parentId ? e.tasks.find((t) => t.id === task.parentId) : null;
	const subtasks = e.tasks.filter((t) => t.parentId === task.id).sort((a, b) => a.position - b.position);
	const subPend = subtasks.filter((s) => !s.completedAt);
	const subDone = subtasks.filter((s) => s.completedAt);
	const people = e.people;
	const nombre = (id: number) => people.find((p) => p.id === id)?.name ?? "Alguien";
	const descriptionDirty = description !== task.description;

	const copyLink = () => {
		navigator.clipboard?.writeText(`${window.location.origin}/diseno/tareas/${project.id}?task=${task.id}`).then(
			() => toast.success("Enlace copiado"),
			() => toast.error("No se pudo copiar el enlace"),
		);
	};
	const archive = async () => {
		const ok = await confirm({ title: "Eliminar tarea", description: `"${task.title}" deja de verse en el tablero. Queda guardada en el historial por si hay que recuperarla.`, confirmLabel: "Eliminar" });
		if (!ok) return;
		const t = acciones.archive(task.id);
		onClose();
		toast.success("Tarea eliminada", { action: t ? { label: "Deshacer", onClick: () => acciones.devolver(t) } : undefined });
	};
	const toggle = () => {
		const r = acciones.toggle(task.id, !done);
		if (!done) {
			const destino = columns.find((c) => c.id === r?.movedTo)?.name;
			toast.success(destino ? `Marcada como hecha y pasada a "${destino}"` : "Marcada como hecha");
		}
	};
	const toggleSub = (id: number, completed: boolean) => {
		acciones.toggle(id, completed);
		if (completed) toast.success("Subtarea hecha", { action: { label: "Deshacer", onClick: () => acciones.toggle(id, false) } });
	};
	const ordenarConIA = () => {
		const texto = description.trim();
		if (texto.length < 3) return void toast.error("Escribí un par de líneas primero");
		setOrdenando(true);
		const anterior = description;
		setTimeout(() => {
			const frases = texto
				.split(/[.\n]+/)
				.map((s) => s.trim())
				.filter(Boolean);
			const ordenado = `Objetivo: ${frases[0]}.\n\nPasos:\n${frases
				.slice(1)
				.map((f) => `• ${f.charAt(0).toUpperCase()}${f.slice(1)}`)
				.join("\n") || "• Revisar y completar"}`;
			setDescription(ordenado);
			setOrdenando(false);
			toast.success("La IA ordenó la descripción", { action: { label: "Deshacer", onClick: () => setDescription(anterior) } });
		}, 1100);
	};
	const subir = (files: FileList | File[]) => {
		const lista = Array.from(files).map((f) => ({
			fileName: f.name,
			size: f.size > 1_000_000 ? `${(f.size / 1_000_000).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(f.size / 1000))} KB`,
			kind: (f.type.startsWith("image/") ? "image" : f.type.startsWith("audio/") ? "audio" : f.type === "application/pdf" ? "pdf" : "doc") as Adjunto["kind"],
		}));
		if (!lista.length) return;
		acciones.attach(task.id, lista);
		toast.success(lista.length === 1 ? "Archivo adjuntado a la tarea" : `${lista.length} archivos adjuntados a la tarea`);
	};
	const enviar = () => {
		const t = comment.trim();
		if (!t) return;
		acciones.comment(task.id, t);
		setComment("");
	};

	const feed = [
		...task.comments.map((c) => ({ kind: "comment" as const, at: c.at, c })),
		...(feedTab === "all" ? task.activity.map((a) => ({ kind: "activity" as const, at: a.at, a })) : []),
	].sort((x, y) => (newestFirst ? y.at.localeCompare(x.at) : x.at.localeCompare(y.at)));

	const fotos = task.attachments.filter((a) => a.kind === "image");
	const archivos = task.attachments.filter((a) => a.kind !== "image");
	const iconButton = cn(btn.icon, "size-9");
	const opcionesAdjunto = (f: Adjunto) => (
		<Pop label={`Opciones de ${f.fileName}`} align="end" className={cn(btn.icon, "size-8 shrink-0")} button={<MoreHorizontal className="size-4" />}>
			{(cerrar) => (
				<div className="w-52">
					{f.kind === "image" && (
						<MenuItem
							icon={f.cover ? ImageOff : ImageIcon}
							onClick={() => {
								acciones.setCover(task.id, f.id, !f.cover);
								cerrar();
							}}
						>
							{f.cover ? "Quitar de la portada" : "Usar como portada"}
						</MenuItem>
					)}
					<MenuItem
						danger
						icon={Trash2}
						onClick={async () => {
							cerrar();
							if (await confirm({ title: "Quitar adjunto", description: `"${f.fileName}" deja de estar en la tarea.`, confirmLabel: "Quitar" })) acciones.detach(task.id, f.id);
						}}
					>
						Quitar adjunto
					</MenuItem>
				</div>
			)}
		</Pop>
	);

	return (
		<div className="flex h-full flex-col">
			<header className="flex items-center gap-1 border-b border-slate-100 px-4 py-2.5">
				<motion.button
					type="button"
					whileTap={{ scale: 0.95 }}
					onClick={toggle}
					className={cn("inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-sm font-semibold transition", done ? "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700" : "border-slate-200 text-slate-700 hover:border-emerald-500 hover:text-emerald-700")}
				>
					<Check className="size-4" />
					{done ? "Finalizada" : "Marcar como finalizada"}
				</motion.button>
				<div className="ml-auto flex items-center gap-0.5">
					{task.assignees.length > 0 && (
						<span className="mr-1">
							<AvatarStack names={task.assignees.map(nombre)} max={3} />
						</span>
					)}
					<motion.button whileTap={{ scale: 1.3 }} type="button" className={cn(iconButton, liked && "text-[#07808E]")} onClick={() => acciones.like(task.id)} aria-pressed={liked} aria-label={liked ? "Quitar me gusta" : "Me gusta"} title={liked ? "Quitar me gusta" : "Me gusta"}>
						<ThumbsUp className={cn("size-4", liked && "fill-current")} />
					</motion.button>
					{task.likes.length > 0 && <span className="mr-1 text-xs tabular-nums text-slate-500">{task.likes.length}</span>}
					<button type="button" className={iconButton} onClick={copyLink} aria-label="Copiar enlace" title="Copiar enlace">
						<Link2 className="size-4" />
					</button>
					<button type="button" className={cn(iconButton, "hidden sm:inline-flex")} onClick={() => setWide((w) => !w)} aria-label={wide ? "Achicar el panel" : "Ampliar el panel"} title={wide ? "Achicar" : "Ampliar"}>
						{wide ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
					</button>
					<Pop label="Más opciones" align="end" className={iconButton} button={<MoreHorizontal className="size-4" />}>
						{(cerrar) => (
							<div className="w-52">
								<MenuItem
									icon={Link2}
									onClick={() => {
										copyLink();
										cerrar();
									}}
								>
									Copiar enlace
								</MenuItem>
								<MenuSep />
								<MenuItem
									danger
									icon={Trash2}
									onClick={() => {
										cerrar();
										archive();
									}}
								>
									Eliminar tarea
								</MenuItem>
							</div>
						)}
					</Pop>
					<button type="button" className={iconButton} onClick={onClose} aria-label="Cerrar" title="Cerrar">
						<PanelRightClose className="size-4" />
					</button>
				</div>
			</header>

			<div className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin]">
				<div className="space-y-7 px-6 pt-5 pb-6">
					{parent && (
						<button type="button" onClick={() => onOpenTask(parent.id)} className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900">
							<ArrowUpRight className="size-3.5" /> Subtarea de <span className="font-semibold">{parent.title}</span>
						</button>
					)}

					<textarea
						aria-label="Título de la tarea"
						value={title}
						rows={Math.max(1, Math.ceil(title.length / (wide ? 70 : 42)))}
						onChange={(ev) => setTitle(ev.target.value)}
						onBlur={() => title.trim() && title.trim() !== task.title && acciones.patch(task.id, { title: title.trim() }, "cambió el título")}
						onKeyDown={(ev) => {
							if (ev.key === "Enter") {
								ev.preventDefault();
								ev.currentTarget.blur();
							}
						}}
						className={cn("-mx-2 w-[calc(100%+1rem)] resize-none rounded-xl border border-transparent bg-transparent px-2 py-1 text-2xl leading-tight font-bold tracking-tight text-slate-900 outline-none hover:border-slate-200 focus:border-[#09A4B5]", done && "text-slate-500")}
					/>

					<div className="space-y-1">
						<Row label="Responsable">
							{task.assignees.map((id) => (
								<span key={id} className="group/chip inline-flex h-9 items-center gap-2 rounded-xl bg-slate-50 pr-1 pl-1 text-sm">
									<Avatar name={nombre(id)} size="sm" />
									{nombre(id)}
									<button type="button" aria-label={`Quitar a ${nombre(id)}`} onClick={() => acciones.patch(task.id, { assignees: task.assignees.filter((x) => x !== id) }, `quitó a ${nombre(id)}`)} className="grid size-6 place-items-center rounded-lg text-slate-400 hover:bg-slate-200 hover:text-slate-700">
										<X className="size-3.5" />
									</button>
								</span>
							))}
							<Pop
								label="Agregar responsable"
								className={cn(fieldBtn, "text-slate-500")}
								button={
									<>
										<Plus className="size-4" />
										{task.assignees.length === 0 && "Sin responsable"}
									</>
								}
							>
								<PeopleList people={people} selected={task.assignees} onPick={(id) => acciones.patch(task.id, { assignees: task.assignees.includes(id) ? task.assignees.filter((x) => x !== id) : [...task.assignees, id] }, `asignó a ${nombre(id)}`)} />
							</Pop>
						</Row>
						<Row label="Fecha de vencimiento">
							<Pop
								className={cn(fieldBtn, isOverdue(task.dueDate, done) && "font-semibold text-rose-600", !task.dueDate && "text-slate-500")}
								button={
									<>
										<CalendarDays className="size-4" />
										{task.dueDate ? formatDay(task.dueDate) : "Sin fecha de vencimiento"}
									</>
								}
							>
								{(cerrar) => (
									<DueCalendar
										value={task.dueDate}
										onPick={(d) => {
											acciones.patch(task.id, { dueDate: d }, d ? `cambió el vencimiento a ${formatDay(d)}` : "quitó el vencimiento");
											cerrar();
										}}
									/>
								)}
							</Pop>
						</Row>
						<Row label="Prioridad">
							<Pop className={fieldBtn} button={<span className={cn("rounded-md px-2 py-0.5 text-xs font-semibold", PRIORITY_STYLE[task.priority])}>{PRIORITY_LABEL[task.priority]}</span>}>
								{(cerrar) => (
									<PriorityList
										value={task.priority}
										onPick={(p) => {
											acciones.patch(task.id, { priority: p }, `cambió la prioridad a ${PRIORITY_LABEL[p].toLowerCase()}`);
											cerrar();
										}}
									/>
								)}
							</Pop>
						</Row>
						<Row label="Causas">
							{task.cases.map((c) => (
								<span key={c.id} className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#E6F5F7] pl-2.5 pr-1 text-sm text-[#065F69]" title={`${c.titulo} — ${c.sub}`}>
									<Scale className="size-3.5" />
									<Link href={`/diseno/casos/${c.id}`} className="max-w-52 truncate font-medium hover:underline">
										#{c.id} · {c.titulo}
									</Link>
									<button type="button" aria-label={`Desvincular ${c.titulo}`} onClick={() => acciones.patch(task.id, { cases: task.cases.filter((x) => x.id !== c.id) }, "desvinculó una causa")} className="grid size-6 place-items-center rounded-lg hover:bg-white/70">
										<X className="size-3.5" />
									</button>
								</span>
							))}
							<Pop
								className={cn(fieldBtn, "text-slate-500")}
								button={
									<>
										<Plus className="size-4" />
										{task.cases.length === 0 && "Vincular causa"}
									</>
								}
							>
								{(cerrar) => (
									<Buscador
										items={CASOS_DEMO.filter((c) => !task.cases.some((x) => x.id === c.id))}
										texto={(c) => [`#${c.id} · ${c.titulo}`, c.sub]}
										placeholder="Cliente, #número o expediente..."
										vacio="No hay causas con eso."
										onPick={(c) => {
											acciones.patch(task.id, { cases: [...task.cases, c] }, `vinculó la causa ${c.titulo}`);
											cerrar();
										}}
									/>
								)}
							</Pop>
						</Row>
						<Row label="Leads">
							{task.leads.map((l) => (
								<span key={l.id} className="inline-flex h-9 items-center gap-1 rounded-xl bg-violet-50 pl-2.5 pr-1 text-sm text-violet-800" title={`${l.name} — ${l.sub}`}>
									<Contact className="size-3.5" />
									<Link href="/diseno/embudo" className="max-w-52 truncate font-medium hover:underline">
										{l.name}
									</Link>
									<button type="button" aria-label={`Desvincular ${l.name}`} onClick={() => acciones.patch(task.id, { leads: task.leads.filter((x) => x.id !== l.id) }, "desvinculó un lead")} className="grid size-6 place-items-center rounded-lg hover:bg-white/70">
										<X className="size-3.5" />
									</button>
								</span>
							))}
							<Pop
								className={cn(fieldBtn, "text-slate-500")}
								button={
									<>
										<Plus className="size-4" />
										{task.leads.length === 0 && "Vincular lead"}
									</>
								}
							>
								{(cerrar) => (
									<Buscador
										items={LEADS_DEMO.filter((l) => !task.leads.some((x) => x.id === l.id))}
										texto={(l) => [l.name, l.sub]}
										placeholder="Nombre, teléfono o número de lead..."
										vacio="No hay leads con eso."
										onPick={(l) => {
											acciones.patch(task.id, { leads: [...task.leads, l] }, `vinculó el lead ${l.name}`);
											cerrar();
										}}
									/>
								)}
							</Pop>
						</Row>
					</div>

					{!task.parentId && (
						<section className="space-y-2">
							<h3 className="text-sm font-semibold text-slate-900">Proyectos</h3>
							<div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 px-3 py-2">
								<span className="size-3 shrink-0 rounded-sm" style={{ backgroundColor: project.color }} />
								<span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-800">{project.name}</span>
								<Pop
									align="end"
									className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 hover:text-slate-900"
									button={
										<>
											{column?.name ?? "Sin sección"} <ChevronDown className="size-3.5" />
										</>
									}
								>
									{(cerrar) => (
										<div className="w-52">
											{columns.map((c) => (
												<MenuItem
													key={c.id}
													checked={c.id === task.columnId}
													onClick={() => {
														acciones.move(task.id, c.id, 0);
														cerrar();
													}}
												>
													{c.name}
												</MenuItem>
											))}
										</div>
									)}
								</Pop>
							</div>
						</section>
					)}

					<section className="space-y-2">
						<div className="flex items-center justify-between">
							<h3 className="text-sm font-semibold text-slate-900">Descripción</h3>
							<div className="flex items-center gap-2">
								<button
									type="button"
									onClick={ordenarConIA}
									disabled={ordenando || !description.trim()}
									title="Escribí un par de líneas como salgan y la IA las ordena en una descripción clara"
									className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-50 disabled:opacity-40"
								>
									{ordenando ? <Loader2 className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
									Ordenar con IA
								</button>
								<AnimatePresence>
									{descriptionDirty && (
										<motion.button
											initial={{ opacity: 0, scale: 0.8 }}
											animate={{ opacity: 1, scale: 1 }}
											exit={{ opacity: 0, scale: 0.8 }}
											type="button"
											onClick={() => {
												acciones.patch(task.id, { description }, "editó la descripción");
												toast.success("Descripción guardada");
											}}
											className="inline-flex h-8 items-center rounded-lg bg-[#07808E] px-3 text-xs font-semibold text-white hover:bg-[#065F69]"
										>
											Guardar
										</motion.button>
									)}
								</AnimatePresence>
							</div>
						</div>
						<textarea
							value={description}
							onChange={(ev) => setDescription(ev.target.value)}
							rows={Math.max(3, description.split("\n").length + 1)}
							placeholder="¿De qué se trata esta tarea? @ persona, # causa, $ lead, % negociación, - cierre"
							className={cn("w-full resize-none rounded-2xl border border-slate-200 bg-white px-3.5 py-3 text-sm leading-relaxed text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#09A4B5] focus:ring-4 focus:ring-[#09A4B5]/15", ordenando && "animate-pulse")}
						/>
					</section>

					<section
						aria-label="Adjuntos"
						className={cn("space-y-2 rounded-2xl transition", dropping && "ring-2 ring-[#09A4B5]/50 ring-offset-4")}
						onDragOver={(ev) => {
							if (!ev.dataTransfer.types.includes("Files")) return;
							ev.preventDefault();
							setDropping(true);
						}}
						onDragLeave={() => setDropping(false)}
						onDrop={(ev) => {
							ev.preventDefault();
							setDropping(false);
							subir(ev.dataTransfer.files);
						}}
					>
						<div className="flex items-center gap-2">
							<h3 className="text-sm font-semibold text-slate-900">
								Adjuntos {task.attachments.length > 0 && <span className="ml-1 font-normal tabular-nums text-slate-500">{task.attachments.length}</span>}
							</h3>
							<button type="button" onClick={() => fileInput.current?.click()} className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-slate-600 hover:bg-slate-100">
								<Paperclip className="size-3.5" /> Adjuntar
							</button>
							<input
								ref={fileInput}
								type="file"
								multiple
								hidden
								onChange={(ev) => {
									if (ev.target.files) subir(ev.target.files);
									ev.target.value = "";
								}}
							/>
						</div>
						{task.attachments.length === 0 ? (
							<p className="rounded-2xl border-2 border-dashed border-slate-200 px-4 py-5 text-center text-sm text-slate-500">Arrastrá archivos acá, pegalos o tocá Adjuntar.</p>
						) : (
							<>
								{fotos.length > 0 && (
									<ul className="grid grid-cols-3 gap-2">
										{fotos.map((f) => (
											<li key={f.id} className="group relative overflow-hidden rounded-xl">
												<div className="grid aspect-[4/3] place-items-center text-white/90" style={{ background: `linear-gradient(135deg, ${project.color}, #0f172a)` }}>
													<ImageIcon className="size-6" />
												</div>
												<span className="absolute inset-x-0 bottom-0 truncate bg-black/40 px-2 py-1 text-[11px] text-white">{f.fileName}</span>
												{f.cover && <span className="absolute top-1.5 left-1.5 rounded-md bg-white/90 px-1.5 text-[10px] font-semibold text-slate-700">Portada</span>}
												<span className="absolute top-1 right-1 rounded-lg bg-white/90 opacity-0 transition group-hover:opacity-100">{opcionesAdjunto(f)}</span>
											</li>
										))}
									</ul>
								)}
								{archivos.length > 0 && (
									<ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
										{archivos.map((f) => (
											<li key={f.id} className="flex items-center gap-3 px-3 py-2">
												<span className={cn("grid size-9 place-items-center rounded-xl", f.kind === "pdf" ? "bg-rose-50 text-rose-600" : f.kind === "audio" ? "bg-violet-50 text-violet-600" : "bg-blue-50 text-blue-600")}>
													{f.kind === "audio" ? <FileAudio className="size-4" /> : <FileText className="size-4" />}
												</span>
												<span className="min-w-0 flex-1">
													<span className="block truncate text-sm font-medium text-slate-800">{f.fileName}</span>
													<span className="text-xs text-slate-500">
														{f.size} · {nombre(f.uploadedBy)}
													</span>
												</span>
												{opcionesAdjunto(f)}
											</li>
										))}
									</ul>
								)}
							</>
						)}
					</section>

					{!task.parentId && (
						<section className="space-y-2">
							<div className="flex items-center gap-2">
								<h3 className="text-sm font-semibold text-slate-900">
									Subtareas
									{subtasks.length > 0 && (
										<span className="ml-1.5 font-normal tabular-nums text-slate-500">
											{subDone.length} de {subtasks.length} hechas
										</span>
									)}
								</h3>
								<button type="button" aria-label="Agregar subtarea" onClick={() => subInput.current?.focus()} className={cn(btn.icon, "size-8")}>
									<Plus className="size-4" />
								</button>
							</div>
							{subtasks.length > 0 && (
								<div className="h-1.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label="Avance de las subtareas" aria-valuemin={0} aria-valuemax={subtasks.length} aria-valuenow={subDone.length}>
									<motion.div className="h-full rounded-full bg-gradient-to-r from-[#09A4B5] to-emerald-500" animate={{ width: `${(subDone.length / subtasks.length) * 100}%` }} />
								</div>
							)}
							<ul className="divide-y divide-slate-100">
								<AnimatePresence initial={false}>
									{subPend.map((s) => (
										<motion.li key={s.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, x: 20 }} className="flex items-center gap-2.5 py-2">
											<CompleteToggle done={false} label={`Completar "${s.title}"`} onClick={() => toggleSub(s.id, true)} />
											<button type="button" onClick={() => onOpenTask(s.id)} className="min-w-0 flex-1 truncate text-left text-sm text-slate-800 hover:underline">
												{s.title}
											</button>
											{s.assignees[0] && <Avatar name={nombre(s.assignees[0])} size="sm" />}
										</motion.li>
									))}
								</AnimatePresence>
							</ul>
							<form
								onSubmit={(ev) => {
									ev.preventDefault();
									const t = subtarea.trim();
									if (!t) return;
									acciones.add(project.id, task.columnId, { title: t }, false, task.id);
									setSubtarea("");
								}}
							>
								<input
									ref={subInput}
									value={subtarea}
									onChange={(ev) => setSubtarea(ev.target.value)}
									placeholder="Agregar subtarea"
									aria-label="Agregar subtarea"
									className="w-full border-b border-slate-200 bg-transparent py-2 text-sm outline-none placeholder:text-slate-400 focus:border-[#09A4B5]"
								/>
							</form>
							{subDone.length > 0 && (
								<div>
									<button type="button" onClick={() => setVerHechas((v) => !v)} className="inline-flex items-center gap-1 py-1 text-xs font-medium text-slate-500 hover:text-slate-900">
										<ChevronDown className={cn("size-3.5 transition-transform", !verHechas && "-rotate-90")} />
										Hechas ({subDone.length})
									</button>
									<AnimatePresence initial={false}>
										{verHechas && (
											<motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
												{subDone.map((s) => (
													<li key={s.id} className="flex items-center gap-2.5 py-1.5">
														<CompleteToggle done label={`Reabrir "${s.title}"`} onClick={() => toggleSub(s.id, false)} />
														<button type="button" onClick={() => onOpenTask(s.id)} className="min-w-0 flex-1 truncate text-left text-sm text-slate-500 line-through hover:underline">
															{s.title}
														</button>
													</li>
												))}
											</motion.ul>
										)}
									</AnimatePresence>
								</div>
							)}
						</section>
					)}
				</div>

				<section className="border-t border-slate-100 bg-slate-50/70 px-6 py-4">
					<div className="flex items-center gap-1">
						{(
							[
								["comments", "Comentarios"],
								["all", "Toda la actividad"],
							] as const
						).map(([key, label]) => (
							<button key={key} type="button" onClick={() => setFeedTab(key)} aria-pressed={feedTab === key} className={cn("relative rounded-lg px-2.5 py-1 text-xs font-semibold", feedTab === key ? "text-[#065F69]" : "text-slate-500 hover:text-slate-900")}>
								{feedTab === key && <motion.span layoutId={`feed-${feedId}`} className="absolute inset-0 rounded-lg bg-[#E6F5F7]" />}
								<span className="relative">{label}</span>
							</button>
						))}
						<button type="button" onClick={() => setNewestFirst((v) => !v)} className="ml-auto inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900">
							<ArrowDownUp className="size-3.5" />
							{newestFirst ? "Más recientes" : "Más antiguas"}
						</button>
					</div>
					<ol className="mt-3 space-y-4">
						{feed.length === 0 && <li className="py-3 text-center text-sm text-slate-500">Todavía no hay comentarios.</li>}
						<AnimatePresence initial={false}>
							{feed.map((item) =>
								item.kind === "activity" ? (
									<motion.li key={`a${item.a.id}`} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2 text-sm">
										<Avatar name={nombre(item.a.actorId)} size="sm" />
										<span className="min-w-0 flex-1 text-slate-500">
											<span className="font-medium text-slate-800">{nombre(item.a.actorId)}</span> {item.a.text}
											<span className="ml-1.5 text-xs">· {ago(item.at)}</span>
										</span>
									</motion.li>
								) : (
									<motion.li key={`c${item.c.id}`} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-1">
										<div className="flex items-center gap-2 text-sm">
											<Avatar name={nombre(item.c.authorId)} size="sm" />
											<span className="font-semibold text-slate-800">{nombre(item.c.authorId)}</span>
											<span className="text-xs text-slate-500">{ago(item.at)}</span>
											{item.c.authorId === YO && (
												<button type="button" onClick={() => acciones.archiveComment(task.id, item.c.id)} className="ml-auto text-xs text-slate-500 hover:text-rose-600">
													Archivar
												</button>
											)}
										</div>
										<p className="ml-9 rounded-2xl rounded-tl-md bg-white px-3 py-2 text-sm text-slate-700 shadow-sm ring-1 ring-slate-100">{item.c.text}</p>
									</motion.li>
								),
							)}
						</AnimatePresence>
					</ol>
				</section>
			</div>

			<footer className="border-t border-slate-100 bg-white px-4 py-3">
				<form
					className="relative"
					onSubmit={(ev) => {
						ev.preventDefault();
						enviar();
					}}
				>
					<textarea
						value={comment}
						onChange={(ev) => setComment(ev.target.value)}
						onKeyDown={(ev) => {
							if (ev.key === "Enter" && !ev.shiftKey) {
								ev.preventDefault();
								enviar();
							}
						}}
						rows={2}
						placeholder="Escribí un comentario... @ persona, # causa, $ lead, % negociación, - cierre"
						aria-label="Comentario"
						className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 pr-12 text-sm outline-none placeholder:text-slate-400 focus:border-[#09A4B5] focus:ring-4 focus:ring-[#09A4B5]/15"
					/>
					<button type="submit" disabled={!comment.trim()} aria-label="Enviar comentario" title="Enviar comentario" className="absolute right-2 bottom-3 grid size-8 place-items-center rounded-full bg-[#07808E] text-white transition hover:bg-[#065F69] disabled:opacity-40">
						<ArrowUp className="size-4" />
					</button>
				</form>
			</footer>
			{dialog}
		</div>
	);
}
