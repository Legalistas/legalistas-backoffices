"use client";

// "Equipos y personas" (como TeamsManager del original): Dirección, equipos con
// sus personas y roles, y los proyectos de cada equipo.
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ChevronDown, Crown, Lock, Pencil, Plus, UserPlus, Users, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Avatar, btn, Card } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import { type Equipo, ROL_EQUIPO, type RolEquipo, YO } from "../datos";
import { NewProjectDialog } from "../dialogos";
import { AvatarStack, Campo, inputCls, Modal, PeopleList, Pop, ProjectBadge, Selector, useConfirm } from "../piezas";
import { acciones, useTareas } from "../store";

export default function EquiposPage() {
	const e = useTareas();
	const { confirm, dialog } = useConfirm();
	const [teamForm, setTeamForm] = useState<{ id: number | null; name: string } | null>(null);
	const [newProjectTeam, setNewProjectTeam] = useState<Equipo | null>(null);
	const [cerrados, setCerrados] = useState<number[]>(() => e.teams.filter((t) => t.members.length > 12).map((t) => t.id));
	const nombre = (id: number) => e.people.find((p) => p.id === id)?.name ?? "Sin nombre";
	const soyDireccion = e.direction.some((d) => d.userId === YO);
	const puedoGestionar = (t: Equipo) => soyDireccion || t.members.some((m) => m.userId === YO && m.role === "ADMIN");

	const removeMember = async (team: Equipo, userId: number) => {
		const ok = await confirm({ title: "Quitar del equipo", description: `${nombre(userId)} deja de ver los tableros de ${team.name}. Sus tareas quedan como están.`, confirmLabel: "Quitar" });
		if (!ok) return;
		acciones.removeTeamMember(team.id, userId);
		toast.success("Persona quitada del equipo");
	};

	return (
		<div className="mx-auto max-w-5xl space-y-6">
			<motion.header initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center gap-3">
				<Link href="/diseno/tareas" aria-label="Volver a Tareas" className={btn.icon}>
					<ArrowLeft className="size-5" />
				</Link>
				<span className="hidden size-14 items-center justify-center rounded-2xl bg-[#07808E] text-white shadow-lg sm:flex">
					<Users className="size-7" strokeWidth={1.8} />
				</span>
				<div className="min-w-0 flex-1">
					<h1 className="text-3xl font-bold tracking-tight text-slate-900">Equipos y personas</h1>
					<p className="mt-1 text-[15px] text-slate-600">Quién está en cada equipo y qué proyectos tiene. Quien administra un equipo puede sumar gente y crear proyectos.</p>
				</div>
				{soyDireccion && (
					<button type="button" className={btn.primary} onClick={() => setTeamForm({ id: null, name: "" })}>
						<Plus className="size-4" /> Nuevo equipo
					</button>
				)}
			</motion.header>

			<Card index={1} className="bg-gradient-to-br from-amber-50 via-white to-white">
				<div className="flex flex-wrap items-baseline justify-between gap-2">
					<h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
						<Crown className="size-4 text-amber-500" /> Dirección
					</h2>
					<p className="text-xs text-slate-500">Ven y editan todos los equipos y tableros</p>
				</div>
				<ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
					{e.direction.map((d) => (
						<li key={d.userId} className="flex items-center gap-2">
							<Avatar name={nombre(d.userId)} size="sm" />
							<span className="text-sm font-medium text-slate-800">{nombre(d.userId)}</span>
							<span className="text-xs text-slate-500">{d.role === "OWNER" ? "Dueño" : "Administra"}</span>
						</li>
					))}
				</ul>
			</Card>

			<div className="space-y-3">
				{e.teams.map((team, i) => {
					const proyectos = e.projects.filter((p) => p.teamId === team.id);
					const abierto = !cerrados.includes(team.id);
					const gestiona = puedoGestionar(team);
					return (
						<Card key={team.id} index={2 + i} className="p-0">
							<div className="flex flex-wrap items-center gap-3 p-4">
								<button type="button" aria-expanded={abierto} onClick={() => setCerrados((c) => (abierto ? [...c, team.id] : c.filter((x) => x !== team.id)))} className="flex min-w-0 flex-1 items-center gap-3 text-left">
									<ChevronDown className={cn("size-5 shrink-0 text-slate-400 transition-transform", !abierto && "-rotate-90")} />
									<div className="min-w-0">
										<h2 className="truncate text-lg font-semibold text-slate-900">{team.name}</h2>
										<p className="text-xs tabular-nums text-slate-500">
											{team.members.length} {team.members.length === 1 ? "persona" : "personas"} · {proyectos.length} {proyectos.length === 1 ? "proyecto" : "proyectos"}
										</p>
									</div>
									<span className="ml-auto hidden sm:flex">
										<AvatarStack names={team.members.map((m) => nombre(m.userId))} max={5} />
									</span>
								</button>
								{gestiona && (
									<>
										<button type="button" className={cn(btn.icon, "size-9")} aria-label={`Renombrar el equipo ${team.name}`} title="Renombrar el equipo" onClick={() => setTeamForm({ id: team.id, name: team.name })}>
											<Pencil className="size-4" />
										</button>
										<Pop
											align="end"
											className={cn(btn.secondary, "h-9 px-3")}
											button={
												<>
													<UserPlus className="size-4" /> Sumar persona
												</>
											}
										>
											{(cerrar) => (
												<PeopleList
													people={e.people.filter((p) => !team.members.some((m) => m.userId === p.id))}
													selected={[]}
													onPick={(id) => {
														acciones.setTeamMember(team.id, id, "MEMBER");
														toast.success("Persona sumada al equipo");
														cerrar();
													}}
												/>
											)}
										</Pop>
									</>
								)}
							</div>
							<AnimatePresence initial={false}>
								{abierto && (
									<motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
										<div className="grid grid-cols-1 gap-6 border-t border-slate-100 px-4 py-3 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
											<ul className="divide-y divide-slate-100">
												{team.members.map((m) => (
													<li key={m.userId} className="flex items-center gap-3 py-2">
														<Avatar name={nombre(m.userId)} size="md" />
														<span className="min-w-0 flex-1">
															<span className="block truncate text-sm font-medium text-slate-800">{nombre(m.userId)}</span>
															<span className="text-xs text-slate-500">{e.people.find((p) => p.id === m.userId)?.puesto}</span>
														</span>
														{gestiona ? (
															<>
																<Selector
																	label={`Rol de ${nombre(m.userId)}`}
																	className="h-9 w-32 text-xs"
																	value={m.role}
																	onChange={(r: RolEquipo) => {
																		acciones.setTeamMember(team.id, m.userId, r);
																		toast.success("Rol actualizado");
																	}}
																	options={[
																		{ value: "ADMIN", label: ROL_EQUIPO.ADMIN },
																		{ value: "MEMBER", label: ROL_EQUIPO.MEMBER },
																	]}
																/>
																<button type="button" aria-label={`Quitar a ${nombre(m.userId)} del equipo`} disabled={m.userId === YO} onClick={() => removeMember(team, m.userId)} className={cn(btn.icon, "size-9 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-30")}>
																	<X className="size-4" />
																</button>
															</>
														) : (
															<span className="text-xs text-slate-500">{ROL_EQUIPO[m.role]}</span>
														)}
													</li>
												))}
											</ul>
											<div className="space-y-2">
												<div className="flex items-center justify-between">
													<h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Proyectos</h3>
													{gestiona && (
														<button type="button" className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-slate-600 hover:bg-slate-100" onClick={() => setNewProjectTeam(team)}>
															<Plus className="size-3.5" /> Proyecto
														</button>
													)}
												</div>
												{proyectos.length === 0 ? (
													<p className="text-xs text-slate-500">Sin proyectos todavía.</p>
												) : (
													<ul className="space-y-1">
														{proyectos.map((p) => (
															<li key={p.id}>
																<Link href={`/diseno/tareas/${p.id}`} className="group flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-sm transition hover:bg-slate-50">
																	<ProjectBadge color={p.color} icon={p.icon} size="sm" />
																	<span className="min-w-0 flex-1 truncate text-slate-800 group-hover:text-[#07808E]">{p.name}</span>
																	{p.privacy === "PRIVATE" && <Lock className="size-3.5 text-slate-400" aria-label="Privado" />}
																</Link>
															</li>
														))}
													</ul>
												)}
											</div>
										</div>
									</motion.div>
								)}
							</AnimatePresence>
						</Card>
					);
				})}
			</div>

			<Modal
				open={!!teamForm}
				onClose={() => setTeamForm(null)}
				title={teamForm?.id ? "Renombrar equipo" : "Nuevo equipo"}
				description={teamForm?.id ? "El nombre cambia para todos; los tableros y las personas quedan igual." : "Quedás como administrador; después sumás a las personas."}
			>
				<form
					className="space-y-5"
					onSubmit={(ev) => {
						ev.preventDefault();
						const name = teamForm?.name.trim();
						if (!teamForm || !name) return;
						if (teamForm.id) acciones.renameTeam(teamForm.id, name);
						else acciones.addTeam(name);
						toast.success(teamForm.id ? "Equipo renombrado" : "Equipo creado");
						setTeamForm(null);
					}}
				>
					<Campo label="Nombre" htmlFor="team-name">
						<input id="team-name" autoFocus value={teamForm?.name ?? ""} onChange={(ev) => setTeamForm((f) => (f ? { ...f, name: ev.target.value } : f))} placeholder="Ej.: Dirección" maxLength={120} className={inputCls} />
					</Campo>
					<div className="flex justify-end">
						<button type="submit" disabled={!teamForm?.name.trim()} className={cn(btn.primary, "disabled:opacity-50")}>
							{teamForm?.id ? "Guardar" : "Crear equipo"}
						</button>
					</div>
				</form>
			</Modal>
			<NewProjectDialog teams={newProjectTeam ? [newProjectTeam] : null} onClose={() => setNewProjectTeam(null)} />
			{dialog}
		</div>
	);
}
