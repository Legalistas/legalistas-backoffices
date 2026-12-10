"use client";

import { AnimatePresence, motion } from "framer-motion";
import { BarChart3, Download, Filter, KanbanSquare, List, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { btn, Card, PageHeader, Tabs } from "@/components/nuevo/ui";
import { Burst } from "./comun";
import { canal, COL_GANADO, COL_PERDIDA, COLUMNAS, COLUMNAS_FINALES, LEADS, type Lead, type Log, MOTIVOS_PERDIDA, ordenEtapa, persona, servicio, tituloColumna, YO, fechaCorta } from "./datos";
import { DetalleLead, PanelDetalle } from "./detalle";
import { Estadisticas } from "./estadisticas";
import { aplicar, BarraFiltros, etiquetaPeriodo, FILTROS_INICIALES, type Filtros, type Orden, ordenar, SelectorFecha } from "./filtros";
import { type DatosLead, ModalEliminar, ModalLead, ModalPerdida, ModalReunion } from "./modales";
import { type Acciones, Lista, Tablero } from "./tablero";

type Vista = "tablero" | "lista" | "estadisticas";
const AHORA = "2026-12-09T12:00";

function exportar(leads: Lead[]) {
	const cab = ["Nombre", "Email", "Teléfono", "Ciudad", "Servicio", "Etapa", "Estado", "Vendedor", "Abogado Interno", "Representante", "Canal de Ingreso", "Documentación", "Fecha Creación"];
	const estado = { IN_PROGRESS: "En Progreso", WON: "Ganada", LOST: "Perdida" };
	const filas = leads.map((l) => [
		l.nombre,
		l.email,
		l.telefono,
		l.ciudad,
		servicio(l.servicioId),
		tituloColumna(l.columnId),
		estado[l.status],
		persona(l.vendedorId),
		l.abogInternoId ? persona(l.abogInternoId) : "",
		l.abogRespId ? persona(l.abogRespId) : "",
		canal(l.canalId),
		l.docCompleta ? "Completa" : "Pendiente",
		fechaCorta(l.creado),
	]);
	const csv = [cab, ...filas].map((f) => f.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\n");
	const url = URL.createObjectURL(new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8" }));
	const a = document.createElement("a");
	a.href = url;
	a.download = "oportunidades-crm.csv";
	a.click();
	URL.revokeObjectURL(url);
}

export default function EmbudoPage() {
	const router = useRouter();
	const [leads, setLeads] = useState<Lead[]>(LEADS);
	const [vista, setVista] = useState<Vista>("tablero");
	const [f, setF] = useState<Filtros>(FILTROS_INICIALES);
	const [orden, setOrden] = useState<Orden>("recent");
	const [verTodas, setVerTodas] = useState(true);
	const [ocultarFinales, setOcultarFinales] = useState(true);
	const [abierto, setAbierto] = useState<number | null>(null);
	const [burst, setBurst] = useState<number | null>(null);
	const [burstPantalla, setBurstPantalla] = useState(0);
	const [perdiendo, setPerdiendo] = useState<number | null>(null);
	const [borrando, setBorrando] = useState<number | null>(null);
	const [agendando, setAgendando] = useState<number | null>(null);
	const [form, setForm] = useState<{ open: boolean; id: number | null }>({ open: false, id: null });

	const set = (p: Partial<Filtros>) => setF((x) => ({ ...x, ...p }));
	const buscar = (id: number | null) => leads.find((l) => l.id === id) ?? null;
	const actualizar = (id: number, fn: (l: Lead) => Lead) => setLeads((ls) => ls.map((l) => (l.id === id ? fn(l) : l)));

	const mias = useMemo(() => (verTodas ? leads : leads.filter((l) => [l.vendedorId, l.abogInternoId, l.abogRespId].includes(YO))), [leads, verTodas]);
	const filtrados = useMemo(() => ordenar(aplicar(mias, f), orden), [mias, f, orden]);
	const visibles = ocultarFinales ? filtrados.filter((l) => !COLUMNAS_FINALES.includes(l.columnId)) : filtrados;
	const columnas = COLUMNAS.map((c) => c.id as number).filter((id) => !(ocultarFinales && COLUMNAS_FINALES.includes(id)));
	const delPeriodo = useMemo(() => aplicar(mias, { ...f, etapa: null }), [mias, f]);

	const commit = (id: number, col: number, motivo?: string) => {
		const log: Log = {
			id: Date.now(),
			tipo: "STATUS_CHANGE",
			titulo: tituloColumna(col),
			descripcion: motivo ? MOTIVOS_PERDIDA.find((m) => m.value === motivo)?.label : col === COL_GANADO ? "Caso creado desde el CRM" : undefined,
			autor: "Vos",
			fecha: AHORA,
		};
		actualizar(id, (l) => ({
			...l,
			columnId: col,
			status: col === COL_GANADO ? "WON" : col === COL_PERDIDA ? "LOST" : "IN_PROGRESS",
			alcanzo: ordenEtapa(col) > ordenEtapa(l.alcanzo) ? col : l.alcanzo,
			motivoPerdida: motivo ?? (col === COL_PERDIDA ? l.motivoPerdida : undefined),
			logs: [log, ...l.logs],
		}));
		if (col === COL_GANADO) {
			if (ocultarFinales || vista !== "tablero") setBurstPantalla((n) => n + 1);
			else {
				setBurst(id);
				setTimeout(() => setBurst((b) => (b === id ? null : b)), 1400);
			}
			toast.success(`Caso #${2300 + (id % 100)} creado desde el CRM`, { action: { label: "Ver caso", onClick: () => router.push("/diseno/casos/101") } });
		} else toast.success("Etapa actualizada correctamente");
	};

	const mover = (id: number, col: number) => {
		const lead = buscar(id);
		if (!lead || lead.columnId === col) return;
		if (col === COL_GANADO && !lead.docCompleta) {
			toast.error("Esta oportunidad no puede marcarse como ganada porque falta documentación requerida.");
			return;
		}
		if (col === COL_PERDIDA) {
			setPerdiendo(id);
			return;
		}
		commit(id, col);
	};

	const guardarLead = (d: DatosLead) => {
		if (form.id) {
			actualizar(form.id, (l) => ({ ...l, ...d }));
			toast.success("Lead actualizado");
		} else {
			const id = Math.max(...leads.map((l) => l.id)) + 3;
			const nuevo: Lead = {
				...d,
				id,
				status: "IN_PROGRESS",
				alcanzo: d.columnId,
				creado: AHORA,
				favorito: false,
				respuestaMin: 0,
				notas: [],
				reuniones: [],
				documentos: [],
				logs: [{ id: 1, tipo: "CREATED", titulo: "Oportunidad creada", descripcion: `Cargada a mano · ${canal(d.canalId)}`, autor: "Vos", fecha: AHORA }],
			};
			setLeads((ls) => [nuevo, ...ls]);
			setF((x) => ({ ...x, modoFecha: "mes", mes: 11, anio: 2026 }));
			toast.success("Lead creado");
		}
		setForm({ open: false, id: null });
	};

	const a: Acciones = {
		onOpen: setAbierto,
		onMove: mover,
		onEdit: (id) => setForm({ open: true, id }),
		onDelete: setBorrando,
	};
	const lead = buscar(abierto);

	return (
		<div className="flex flex-col gap-5">
			<PageHeader
				icon={Filter}
				tone="blue"
				eyebrow="Comercial"
				title="Embudo"
				description={`${filtrados.length} oportunidades · ${etiquetaPeriodo(f)}`}
				actions={
					<>
						<button type="button" className={btn.secondary} onClick={() => exportar(filtrados)} disabled={filtrados.length === 0}>
							<Download className="size-4" />
							Exportar
						</button>
						<button type="button" className={btn.primary} onClick={() => setForm({ open: true, id: null })}>
							<Plus className="size-4" />
							Nuevo Lead
						</button>
					</>
				}
			/>

			<div className="flex flex-wrap items-center justify-between gap-3">
				<Tabs
					value={vista}
					onChange={setVista}
					options={[
						{ value: "tablero", label: "Tablero", count: visibles.length },
						{ value: "lista", label: "Lista" },
						{ value: "estadisticas", label: "Estadísticas" },
					]}
				/>
				<span className="hidden items-center gap-1.5 text-sm text-slate-500 sm:flex">
					{vista === "tablero" ? <KanbanSquare className="size-4" /> : vista === "lista" ? <List className="size-4" /> : <BarChart3 className="size-4" />}
					{vista === "tablero" ? "Arrastrá las tarjetas o usá “Mover a…”" : vista === "lista" ? "Misma búsqueda y filtros que el tablero" : "Indicadores del período"}
				</span>
			</div>

			<AnimatePresence mode="wait">
				<motion.div key={vista} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
					{vista === "estadisticas" ? (
						<div className="flex flex-col gap-4">
							<div className="flex flex-wrap items-center gap-2">
								<SelectorFecha f={f} set={set} />
							</div>
							<Estadisticas leads={delPeriodo} periodo={etiquetaPeriodo(f)} />
						</div>
					) : (
						<Card className="flex flex-col gap-4 p-4 md:p-5">
							<BarraFiltros
								f={f}
								set={set}
								limpiar={() => setF(FILTROS_INICIALES)}
								orden={orden}
								setOrden={setOrden}
								verTodas={verTodas}
								setVerTodas={setVerTodas}
								ocultarFinales={ocultarFinales}
								setOcultarFinales={setOcultarFinales}
							/>
							{vista === "tablero" ? <Tablero leads={visibles} columnas={columnas} burst={burst} a={a} /> : <Lista leads={visibles} a={a} />}
						</Card>
					)}
				</motion.div>
			</AnimatePresence>

			<AnimatePresence>
				{burstPantalla > 0 && (
					<motion.div key={burstPantalla} className="pointer-events-none fixed inset-0 z-[70]" initial={{ opacity: 1 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onAnimationComplete={() => setTimeout(() => setBurstPantalla(0), 1200)}>
						<div className="relative size-full scale-150">
							<Burst />
						</div>
					</motion.div>
				)}
			</AnimatePresence>

			<PanelDetalle open={!!lead} onClose={() => setAbierto(null)} title={lead ? `Lead ${lead.nombre}` : "Lead"}>
				{lead && (
					<DetalleLead
						lead={lead}
						onClose={() => setAbierto(null)}
						actualizar={(fn) => actualizar(lead.id, fn)}
						onMove={(col) => mover(lead.id, col)}
						onEdit={() => setForm({ open: true, id: lead.id })}
						onAgendar={() => setAgendando(lead.id)}
					/>
				)}
			</PanelDetalle>

			<ModalPerdida
				nombre={buscar(perdiendo)?.nombre}
				onCancel={() => setPerdiendo(null)}
				onConfirm={(motivo) => {
					if (perdiendo) commit(perdiendo, COL_PERDIDA, motivo);
					setPerdiendo(null);
				}}
			/>
			<ModalEliminar
				nombre={buscar(borrando)?.nombre}
				onCancel={() => setBorrando(null)}
				onConfirm={() => {
					setLeads((ls) => ls.filter((l) => l.id !== borrando));
					if (abierto === borrando) setAbierto(null);
					setBorrando(null);
					toast.success("Lead eliminado correctamente");
				}}
			/>
			<ModalReunion
				lead={buscar(agendando)}
				onClose={() => setAgendando(null)}
				onSave={(r) => {
					if (agendando)
						actualizar(agendando, (l) => ({
							...l,
							reuniones: [...l.reuniones, { id: Date.now(), ...r, miembro: "Vos", realizada: false }],
							logs: [{ id: Date.now(), tipo: "MEETING", titulo: "Reunión programada", descripcion: r.nota, autor: "Vos", fecha: AHORA }, ...l.logs],
						}));
					setAgendando(null);
					toast.success("Reunión programada");
				}}
			/>
			<ModalLead open={form.open} lead={buscar(form.id)} onClose={() => setForm({ open: false, id: null })} onSave={guardarLead} />
		</div>
	);
}
