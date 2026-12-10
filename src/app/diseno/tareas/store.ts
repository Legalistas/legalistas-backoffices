"use client";

// Estado de la demo de Tareas: vive en memoria del navegador y se comparte entre
// el inicio, los tableros y la pantalla de equipos (se pierde al recargar).
import { useSyncExternalStore } from "react";
import { type Adjunto, type Estado, estadoInicial, type Prioridad, type Privacidad, type Proyecto, type RolEquipo, type RolProyecto, type Tarea, todayKey, YO } from "./datos";

let estado: Estado | null = null;
let dia = "";
const oyentes = new Set<() => void>();

const leer = () => {
	if (!estado || dia !== todayKey()) {
		estado = estadoInicial();
		dia = todayKey();
	}
	return estado;
};
const suscribir = (fn: () => void) => {
	oyentes.add(fn);
	return () => oyentes.delete(fn);
};

export function useTareas() {
	return useSyncExternalStore(suscribir, leer, leer);
}

function set(fn: (e: Estado) => Estado) {
	estado = fn(leer());
	for (const o of oyentes) o();
}

const ahora = () => new Date().toISOString();
let seq = 50_000;
const nuevoId = () => ++seq;

const registrar = (t: Tarea, text: string): Tarea => ({
	...t,
	updatedAt: ahora(),
	activity: [...t.activity, { id: nuevoId(), actorId: YO, text, at: ahora() }],
});

const mapTask = (e: Estado, id: number, fn: (t: Tarea) => Tarea): Estado => ({ ...e, tasks: e.tasks.map((t) => (t.id === id ? fn(t) : t)) });

/** Posición para quedar en `index` entre `hermanas` (ordenadas). */
const posicionEn = (hermanas: number[], index: number) => {
	if (hermanas.length === 0) return 1;
	if (index <= 0) return hermanas[0] - 1;
	if (index >= hermanas.length) return hermanas[hermanas.length - 1] + 1;
	return (hermanas[index - 1] + hermanas[index]) / 2;
};

export const columnasDe = (e: Estado, projectId: number) => e.columns.filter((c) => c.projectId === projectId).sort((a, b) => a.position - b.position);

export interface NuevaTarea {
	title: string;
	assigneeIds?: number[];
	dueDate?: string | null;
	priority?: Prioridad;
	description?: string;
}

export const acciones = {
	/** Completa o reabre. Si el tablero tiene una sección que completa, la tarea pasa ahí. Devuelve la sección anterior para deshacer. */
	toggle(id: number, completed: boolean) {
		const e = leer();
		const t = e.tasks.find((x) => x.id === id);
		if (!t) return null;
		const antes = { columnId: t.columnId, position: t.position };
		let destino: number | null = null;
		if (completed && t.parentId === null) {
			const done = columnasDe(e, t.projectId).find((c) => c.isDone);
			if (done && done.id !== t.columnId) destino = done.id;
		}
		set((s) =>
			mapTask(s, id, (x) =>
				registrar(
					{ ...x, completedAt: completed ? ahora() : null, ...(destino ? { columnId: destino, position: Math.min(0, ...s.tasks.filter((y) => y.columnId === destino).map((y) => y.position)) - 1 } : {}) },
					completed ? "marcó como finalizada" : "reabrió la tarea",
				),
			),
		);
		return { movedTo: destino, antes };
	},
	restaurar(id: number, columnId: number, position: number) {
		set((s) => mapTask(s, id, (x) => registrar({ ...x, columnId, position, completedAt: null }, "reabrió la tarea")));
	},
	patch(id: number, patch: Partial<Tarea>, nota?: string) {
		set((s) => mapTask(s, id, (x) => (nota ? registrar({ ...x, ...patch }, nota) : { ...x, ...patch, updatedAt: ahora() })));
	},
	move(id: number, columnId: number, index: number) {
		set((s) => {
			const col = s.columns.find((c) => c.id === columnId);
			const t = s.tasks.find((x) => x.id === id);
			if (!col || !t) return s;
			const hermanas = s.tasks
				.filter((x) => x.columnId === columnId && x.parentId === null && x.id !== id)
				.map((x) => x.position)
				.sort((a, b) => a - b);
			const position = posicionEn(hermanas, index);
			const prev = s.columns.find((c) => c.id === t.columnId);
			let completedAt = t.completedAt;
			if (col.isDone && !completedAt) completedAt = ahora();
			if (!col.isDone && prev?.isDone) completedAt = null;
			const movida = col.id !== t.columnId;
			return mapTask(s, id, (x) => {
				const y = { ...x, columnId, position, completedAt };
				return movida ? registrar(y, `movió la tarea a «${col.name}»`) : y;
			});
		});
	},
	add(projectId: number, columnId: number | null, input: NuevaTarea, atStart = false, parentId: number | null = null) {
		const id = nuevoId();
		set((s) => {
			const col = columnId ?? columnasDe(s, projectId)[0]?.id;
			if (col === undefined) return s;
			const hermanas = s.tasks.filter((x) => x.columnId === col && x.parentId === parentId).map((x) => x.position);
			const position = hermanas.length === 0 ? 1 : atStart ? Math.min(...hermanas) - 1 : Math.max(...hermanas) + 1;
			const nueva: Tarea = {
				id,
				projectId,
				columnId: col,
				position,
				parentId,
				title: input.title,
				description: input.description ?? "",
				assignees: input.assigneeIds ?? [],
				dueDate: input.dueDate ?? null,
				priority: input.priority ?? "MEDIUM",
				completedAt: null,
				createdAt: ahora(),
				updatedAt: ahora(),
				createdBy: YO,
				likes: [],
				cases: [],
				leads: [],
				attachments: [],
				comments: [],
				activity: [{ id: nuevoId(), actorId: YO, text: parentId ? "creó esta subtarea" : "creó esta tarea", at: ahora() }],
			};
			return { ...s, tasks: [...s.tasks, nueva] };
		});
		return id;
	},
	archive(id: number) {
		const t = leer().tasks.find((x) => x.id === id);
		set((s) => ({ ...s, tasks: s.tasks.filter((x) => x.id !== id && x.parentId !== id) }));
		return t;
	},
	devolver(t: Tarea) {
		set((s) => ({ ...s, tasks: [...s.tasks, t] }));
	},
	like(id: number) {
		set((s) => mapTask(s, id, (x) => ({ ...x, likes: x.likes.includes(YO) ? x.likes.filter((l) => l !== YO) : [...x.likes, YO] })));
	},
	comment(id: number, text: string) {
		set((s) => mapTask(s, id, (x) => ({ ...x, updatedAt: ahora(), comments: [...x.comments, { id: nuevoId(), authorId: YO, text, at: ahora() }] })));
	},
	archiveComment(id: number, commentId: number) {
		set((s) => mapTask(s, id, (x) => ({ ...x, comments: x.comments.filter((c) => c.id !== commentId) })));
	},
	attach(id: number, files: { fileName: string; size: string; kind: Adjunto["kind"] }[]) {
		set((s) => mapTask(s, id, (x) => registrar({ ...x, attachments: [...x.attachments, ...files.map((f) => ({ ...f, id: nuevoId(), uploadedBy: YO }))] }, files.length === 1 ? `adjuntó ${files[0].fileName}` : `adjuntó ${files.length} archivos`)));
	},
	detach(id: number, adjuntoId: number) {
		set((s) => mapTask(s, id, (x) => ({ ...x, attachments: x.attachments.filter((a) => a.id !== adjuntoId) })));
	},
	setCover(id: number, adjuntoId: number, on: boolean) {
		set((s) => mapTask(s, id, (x) => ({ ...x, attachments: x.attachments.map((a) => ({ ...a, cover: a.id === adjuntoId ? on : on ? false : a.cover })) })));
	},

	// Secciones
	addColumn(projectId: number, name: string, besideId?: number, side?: "left" | "right") {
		const id = nuevoId();
		set((s) => {
			const cols = columnasDe(s, projectId);
			let index = cols.length;
			if (besideId) {
				const i = cols.findIndex((c) => c.id === besideId);
				index = side === "left" ? i : i + 1;
			}
			const position = posicionEn(
				cols.map((c) => c.position),
				index,
			);
			return { ...s, columns: [...s.columns, { id, projectId, name, position, isDone: false }] };
		});
		return id;
	},
	renameColumn(id: number, name: string) {
		set((s) => ({ ...s, columns: s.columns.map((c) => (c.id === id ? { ...c, name } : c)) }));
	},
	setColumnDone(id: number, isDone: boolean) {
		set((s) => ({ ...s, columns: s.columns.map((c) => (c.id === id ? { ...c, isDone } : c)) }));
	},
	archiveColumn(id: number) {
		set((s) => ({ ...s, columns: s.columns.filter((c) => c.id !== id) }));
	},
	moveColumn(id: number, index: number) {
		set((s) => {
			const c = s.columns.find((x) => x.id === id);
			if (!c) return s;
			const otras = columnasDe(s, c.projectId).filter((x) => x.id !== id);
			const position = posicionEn(
				otras.map((x) => x.position),
				index,
			);
			return { ...s, columns: s.columns.map((x) => (x.id === id ? { ...x, position } : x)) };
		});
	},

	// Proyectos
	addProject(teamId: number, p: Pick<Proyecto, "name" | "privacy" | "color" | "icon">) {
		const id = nuevoId();
		set((s) => ({
			...s,
			projects: [...s.projects, { ...p, id, teamId, description: "", members: p.privacy === "PRIVATE" ? [{ userId: YO, role: "ADMIN" }] : [] }],
			columns: [...s.columns, ...["Por hacer", "En curso", "En revisión", "Hecho"].map((name, i) => ({ id: nuevoId(), projectId: id, name, position: i, isDone: i === 3 }))],
		}));
		return id;
	},
	updateProject(id: number, patch: Partial<Proyecto>) {
		set((s) => ({ ...s, projects: s.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
	},
	archiveProject(id: number) {
		set((s) => ({ ...s, projects: s.projects.filter((p) => p.id !== id) }));
	},
	setPrivacy(id: number, privacy: Privacidad) {
		acciones.updateProject(id, { privacy });
	},
	setProjectMember(projectId: number, userId: number, role: RolProyecto) {
		set((s) => ({
			...s,
			projects: s.projects.map((p) =>
				p.id === projectId ? { ...p, members: p.members.some((m) => m.userId === userId) ? p.members.map((m) => (m.userId === userId ? { ...m, role } : m)) : [...p.members, { userId, role }] } : p,
			),
		}));
	},
	removeProjectMember(projectId: number, userId: number) {
		set((s) => ({ ...s, projects: s.projects.map((p) => (p.id === projectId ? { ...p, members: p.members.filter((m) => m.userId !== userId) } : p)) }));
	},

	// Equipos
	addTeam(name: string) {
		const id = nuevoId();
		set((s) => ({ ...s, teams: [...s.teams, { id, name, members: [{ userId: YO, role: "ADMIN" }] }] }));
		return id;
	},
	renameTeam(id: number, name: string) {
		set((s) => ({ ...s, teams: s.teams.map((t) => (t.id === id ? { ...t, name } : t)) }));
	},
	setTeamMember(teamId: number, userId: number, role: RolEquipo) {
		set((s) => ({
			...s,
			teams: s.teams.map((t) =>
				t.id === teamId ? { ...t, members: t.members.some((m) => m.userId === userId) ? t.members.map((m) => (m.userId === userId ? { ...m, role } : m)) : [...t.members, { userId, role }] } : t,
			),
		}));
	},
	removeTeamMember(teamId: number, userId: number) {
		set((s) => ({ ...s, teams: s.teams.map((t) => (t.id === teamId ? { ...t, members: t.members.filter((m) => m.userId !== userId) } : t)) }));
	},
};
