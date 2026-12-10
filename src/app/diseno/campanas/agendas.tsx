"use client";

import { AnimatePresence, motion } from "framer-motion";
import { BookUser, Megaphone, Plus, Trash2, UserMinus, UserPlus, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { inputCls } from "@/components/nuevo/controles";
import { type ColumnaTabla, FiltroOpciones, FiltrosActivos, TablaDatos } from "@/components/nuevo/TablaDatos";
import { Avatar, btn, Card, Chip, SearchInput, WhatsAppIcon } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";
import type { Agenda, Contacto } from "./datos";
import { ModalAgregarContactos, ModalEnviarCampana } from "./modales";
import { Modal } from "./piezas";

type Sel = number | null;
type Confirmar = { titulo: string; texto: string; ok: () => void } | null;

export function PanelAgendas({
	agendas,
	setAgendas,
	contactos,
	setContactos,
	onLanzar,
}: {
	agendas: Agenda[];
	setAgendas: (fn: (a: Agenda[]) => Agenda[]) => void;
	contactos: Contacto[];
	setContactos: (fn: (c: Contacto[]) => Contacto[]) => void;
	onLanzar: (d: { nombre: string; plantillaNombre: string; agendaId: Sel }) => void;
}) {
	const [actual, setActual] = useState<Sel>(null);
	const [busqueda, setBusqueda] = useState("");
	const [vendedores, setVendedores] = useState<string[]>([]);
	const [bajas, setBajas] = useState<string[]>([]);
	const [marcados, setMarcados] = useState<(string | number)[]>([]);
	const [destino, setDestino] = useState("");
	const [nueva, setNueva] = useState("");
	const [pegar, setPegar] = useState(false);
	const [campana, setCampana] = useState(false);
	const [confirmar, setConfirmar] = useState<Confirmar>(null);

	const agendaActual = agendas.find((a) => a.id === actual) ?? null;
	const nombreActual = agendaActual?.nombre ?? "Agenda principal";
	const nombreDe = useMemo(() => new Map(agendas.map((a) => [a.id, a.nombre])), [agendas]);
	const cuenta = (id: Sel) => (id === null ? contactos.length : contactos.filter((c) => c.agendaIds.includes(id)).length);
	const deAgenda = useMemo(() => (actual === null ? contactos : contactos.filter((c) => c.agendaIds.includes(actual))), [contactos, actual]);
	const opcionesVendedor = useMemo(() => [...new Set(contactos.map((c) => c.vendedor ?? "Sin vendedor"))].map((v) => ({ value: v, label: v })), [contactos]);

	const filas = useMemo(() => {
		const q = busqueda.trim().toLowerCase();
		return deAgenda.filter(
			(c) =>
				(!q || c.nombre.toLowerCase().includes(q) || c.telefono.replace(/\D/g, "").includes(q.replace(/\D/g, "") || "§")) &&
				(!vendedores.length || vendedores.includes(c.vendedor ?? "Sin vendedor")) &&
				(!bajas.length || bajas.includes(c.baja ? "baja" : "activo")),
		);
	}, [deAgenda, busqueda, vendedores, bajas]);

	const elegir = (id: Sel) => {
		setActual(id);
		setMarcados([]);
	};

	const crearAgenda = () => {
		const id = Math.max(0, ...agendas.map((a) => a.id)) + 1;
		setAgendas((a) => [...a, { id, nombre: nueva.trim() }]);
		setNueva("");
		elegir(id);
		toast.success("Agenda creada");
	};
	const borrarAgenda = (a: Agenda) =>
		setConfirmar({
			titulo: "Eliminar agenda",
			texto: `Se borra "${a.nombre}". Sus contactos siguen en la agenda principal y las campañas enviadas no se pierden.`,
			ok: () => {
				setAgendas((as) => as.filter((x) => x.id !== a.id));
				setContactos((cs) => cs.map((c) => ({ ...c, agendaIds: c.agendaIds.filter((i) => i !== a.id) })));
				if (actual === a.id) elegir(null);
				toast.success("Agenda eliminada");
			},
		});
	const quitar = (ids: (string | number)[]) => {
		setContactos((cs) => cs.map((c) => (ids.includes(c.id) ? { ...c, agendaIds: c.agendaIds.filter((i) => i !== actual) } : c)));
		setMarcados([]);
		toast.success(ids.length === 1 ? "Quitado de la agenda" : `${ids.length} quitados de la agenda`);
	};
	const borrarContacto = (c: Contacto) =>
		setConfirmar({
			titulo: "Eliminar contacto",
			texto: `Se borra ${c.nombre || c.telefono} de la agenda principal y de todas las agendas.`,
			ok: () => {
				setContactos((cs) => cs.filter((x) => x.id !== c.id));
				toast.success("Contacto eliminado");
			},
		});
	const agregarAAgenda = () => {
		const id = Number(destino);
		const nuevos = contactos.filter((c) => marcados.includes(c.id) && !c.agendaIds.includes(id)).length;
		setContactos((cs) => cs.map((c) => (marcados.includes(c.id) && !c.agendaIds.includes(id) ? { ...c, agendaIds: [...c.agendaIds, id] } : c)));
		toast.success(`${nuevos} agregado${nuevos === 1 ? "" : "s"} a "${nombreDe.get(id)}"`);
		setMarcados([]);
	};
	const pegarLista = (lista: { nombre: string; telefono: string }[]) => {
		let nuevos = 0;
		let yaEstaban = 0;
		const next = contactos.map((c) => ({ ...c }));
		let id = Math.max(0, ...contactos.map((c) => c.id));
		const digitos = (t: string) => t.replace(/\D/g, "");
		for (const f of lista) {
			const existe = next.find((c) => digitos(c.telefono) === digitos(f.telefono));
			if (existe) {
				yaEstaban++;
				if (actual !== null && !existe.agendaIds.includes(actual)) existe.agendaIds = [...existe.agendaIds, actual];
			} else {
				nuevos++;
				next.unshift({ id: ++id, nombre: f.nombre, telefono: f.telefono, vendedor: null, agendaIds: actual === null ? [] : [actual], baja: false });
			}
		}
		setContactos(() => next);
		toast.success(`${nuevos} contacto${nuevos === 1 ? "" : "s"} nuevo${nuevos === 1 ? "" : "s"}` + (yaEstaban ? `, ${yaEstaban} ya estaba${yaEstaban === 1 ? "" : "n"}` : ""));
		return { nuevos, yaEstaban };
	};

	const columnas: ColumnaTabla<Contacto>[] = [
		{
			id: "nombre",
			label: "Nombre",
			fija: true,
			orden: (c) => c.nombre,
			className: "min-w-[220px]",
			render: (c) => (
				<span className="flex items-center gap-3">
					<Avatar name={c.nombre || "?"} size="sm" />
					<span className="font-semibold text-slate-900">{c.nombre || "—"}</span>
					{c.baja && <Chip tone="amber">Pidió BAJA</Chip>}
				</span>
			),
		},
		{
			id: "telefono",
			label: "Teléfono",
			orden: (c) => c.telefono,
			className: "whitespace-nowrap",
			render: (c) => (
				<span className="inline-flex items-center gap-1.5 tabular-nums">
					<WhatsAppIcon className="size-4 text-emerald-600" />
					{c.telefono}
				</span>
			),
		},
		{ id: "vendedor", label: "Vendedor", orden: (c) => c.vendedor ?? "", render: (c) => <span className="text-slate-600">{c.vendedor ?? "—"}</span> },
		...(actual === null
			? [
					{
						id: "agendas",
						label: "Agendas",
						render: (c: Contacto) => (
							<div className="flex flex-wrap gap-1">
								{c.agendaIds.length ? c.agendaIds.map((id) => <Chip key={id} tone="teal">{nombreDe.get(id)}</Chip>) : <span className="text-xs text-slate-400">—</span>}
							</div>
						),
					},
				]
			: []),
		{
			id: "acciones",
			label: "",
			fija: true,
			align: "right",
			className: "w-[1%]",
			render: (c) => (
				<button
					type="button"
					onClick={() => (actual === null ? borrarContacto(c) : quitar([c.id]))}
					aria-label={actual === null ? `Eliminar ${c.nombre}` : `Quitar ${c.nombre} de la agenda`}
					title={actual === null ? "Eliminar de la agenda principal" : "Quitar de esta agenda"}
					className={cn(btn.icon, "hover:bg-rose-50 hover:text-rose-700")}
				>
					{actual === null ? <Trash2 className="size-4" /> : <UserMinus className="size-4" />}
				</button>
			),
		},
	];

	const chips = [
		...vendedores.map((v) => ({ id: `v-${v}`, label: v, quitar: () => setVendedores((x) => x.filter((y) => y !== v)) })),
		...bajas.map((b) => ({ id: `b-${b}`, label: b === "baja" ? "Pidieron BAJA" : "Sin BAJA", quitar: () => setBajas((x) => x.filter((y) => y !== b)) })),
	];

	const itemCls = (activo: boolean) =>
		cn(
			"flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-3 text-left text-sm transition",
			activo ? "bg-[#E6F5F7] font-semibold text-[#065F69]" : "text-slate-700 hover:bg-slate-50",
		);

	return (
		<div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
			<Card className="h-fit p-3 lg:sticky lg:top-24">
				<nav aria-label="Agendas" className="flex flex-col gap-0.5">
					<button type="button" className={itemCls(actual === null)} onClick={() => elegir(null)}>
						<span className="flex items-center gap-2.5">
							<BookUser className="size-[18px]" />
							Agenda principal
						</span>
						<span className="rounded-full bg-white/80 px-2 text-xs font-bold tabular-nums ring-1 ring-slate-200">{contactos.length}</span>
					</button>
					<AnimatePresence initial={false}>
						{agendas.map((a) => (
							<motion.div key={a.id} layout initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} className="group flex items-center gap-1">
								<button type="button" className={itemCls(actual === a.id)} onClick={() => elegir(a.id)}>
									<span className="flex min-w-0 items-center gap-2.5">
										<Users className="size-[18px] shrink-0 opacity-60" />
										<span className="truncate">{a.nombre}</span>
									</span>
									<span className="text-xs font-semibold tabular-nums text-slate-500">{cuenta(a.id)}</span>
								</button>
								<button
									type="button"
									onClick={() => borrarAgenda(a)}
									aria-label={`Eliminar ${a.nombre}`}
									className="flex size-9 shrink-0 items-center justify-center rounded-xl text-slate-400 opacity-0 transition hover:bg-rose-50 hover:text-rose-700 focus-visible:opacity-100 group-hover:opacity-100"
								>
									<Trash2 className="size-4" />
								</button>
							</motion.div>
						))}
					</AnimatePresence>
				</nav>
				<form
					className="mt-3 flex gap-2 border-t border-slate-100 pt-3"
					onSubmit={(e) => {
						e.preventDefault();
						if (nueva.trim()) crearAgenda();
					}}
				>
					<input value={nueva} onChange={(e) => setNueva(e.target.value)} placeholder="Nueva agenda" maxLength={150} aria-label="Nombre de la nueva agenda" className={inputCls} />
					<button type="submit" disabled={!nueva.trim()} aria-label="Crear agenda" className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#07808E] text-white shadow-sm transition hover:bg-[#065F69] disabled:opacity-40">
						<Plus className="size-5" />
					</button>
				</form>
			</Card>

			<section className="flex min-w-0 flex-col gap-3">
				<div className="flex flex-wrap items-center gap-2">
					<div className="mr-auto">
						<h2 className="text-xl font-bold tracking-tight text-slate-900">{nombreActual}</h2>
						<p className="text-sm text-slate-500">
							{cuenta(actual)} contacto{cuenta(actual) === 1 ? "" : "s"}
							{actual === null && " · todos los contactos; las demás agendas son grupos armados desde acá"}
						</p>
					</div>
					<button type="button" className={btn.secondary} onClick={() => setPegar(true)}>
						<UserPlus className="size-4" />
						Agregar contactos
					</button>
					<button type="button" className={cn(btn.primary, "disabled:pointer-events-none disabled:opacity-50")} onClick={() => setCampana(true)} disabled={!cuenta(actual)}>
						<Megaphone className="size-4" />
						Enviar campaña
					</button>
				</div>

				<TablaDatos
					id={`campanas-contactos-${actual === null ? "principal" : "agenda"}`}
					columnas={columnas}
					filas={filas}
					clave={(c) => c.id}
					seleccion={{ valor: marcados, onChange: setMarcados }}
					vacio={
						busqueda || chips.length
							? "No hay contactos con esa búsqueda."
							: actual === null
								? 'La agenda está vacía. Pegá una lista con "Agregar contactos".'
								: "Esta agenda no tiene contactos: elegilos en la agenda principal o pegá una lista."
					}
					herramientas={
						<>
							<SearchInput value={busqueda} onChange={setBusqueda} placeholder="Buscar por nombre o teléfono" className="h-10 min-w-[220px] flex-1" />
							<FiltroOpciones label="Vendedor" opciones={opcionesVendedor} valor={vendedores} onChange={setVendedores} />
							<FiltroOpciones
								label="BAJA"
								opciones={[
									{ value: "activo", label: "Sin BAJA" },
									{ value: "baja", label: "Pidieron BAJA", dot: "bg-amber-500" },
								]}
								valor={bajas}
								onChange={setBajas}
							/>
						</>
					}
					accionesSeleccion={
						actual === null ? (
							agendas.length ? (
								<>
									<select value={destino} onChange={(e) => setDestino(e.target.value)} aria-label="Agenda destino" className="h-9 rounded-lg bg-white/10 px-2 text-sm font-semibold text-white outline-none [&>option]:text-slate-900">
										<option value="">Elegí una agenda</option>
										{agendas.map((a) => (
											<option key={a.id} value={a.id}>
												{a.nombre}
											</option>
										))}
									</select>
									<button type="button" disabled={!destino} onClick={agregarAAgenda} className="h-9 rounded-lg bg-white px-3 text-sm font-semibold text-[#0E2733] disabled:opacity-50">
										Agregar a la agenda
									</button>
								</>
							) : (
								<span className="text-xs text-white/70">Creá una agenda para agregarlos.</span>
							)
						) : (
							<button type="button" onClick={() => quitar(marcados)} className="h-9 rounded-lg bg-white/10 px-3 text-sm font-semibold hover:bg-white/20">
								Quitar de la agenda
							</button>
						)
					}
				/>
				<FiltrosActivos
					chips={chips}
					onLimpiar={() => {
						setVendedores([]);
						setBajas([]);
					}}
				/>
			</section>

			<ModalAgregarContactos open={pegar} onClose={() => setPegar(false)} nombreAgenda={nombreActual} esPrincipal={actual === null} onAgregar={pegarLista} />
			<ModalEnviarCampana
				open={campana}
				onClose={() => setCampana(false)}
				agenda={{ nombre: nombreActual, contactos: cuenta(actual) }}
				ejemplo={deAgenda[0] ?? null}
				onLanzar={(d) => {
					setCampana(false);
					onLanzar({ ...d, agendaId: actual });
				}}
			/>
			<Modal
				open={!!confirmar}
				onClose={() => setConfirmar(null)}
				title={confirmar?.titulo ?? ""}
				description={confirmar?.texto}
				footer={
					<>
						<button type="button" className={btn.secondary} onClick={() => setConfirmar(null)}>
							Cancelar
						</button>
						<button
							type="button"
							className={cn(btn.primary, "from-rose-600 to-rose-700 shadow-rose-600/25")}
							onClick={() => {
								confirmar?.ok();
								setConfirmar(null);
							}}
						>
							<Trash2 className="size-4" />
							Eliminar
						</button>
					</>
				}
			/>
		</div>
	);
}
