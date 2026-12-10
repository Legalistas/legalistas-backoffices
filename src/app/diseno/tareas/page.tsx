"use client";

import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { BarChart3, CalendarDays, Check, ChevronRight, Home, Lock, PartyPopper, Plus, Settings2, Star, Users } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Avatar, btn, Card, CardTitle, Chip, EmptyState, Progress, StatCard, Tabs } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { formatDay, type Proyecto, type Tarea, todayKey, YO } from "./datos";
import { NewProjectDialog, NewTaskDialog, ProjectSettingsDialog } from "./dialogos";
import { AvatarStack, CompleteToggle, ProjectBadge } from "./piezas";
import { acciones, useTareas } from "./store";

type Vista = "inicio" | "estadisticas";
type TabMias = "upcoming" | "late" | "done";
type Agrupar = "todos" | "equipo" | "favoritos";

const saludo = () => {
	const h = new Date().getHours();
	return h < 12 ? "Buenos días" : h < 20 ? "Buenas tardes" : "Buenas noches";
};
const DOS_SEMANAS = 14 * 86_400_000;
const SEMANA = 7 * 86_400_000;

export default function TareasInicio() {
	const e = useTareas();
	const [vista, setVista] = useState<Vista>("inicio");
	const [tab, setTab] = useState<TabMias>("upcoming");
	const [agrupar, setAgrupar] = useState<Agrupar>("todos");
	const [nuevoProyecto, setNuevoProyecto] = useState(false);
	const [nuevaTarea, setNuevaTarea] = useState(false);
	const [editando, setEditando] = useState<Proyecto | null>(null);
	const yo = e.people.find((p) => p.id === YO);
	const hoy = todayKey();

	const proyectos = e.projects;
	const misEquipos = e.teams.filter((t) => t.members.some((m) => m.userId === YO));
	const puedoCrear = e.teams.filter((t) => t.members.some((m) => m.userId === YO && m.role === "ADMIN") || e.direction.some((d) => d.userId === YO));
	const projectById = (id: number) => e.projects.find((p) => p.id === id);
	const top = e.tasks.filter((t) => t.parentId === null && projectById(t.projectId));
	const abiertas = (pid: number) => top.filter((t) => t.projectId === pid && !t.completedAt).length;

	const listas = useMemo(() => {
		const mias = top.filter((t) => t.assignees.includes(YO));
		const open = mias.filter((t) => !t.completedAt).sort((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"));
		const late = (t: Tarea) => !!t.dueDate && t.dueDate < hoy;
		return {
			upcoming: open.filter((t) => !late(t)),
			late: open.filter(late),
			done: mias.filter((t) => t.completedAt && Date.now() - new Date(t.completedAt).getTime() < DOS_SEMANAS).sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? "")),
		};
	}, [top, hoy]);

	const hechasSemana = top.filter((t) => t.assignees.includes(YO) && t.completedAt && Date.now() - new Date(t.completedAt).getTime() < SEMANA).length;
	const colaboradores = new Set(misEquipos.flatMap((t) => t.members.map((m) => m.userId)).filter((id) => id !== YO)).size;

	const personas = useMemo(() => {
		const ids = [...new Set(misEquipos.flatMap((t) => t.members.map((m) => m.userId)))];
		return ids
			.map((id) => {
				const suyas = top.filter((t) => t.assignees.includes(id));
				return {
					id,
					name: e.people.find((p) => p.id === id)?.name ?? "Sin nombre",
					overdue: suyas.filter((t) => !t.completedAt && t.dueDate && t.dueDate < hoy).length,
					done: suyas.filter((t) => t.completedAt && Date.now() - new Date(t.completedAt).getTime() < DOS_SEMANAS).length,
					upcoming: suyas.filter((t) => !t.completedAt && !(t.dueDate && t.dueDate < hoy)).length,
				};
			})
			.sort((a, b) => b.overdue - a.overdue || a.name.localeCompare(b.name));
	}, [misEquipos, top, e.people, hoy]);

	const toggle = (t: Tarea) => {
		const r = acciones.toggle(t.id, !t.completedAt);
		if (!t.completedAt) toast.success("Tarea finalizada", { action: r ? { label: "Deshacer", onClick: () => acciones.restaurar(t.id, r.antes.columnId, r.antes.position) } : undefined });
	};

	const shown = listas[tab];
	const fecha = new Date().toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });

	return (
		<div className="space-y-6">
			<motion.header initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-end justify-between gap-4">
				<div>
					<p className="text-sm font-semibold text-[#07707C] first-letter:uppercase">{fecha}</p>
					<h1 className="text-3xl font-bold tracking-tight text-slate-900">
						{saludo()}, {yo?.name.split(" ")[0]}
					</h1>
					<p className="mt-1 text-[15px] text-slate-600">Tus tareas y los tableros de tus equipos.</p>
				</div>
				<div className="flex flex-wrap items-center gap-2">
					<div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-full bg-white px-4 py-2.5 text-sm text-slate-600 shadow-sm ring-1 ring-slate-200/80">
						<span className="font-semibold text-slate-900">Mi semana</span>
						<span className="inline-flex items-center gap-1.5 tabular-nums">
							<Check className="size-4 text-emerald-600" />
							{hechasSemana} {hechasSemana === 1 ? "tarea finalizada" : "tareas finalizadas"}
						</span>
						<span className="inline-flex items-center gap-1.5 tabular-nums">
							<Users className="size-4 text-[#07808E]" />
							{colaboradores} {colaboradores === 1 ? "colaborador" : "colaboradores"}
						</span>
					</div>
					<Link href="/diseno/tareas/equipos" className={btn.secondary}>
						<Users className="size-4" /> Equipos y personas
					</Link>
				</div>
			</motion.header>

			<Tabs
				value={vista}
				onChange={setVista}
				options={[
					{ value: "inicio", label: "Inicio" },
					{ value: "estadisticas", label: "Estadísticas" },
				]}
			/>

			<AnimatePresence mode="wait">
				{vista === "inicio" ? (
					<motion.div key="inicio" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-6">
						<div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
							{/* Mis tareas */}
							<Card index={1} className="flex flex-col p-0">
								<header className="flex items-center gap-3 px-5 pt-5 pb-3">
									<Avatar name={yo?.name ?? "Yo"} size="md" />
									<h2 className="text-lg font-semibold text-slate-900">Mis tareas</h2>
								</header>
								<div className="px-5">
									<Tabs
										value={tab}
										onChange={setTab}
										options={[
											{ value: "upcoming", label: "Próximas" },
											{ value: "late", label: "Con retraso", ...(listas.late.length ? { count: listas.late.length } : {}) },
											{ value: "done", label: "Finalizadas" },
										]}
									/>
								</div>
								{tab !== "done" && (
									<button type="button" onClick={() => setNuevaTarea(true)} disabled={proyectos.length === 0} className="mx-3 mt-2 flex items-center gap-2 rounded-xl px-2.5 py-2.5 text-sm font-medium text-slate-500 transition hover:bg-slate-50 hover:text-[#07808E] disabled:opacity-50">
										<Plus className="size-4" /> Crear tarea
									</button>
								)}
								<ul className="mt-1 max-h-[24rem] min-h-40 flex-1 overflow-y-auto border-t border-slate-100 [scrollbar-width:thin]">
									<AnimatePresence initial={false} mode="popLayout">
										{shown.length === 0 ? (
											<motion.li key="vacio" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-5">
												<EmptyState text={tab === "late" ? "No tenés tareas con retraso." : tab === "done" ? "Todavía no finalizaste tareas en estas dos semanas." : "No tenés tareas próximas."} />
											</motion.li>
										) : (
											shown.map((t, i) => {
												const p = projectById(t.projectId);
												return (
													<motion.li
														key={t.id}
														layout
														initial={{ opacity: 0, x: -8 }}
														animate={{ opacity: 1, x: 0, transition: { delay: i * 0.025 } }}
														exit={{ opacity: 0, x: 16 }}
														className="group flex items-center gap-3 border-b border-slate-100 px-5 py-2.5 last:border-b-0 hover:bg-slate-50/80"
													>
														<CompleteToggle done={!!t.completedAt} onClick={() => toggle(t)} label={t.completedAt ? `Reabrir "${t.title}"` : `Completar "${t.title}"`} />
														<Link href={`/diseno/tareas/${t.projectId}?task=${t.id}`} className={cn("min-w-0 flex-1 truncate text-sm text-slate-800 hover:text-[#07808E] hover:underline", t.completedAt && "text-slate-500")}>
															{t.title}
														</Link>
														{p && (
															<span className="hidden max-w-40 shrink-0 items-center gap-1.5 rounded-lg bg-slate-100 px-2 py-0.5 text-xs text-slate-600 sm:inline-flex">
																<span className="size-2 shrink-0 rounded-sm" style={{ backgroundColor: p.color }} />
																<span className="truncate">{p.name}</span>
															</span>
														)}
														<span className={cn("flex w-14 shrink-0 justify-end text-xs tabular-nums text-slate-500", tab === "late" && "font-semibold text-rose-600", t.dueDate === hoy && tab === "upcoming" && "font-semibold text-amber-700")}>
															{t.dueDate ? formatDay(t.dueDate) : <CalendarDays className="size-4 opacity-40" aria-label="Sin fecha" />}
														</span>
													</motion.li>
												);
											})
										)}
									</AnimatePresence>
								</ul>
							</Card>

							{/* Proyectos */}
							<Card index={2} className="flex flex-col p-0">
								<header className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-3">
									<h2 className="text-lg font-semibold text-slate-900">Proyectos</h2>
									<Tabs
										value={agrupar}
										onChange={setAgrupar}
										options={[
											{ value: "todos", label: "Todos", count: proyectos.length },
											{ value: "equipo", label: "Por equipo" },
											{ value: "favoritos", label: "Favoritos", count: proyectos.filter((p) => p.favorito).length },
										]}
									/>
								</header>
								<div className="max-h-[30rem] flex-1 overflow-y-auto px-3 pb-4 [scrollbar-width:thin]">
									<LayoutGroup>
										{agrupar === "equipo" ? (
											e.teams.map((team) => {
												const deEquipo = proyectos.filter((p) => p.teamId === team.id);
												const crea = puedoCrear.some((t) => t.id === team.id);
												if (!deEquipo.length && !crea) return null;
												return (
													<section key={team.id} className="mb-2">
														<h3 className="flex items-center gap-2 px-2 pt-3 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
															{team.name}
															<span className="rounded-full bg-slate-100 px-1.5 text-[11px] normal-case text-slate-600">{deEquipo.length}</span>
														</h3>
														<div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
															{deEquipo.map((p, i) => (
																<ProjectTile key={p.id} p={p} i={i} abiertas={abiertas(p.id)} team={team.name} onEdit={() => setEditando(p)} />
															))}
														</div>
													</section>
												);
											})
										) : (
											<div className="grid grid-cols-1 content-start gap-1 sm:grid-cols-2">
												{agrupar === "todos" && puedoCrear.length > 0 && (
													<motion.button
														layout
														type="button"
														whileHover={{ y: -2 }}
														onClick={() => setNuevoProyecto(true)}
														className="flex items-center gap-3 rounded-2xl p-2 text-left text-sm font-medium text-slate-500 transition hover:bg-[#E6F5F7]/60 hover:text-[#065F69]"
													>
														<span className="grid size-12 shrink-0 place-items-center rounded-2xl border-2 border-dashed border-slate-300">
															<Plus className="size-5" />
														</span>
														Crear proyecto
													</motion.button>
												)}
												{(agrupar === "favoritos" ? proyectos.filter((p) => p.favorito) : proyectos).map((p, i) => (
													<ProjectTile key={p.id} p={p} i={i} abiertas={abiertas(p.id)} team={e.teams.find((t) => t.id === p.teamId)?.name} onEdit={() => setEditando(p)} />
												))}
												{agrupar === "favoritos" && !proyectos.some((p) => p.favorito) && (
													<p className="col-span-full px-3 py-10 text-center text-sm text-slate-500">Marcá un proyecto con la estrella para tenerlo acá.</p>
												)}
											</div>
										)}
									</LayoutGroup>
								</div>
							</Card>
						</div>

						{/* Personas */}
						{personas.length > 0 && (
							<Card index={3} className="p-0">
								<header className="px-5 pt-5 pb-2">
									<h2 className="text-lg font-semibold text-slate-900">Personas</h2>
								</header>
								<ul className="grid grid-cols-1 pb-2 md:grid-cols-2">
									{personas.map((p) => (
										<li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-100 px-5 py-2.5">
											<Avatar name={p.name} size="sm" />
											<span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-800">{p.name}</span>
											<span className="flex gap-3 text-xs tabular-nums text-slate-500">
												<span className={cn(p.overdue > 0 && "font-semibold text-rose-600")}>{p.overdue} con retraso</span>
												<span>{p.done} finalizadas</span>
												<span>{p.upcoming} próximas</span>
											</span>
										</li>
									))}
								</ul>
							</Card>
						)}
					</motion.div>
				) : (
					<motion.div key="stats" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
						<Estadisticas top={top} proyectos={proyectos} personas={personas} />
					</motion.div>
				)}
			</AnimatePresence>

			<NewProjectDialog teams={nuevoProyecto ? puedoCrear : null} onClose={() => setNuevoProyecto(false)} />
			<NewTaskDialog open={nuevaTarea} projects={proyectos} onClose={() => setNuevaTarea(false)} />
			<ProjectSettingsDialog project={editando} onClose={() => setEditando(null)} />
		</div>
	);
}

function ProjectTile({ p, i, abiertas, team, onEdit }: { p: Proyecto; i: number; abiertas: number; team?: string; onEdit: () => void }) {
	return (
		<motion.div layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1, transition: { delay: 0.05 + i * 0.03 } }} className="group relative">
			<Link href={`/diseno/tareas/${p.id}`} className="flex items-center gap-3 rounded-2xl p-2 pr-20 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[#09A4B5]">
				<motion.span whileHover={{ rotate: -6, scale: 1.06 }} className="inline-flex">
					<ProjectBadge color={p.color} icon={p.icon} size="lg" />
				</motion.span>
				<span className="min-w-0">
					<span className="flex items-center gap-1.5">
						<span className="truncate text-sm font-semibold text-slate-900">{p.name}</span>
						{p.privacy === "PRIVATE" && <Lock className="size-3.5 shrink-0 text-slate-400" aria-label="Privado" />}
					</span>
					<span className="block truncate text-xs text-slate-500">
						{team ?? "Sin equipo"} · {abiertas} {abiertas === 1 ? "abierta" : "abiertas"}
					</span>
				</span>
			</Link>
			<span className="absolute top-1/2 right-1.5 flex -translate-y-1/2 items-center gap-0.5">
				<button
					type="button"
					onClick={() => acciones.updateProject(p.id, { favorito: !p.favorito })}
					aria-pressed={!!p.favorito}
					aria-label={p.favorito ? `Quitar ${p.name} de favoritos` : `Agregar ${p.name} a favoritos`}
					title={p.favorito ? "Quitar de favoritos" : "Agregar a favoritos"}
					className={cn("grid size-8 place-items-center rounded-lg transition hover:bg-slate-100", p.favorito ? "text-amber-500" : "text-slate-400 opacity-0 group-hover:opacity-100 focus-visible:opacity-100")}
				>
					<Star className={cn("size-4", p.favorito && "fill-current")} />
				</button>
				<button type="button" onClick={onEdit} aria-label={`Editar o eliminar ${p.name}`} title="Editar o eliminar" className="grid size-8 place-items-center rounded-lg text-slate-500 opacity-0 transition hover:bg-slate-100 hover:text-slate-900 group-hover:opacity-100 focus-visible:opacity-100">
					<Settings2 className="size-4" />
				</button>
			</span>
		</motion.div>
	);
}

function Estadisticas({ top, proyectos, personas }: { top: Tarea[]; proyectos: Proyecto[]; personas: { id: number; name: string; overdue: number; done: number; upcoming: number }[] }) {
	const hoy = todayKey();
	const hechas = top.filter((t) => t.completedAt).length;
	const pct = Math.round((hechas / Math.max(1, top.length)) * 100);
	const vencidas = top.filter((t) => !t.completedAt && t.dueDate && t.dueDate < hoy).length;
	const hoyVencen = top.filter((t) => !t.completedAt && t.dueDate === hoy).length;
	const maxCarga = Math.max(1, ...personas.map((p) => p.upcoming + p.overdue));
	return (
		<div className="space-y-5">
			<div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
				<StatCard index={0} label="Tareas abiertas" value={top.length - hechas} icon={Home} tone="teal" />
				<StatCard index={1} label="Finalizadas" value={hechas} icon={Check} tone="emerald" />
				<StatCard index={2} label="Vencen hoy" value={hoyVencen} icon={CalendarDays} tone="amber" />
				<StatCard index={3} label="Con retraso" value={vencidas} icon={BarChart3} tone="rose" />
			</div>
			<Card index={4} className="bg-gradient-to-br from-amber-50 via-white to-white">
				<div className="flex flex-wrap items-center gap-5">
					<div className="flex items-baseline gap-2">
						<span className="text-4xl font-bold tabular-nums tracking-tight text-slate-900">{hechas}</span>
						<span className="text-lg font-semibold text-slate-500">/ {top.length} hechas</span>
					</div>
					<div className="min-w-[200px] flex-1">
						<div className="mb-1.5 flex justify-between text-sm">
							<span className="font-medium text-slate-600">Avance de todos los tableros</span>
							<span className="font-bold tabular-nums text-slate-900">{pct}%</span>
						</div>
						<Progress value={pct} className="h-3" />
					</div>
				</div>
				{pct >= 80 && (
					<p className="mt-4 flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
						<PartyPopper className="size-5" /> ¡Vamos equipo! Ya está hecho el {pct}% de las tareas.
					</p>
				)}
			</Card>
			<div className="grid gap-5 lg:grid-cols-2">
				<Card index={5}>
					<CardTitle icon={BarChart3}>Avance por proyecto</CardTitle>
					<ul className="space-y-3">
						{proyectos.map((p) => {
							const suyas = top.filter((t) => t.projectId === p.id);
							const h = suyas.filter((t) => t.completedAt).length;
							const late = suyas.filter((t) => !t.completedAt && t.dueDate && t.dueDate < hoy).length;
							return (
								<li key={p.id}>
									<Link href={`/diseno/tareas/${p.id}`} className="group flex items-center gap-3 rounded-xl p-1 hover:bg-slate-50">
										<ProjectBadge color={p.color} icon={p.icon} size="sm" />
										<span className="min-w-0 flex-1">
											<span className="flex items-center justify-between gap-2 text-sm">
												<span className="truncate font-medium text-slate-800">{p.name}</span>
												<span className="flex shrink-0 items-center gap-2 text-xs tabular-nums text-slate-500">
													{late > 0 && <Chip tone="rose">{late} con retraso</Chip>}
													{h}/{suyas.length}
												</span>
											</span>
											<Progress value={(h / Math.max(1, suyas.length)) * 100} className="mt-1.5 h-1.5" />
										</span>
										<ChevronRight className="size-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-600" />
									</Link>
								</li>
							);
						})}
					</ul>
				</Card>
				<Card index={6}>
					<CardTitle icon={Users} tone="violet">
						Carga por persona
					</CardTitle>
					<ul className="space-y-3">
						{personas.map((p) => (
							<li key={p.id} className="flex items-center gap-3">
								<AvatarStack names={[p.name]} />
								<span className="w-36 truncate text-sm font-medium text-slate-800">{p.name}</span>
								<span className="flex h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
									<motion.span initial={{ width: 0 }} animate={{ width: `${(p.overdue / maxCarga) * 100}%` }} className="h-full bg-rose-500" />
									<motion.span initial={{ width: 0 }} animate={{ width: `${(p.upcoming / maxCarga) * 100}%` }} className="h-full bg-[#09A4B5]" />
								</span>
								<span className="w-8 text-right text-xs tabular-nums text-slate-600">{p.upcoming + p.overdue}</span>
							</li>
						))}
					</ul>
					<p className="mt-3 flex gap-4 text-xs text-slate-500">
						<span className="flex items-center gap-1.5">
							<span className="size-2 rounded-full bg-rose-500" /> Con retraso
						</span>
						<span className="flex items-center gap-1.5">
							<span className="size-2 rounded-full bg-[#09A4B5]" /> Próximas
						</span>
					</p>
				</Card>
			</div>
		</div>
	);
}
