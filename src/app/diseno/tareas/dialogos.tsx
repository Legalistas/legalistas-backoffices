"use client";

// Diálogos de la demo de Tareas: nuevo proyecto, editar proyecto, crear tarea
// (desde el inicio) y compartir el tablero.
import { Lock, Trash2, UserPlus, Users, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Avatar, btn } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { type Privacidad, PROJECT_COLORS, type Proyecto, ROL_PROYECTO, type RolProyecto, YO } from "./datos";
import { Campo, inputCls, Modal, PeopleList, Pop, ProjectBadge, ProjectLookPicker, Selector, useConfirm } from "./piezas";
import { acciones, columnasDe, useTareas } from "./store";

/** Crea un proyecto en un equipo y abre su tablero. `teams` null = cerrado. */
export function NewProjectDialog({ teams, onClose }: { teams: { id: number; name: string }[] | null; onClose: () => void }) {
	const router = useRouter();
	const [teamId, setTeamId] = useState<number | null>(null);
	const [name, setName] = useState("");
	const [privacy, setPrivacy] = useState<Privacidad>("TEAM");
	const [color, setColor] = useState(PROJECT_COLORS[0]);
	const [icon, setIcon] = useState("board");

	const abierto = teams !== null;
	// biome-ignore lint/correctness/useExhaustiveDependencies: solo al abrir o cerrar.
	useEffect(() => {
		setTeamId(teams?.[0]?.id ?? null);
		if (!teams) {
			setName("");
			setPrivacy("TEAM");
			setColor(PROJECT_COLORS[0]);
			setIcon("board");
		}
	}, [abierto]);

	const team = teams?.find((t) => t.id === teamId) ?? null;

	return (
		<Modal open={teams !== null} onClose={onClose} title="Nuevo proyecto" description="Arranca con las columnas Por hacer, En curso, En revisión y Hecho. Después podés agregar más.">
			<form
				className="space-y-5"
				onSubmit={(e) => {
					e.preventDefault();
					if (!team || !name.trim()) return;
					const id = acciones.addProject(team.id, { name: name.trim(), privacy, color, icon });
					toast.success("Proyecto creado");
					onClose();
					router.push(`/diseno/tareas/${id}`);
				}}
			>
				<div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
					<ProjectBadge color={color} icon={icon} size="lg" />
					<div className="min-w-0">
						<p className="truncate font-semibold text-slate-900">{name.trim() || "Tu proyecto"}</p>
						<p className="text-xs text-slate-500">{team ? `Equipo ${team.name}` : "Elegí un equipo"}</p>
					</div>
				</div>
				<Campo label="Nombre" htmlFor="project-name">
					<input id="project-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej.: Escritos de octubre" maxLength={160} className={inputCls} />
				</Campo>
				{teams && teams.length > 1 && (
					<Campo label="Equipo" htmlFor="project-team">
						<Selector id="project-team" value={String(teamId ?? "")} onChange={(v) => setTeamId(Number(v))} options={teams.map((t) => ({ value: String(t.id), label: t.name }))} />
					</Campo>
				)}
				<Campo label="Quién lo ve" htmlFor="project-privacy">
					<Selector
						id="project-privacy"
						value={privacy}
						onChange={setPrivacy}
						options={[
							{ value: "TEAM", label: `Todo el equipo ${team ? team.name : ""}` },
							{ value: "PRIVATE", label: "Solo las personas que agregues" },
						]}
					/>
				</Campo>
				<ProjectLookPicker color={color} icon={icon} onColor={setColor} onIcon={setIcon} />
				<div className="flex justify-end">
					<button type="submit" disabled={!name.trim() || !team} className={cn(btn.primary, "disabled:pointer-events-none disabled:opacity-50")}>
						Crear proyecto
					</button>
				</div>
			</form>
		</Modal>
	);
}

/** Nombre, descripción, color e ícono; y eliminar el proyecto. */
export function ProjectSettingsDialog({ project, onClose, onArchived }: { project: Proyecto | null; onClose: () => void; onArchived?: () => void }) {
	const [name, setName] = useState("");
	const [description, setDescription] = useState("");
	const [color, setColor] = useState(PROJECT_COLORS[0]);
	const [icon, setIcon] = useState("board");
	const { confirm, dialog } = useConfirm();

	useEffect(() => {
		if (!project) return;
		setName(project.name);
		setDescription(project.description);
		setColor(project.color);
		setIcon(project.icon);
	}, [project]);

	return (
		<>
			<Modal open={!!project} onClose={onClose} title="Editar proyecto" description="Nombre, descripción, color e ícono del tablero.">
				<form
					className="space-y-5"
					onSubmit={(e) => {
						e.preventDefault();
						if (!project || !name.trim()) return;
						acciones.updateProject(project.id, { name: name.trim(), description: description.trim(), color, icon });
						toast.success("Proyecto actualizado");
						onClose();
					}}
				>
					<Campo label="Nombre" htmlFor="settings-name">
						<input id="settings-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={160} className={inputCls} />
					</Campo>
					<Campo label="Descripción" htmlFor="settings-description">
						<textarea id="settings-description" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="Para qué es este tablero" className={cn(inputCls, "h-auto py-2.5")} />
					</Campo>
					<ProjectLookPicker color={color} icon={icon} onColor={setColor} onIcon={setIcon} />
					<div className="flex flex-wrap items-center justify-between gap-2">
						<button
							type="button"
							className={cn(btn.ghost, "hover:bg-rose-50 hover:text-rose-700")}
							onClick={async () => {
								if (!project) return;
								const ok = await confirm({ title: "Eliminar proyecto", description: `"${project.name}" deja de aparecer en el inicio y en los equipos. Sus tareas no se pierden.`, confirmLabel: "Eliminar" });
								if (!ok) return;
								acciones.archiveProject(project.id);
								toast.success("Proyecto eliminado");
								onClose();
								onArchived?.();
							}}
						>
							<Trash2 className="size-4" /> Eliminar proyecto
						</button>
						<button type="submit" disabled={!name.trim()} className={cn(btn.primary, "disabled:opacity-50")}>
							Guardar
						</button>
					</div>
				</form>
			</Modal>
			{dialog}
		</>
	);
}

/** "Crear tarea" del inicio: va a la primera columna del proyecto elegido, asignada a vos. */
export function NewTaskDialog({ open, projects, onClose }: { open: boolean; projects: Proyecto[]; onClose: () => void }) {
	const e = useTareas();
	const [title, setTitle] = useState("");
	const [projectId, setProjectId] = useState("");
	const [dueDate, setDueDate] = useState("");
	useEffect(() => {
		if (open) {
			setTitle("");
			setDueDate("");
			setProjectId(String(projects[0]?.id ?? ""));
		}
	}, [open, projects]);
	return (
		<Modal open={open} onClose={onClose} title="Crear tarea" description="Queda asignada a vos, en la primera columna del proyecto.">
			<form
				className="space-y-5"
				onSubmit={(ev) => {
					ev.preventDefault();
					const pid = Number(projectId);
					if (!title.trim() || !pid) return;
					acciones.add(pid, columnasDe(e, pid)[0]?.id ?? null, { title: title.trim(), assigneeIds: [YO], dueDate: dueDate || null });
					toast.success("Tarea creada");
					onClose();
				}}
			>
				<Campo label="Tarea" htmlFor="task-title">
					<input id="task-title" autoFocus value={title} onChange={(ev) => setTitle(ev.target.value)} placeholder="Ej.: Llamar al perito" className={inputCls} />
				</Campo>
				<Campo label="Proyecto" htmlFor="task-project">
					<Selector id="task-project" value={projectId} onChange={setProjectId} options={projects.map((p) => ({ value: String(p.id), label: p.name }))} />
				</Campo>
				<Campo label="Vence" htmlFor="task-due">
					<input id="task-due" type="date" value={dueDate} onChange={(ev) => setDueDate(ev.target.value)} className={inputCls} />
				</Campo>
				<div className="flex justify-end">
					<button type="submit" disabled={!title.trim() || !projectId} className={cn(btn.primary, "disabled:opacity-50")}>
						Crear tarea
					</button>
				</div>
			</form>
		</Modal>
	);
}

/** "Compartir": quién ve el tablero; agregar y quitar personas. */
export function ShareDialog({ open, projectId, onClose }: { open: boolean; projectId: number; onClose: () => void }) {
	const e = useTareas();
	const project = e.projects.find((p) => p.id === projectId);
	if (!project) return null;
	const team = e.teams.find((t) => t.id === project.teamId);
	const nombre = (id: number) => e.people.find((p) => p.id === id)?.name ?? "Sin nombre";
	const conAcceso = new Set([...project.members.map((m) => m.userId), ...(project.privacy === "TEAM" ? (team?.members.map((m) => m.userId) ?? []) : []), ...e.direction.map((d) => d.userId)]);
	const candidatos = e.people.filter((p) => !conAcceso.has(p.id));

	return (
		<Modal open={open} onClose={onClose} title={`Compartir ${project.name}`} description="Quién ve este tablero y qué puede hacer." className="max-w-lg">
			<div className="space-y-5">
				<div className="flex flex-wrap items-center gap-3">
					<span className="text-sm font-semibold text-slate-700">Lo ven</span>
					<Selector
						label="Quién lo ve"
						className="w-auto flex-1"
						value={project.privacy}
						onChange={(v) => {
							acciones.setPrivacy(project.id, v);
							toast.success(v === "PRIVATE" ? "Ahora lo ven solo las personas agregadas" : "Ahora lo ve todo el equipo");
						}}
						options={[
							{ value: "TEAM", label: `Todo el equipo${team ? ` ${team.name}` : ""}` },
							{ value: "PRIVATE", label: "Solo las personas agregadas" },
						]}
					/>
				</div>

				<Pop
					className={cn(btn.secondary, "h-10")}
					button={
						<>
							<UserPlus className="size-4" /> Agregar persona
						</>
					}
				>
					{(cerrar) => (
						<PeopleList
							people={candidatos}
							selected={[]}
							onPick={(id) => {
								acciones.setProjectMember(project.id, id, "EDITOR");
								toast.success("Persona agregada al tablero");
								cerrar();
							}}
						/>
					)}
				</Pop>

				<section>
					<h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Personas agregadas · {project.members.length}</h3>
					{project.members.length === 0 ? (
						<p className="py-2 text-sm text-slate-500">Nadie agregado a mano.</p>
					) : (
						<ul className="divide-y divide-slate-100">
							{project.members.map((m) => (
								<li key={m.userId} className="flex items-center gap-3 py-2">
									<Avatar name={nombre(m.userId)} size="sm" />
									<span className="min-w-0 flex-1 truncate text-sm font-medium">{nombre(m.userId)}</span>
									<Selector
										label={`Rol de ${nombre(m.userId)}`}
										className="h-9 w-32 text-xs"
										value={m.role}
										onChange={(r: RolProyecto) => {
											acciones.setProjectMember(project.id, m.userId, r);
											toast.success("Rol actualizado");
										}}
										options={(Object.keys(ROL_PROYECTO) as RolProyecto[]).map((r) => ({ value: r, label: ROL_PROYECTO[r] }))}
									/>
									<button
										type="button"
										aria-label={`Quitar a ${nombre(m.userId)}`}
										className={cn(btn.icon, "size-9 hover:bg-rose-50 hover:text-rose-700")}
										onClick={() => {
											acciones.removeProjectMember(project.id, m.userId);
											toast.success("Persona quitada del tablero");
										}}
									>
										<X className="size-4" />
									</button>
								</li>
							))}
						</ul>
					)}
				</section>

				{project.privacy === "TEAM" && team && team.members.length > 0 && (
					<section>
						<h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
							<Users className="size-3.5" /> Por el equipo {team.name} · {team.members.length}
						</h3>
						<ul className="max-h-56 divide-y divide-slate-100 overflow-y-auto [scrollbar-width:thin]">
							{team.members.map((m) => (
								<li key={m.userId} className="flex items-center gap-3 py-2">
									<Avatar name={nombre(m.userId)} size="sm" />
									<span className="min-w-0 flex-1 truncate text-sm">{nombre(m.userId)}</span>
									<span className="text-xs text-slate-500">{m.role === "ADMIN" ? "Administra" : "Edita"}</span>
								</li>
							))}
						</ul>
						<p className="mt-2 text-xs text-slate-500">Para que alguien del equipo deje de verlo, cambiá arriba a "Solo las personas agregadas" y quitalo de la lista.</p>
					</section>
				)}
				{project.privacy === "PRIVATE" && (
					<p className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">
						<Lock className="size-3.5" /> Privado: el equipo no lo ve si no lo agregás.
					</p>
				)}

				<section>
					<h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Dirección (ve y edita todo)</h3>
					<ul className="divide-y divide-slate-100">
						{e.direction.map((d) => (
							<li key={d.userId} className="flex items-center gap-3 py-2">
								<Avatar name={nombre(d.userId)} size="sm" />
								<span className="min-w-0 flex-1 truncate text-sm">{nombre(d.userId)}</span>
								<span className="text-xs text-slate-500">Ve y edita todo</span>
							</li>
						))}
					</ul>
				</section>
			</div>
		</Modal>
	);
}
