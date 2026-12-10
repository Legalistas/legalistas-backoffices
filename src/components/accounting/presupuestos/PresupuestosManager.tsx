"use client";

import { ArrowLeft, Calculator, Download, Eye, Loader2, MoreHorizontal, Pencil, Plus, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { PRESUPUESTO_ENDPOINT, PRESUPUESTOS_ENDPOINT } from "@/constant/api-endpoints";
import { apiErrorMessage } from "@/lib/api-error";
import PresupuestoEditorDialog from "./PresupuestoEditorDialog";
import PresupuestoPreviewDialog, { descargarPresupuestoPdf } from "./PresupuestoPreviewDialog";
import { dinero, type Presupuesto, periodoEnLetras } from "./types";

// Presupuestos (Gestor de Gastos e Ingresos): listado, alta/edición con ítems
// por categoría y PDF con el diseño del recibo de sueldo.

const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" });

/** Subtotales por categoría, en el orden en que aparecen. */
const porCategoria = (p: Presupuesto) => {
	const m = new Map<string, number>();
	for (const i of p.items) m.set(i.categoria.nombre, (m.get(i.categoria.nombre) ?? 0) + i.monto);
	return [...m.entries()];
};

export default function PresupuestosManager() {
	const { data: session } = useSession();
	const token = session?.user?.accessToken;

	const [presupuestos, setPresupuestos] = useState<Presupuesto[]>([]);
	const [cargando, setCargando] = useState(true);
	const [busqueda, setBusqueda] = useState("");
	const [editor, setEditor] = useState<{ open: boolean; presupuesto: Presupuesto | null }>({ open: false, presupuesto: null });
	const [preview, setPreview] = useState<Presupuesto | null>(null);
	const [descargandoId, setDescargandoId] = useState<number | null>(null);

	const cargar = useCallback(async () => {
		if (!token) return;
		try {
			const res = await fetch(PRESUPUESTOS_ENDPOINT, { headers: { Authorization: `Bearer ${token}` } });
			if (!res.ok) throw new Error(await apiErrorMessage(res, "No se pudieron cargar los presupuestos"));
			const { data } = (await res.json()) as { data: Presupuesto[] };
			setPresupuestos(data);
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			setCargando(false);
		}
	}, [token]);

	useEffect(() => {
		cargar();
	}, [cargar]);

	const filtrados = useMemo(() => {
		const q = busqueda.trim().toLowerCase();
		if (!q) return presupuestos;
		return presupuestos.filter(
			(p) =>
				p.titulo.toLowerCase().includes(q) ||
				periodoEnLetras(p.periodo).toLowerCase().includes(q) ||
				p.items.some((i) => i.descripcion.toLowerCase().includes(q) || i.categoria.nombre.toLowerCase().includes(q)),
		);
	}, [presupuestos, busqueda]);

	const descargar = async (p: Presupuesto) => {
		if (!token) return;
		setDescargandoId(p.id);
		try {
			await descargarPresupuestoPdf(p.id, token);
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			setDescargandoId(null);
		}
	};

	const eliminar = async (p: Presupuesto) => {
		if (!token || !confirm(`¿Eliminar el presupuesto "${p.titulo}"? No se puede deshacer.`)) return;
		try {
			const res = await fetch(PRESUPUESTO_ENDPOINT(p.id), { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
			if (!res.ok) throw new Error(await apiErrorMessage(res, "No se pudo eliminar el presupuesto"));
			setPresupuestos((ps) => ps.filter((x) => x.id !== p.id));
			toast.success("Presupuesto eliminado");
		} catch (e) {
			toast.error((e as Error).message);
		}
	};

	return (
		<div className="space-y-5">
			{/* Encabezado */}
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div>
					<Link
						href="/admin/accounting"
						className="mb-1 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
					>
						<ArrowLeft className="h-3.5 w-3.5" /> Gestor de Gastos e Ingresos
					</Link>
					<h1 className="text-2xl font-semibold text-foreground">Presupuestos</h1>
					<p className="text-sm text-muted-foreground">Ítems por categoría, total automático y PDF listo para enviar</p>
				</div>
				<Button onClick={() => setEditor({ open: true, presupuesto: null })}>
					<Plus className="mr-1.5 h-4 w-4" />
					Nuevo presupuesto
				</Button>
			</div>

			<div className="relative max-w-md">
				<Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
				<input
					value={busqueda}
					onChange={(e) => setBusqueda(e.target.value)}
					placeholder="Buscar por título, mes, ítem o categoría..."
					className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
				/>
			</div>

			{cargando ? (
				<div className="flex justify-center py-20">
					<Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
				</div>
			) : filtrados.length === 0 ? (
				<div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border py-16 text-center">
					<Calculator className="h-10 w-10 text-muted-foreground/60" />
					<p className="text-sm text-muted-foreground">
						{presupuestos.length ? "Ningún presupuesto coincide con la búsqueda." : "Todavía no hay presupuestos."}
					</p>
					{!presupuestos.length && (
						<Button variant="outline" onClick={() => setEditor({ open: true, presupuesto: null })}>
							<Plus className="mr-1.5 h-4 w-4" />
							Crear el primero
						</Button>
					)}
				</div>
			) : (
				<div className="overflow-hidden rounded-xl border border-border bg-card">
					<table className="w-full text-sm">
						<thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
							<tr>
								<th className="px-4 py-3 font-medium">Presupuesto</th>
								<th className="hidden px-4 py-3 font-medium md:table-cell">Categorías</th>
								<th className="hidden px-4 py-3 font-medium sm:table-cell">Creado</th>
								<th className="px-4 py-3 text-right font-medium">Total</th>
								<th className="w-px px-2 py-3" />
							</tr>
						</thead>
						<tbody className="divide-y divide-border">
							{filtrados.map((p) => (
								<tr key={p.id} className="hover:bg-muted/30">
									<td className="px-4 py-3">
										<button type="button" onClick={() => setPreview(p)} className="text-left">
											<span className="block font-semibold text-foreground hover:underline">{p.titulo}</span>
											<span className="text-xs text-muted-foreground">
												N.º {String(p.id).padStart(6, "0")}
												{p.periodo ? ` · ${periodoEnLetras(p.periodo)}` : ""} · {p.items.length}{" "}
												{p.items.length === 1 ? "ítem" : "ítems"}
											</span>
										</button>
									</td>
									<td className="hidden px-4 py-3 md:table-cell">
										<div className="flex flex-wrap gap-1.5">
											{porCategoria(p).map(([nombre, monto]) => (
												<span
													key={nombre}
													title={dinero(monto, p.moneda)}
													className="rounded-full bg-[#09A4B5]/10 px-2 py-0.5 text-[11px] font-semibold text-[#067C89]"
												>
													{nombre}
												</span>
											))}
										</div>
									</td>
									<td className="hidden whitespace-nowrap px-4 py-3 text-muted-foreground sm:table-cell">{fecha(p.createdAt)}</td>
									<td className="whitespace-nowrap px-4 py-3 text-right font-bold tabular-nums">{dinero(p.total, p.moneda)}</td>
									<td className="px-2 py-3">
										<div className="flex items-center gap-1">
											<Button
												variant="ghost"
												size="icon"
												onClick={() => descargar(p)}
												disabled={descargandoId === p.id}
												aria-label={`Descargar PDF de ${p.titulo}`}
												title="Descargar PDF"
											>
												{descargandoId === p.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
											</Button>
											<DropdownMenu>
												<DropdownMenuTrigger asChild>
													<Button variant="ghost" size="icon" aria-label={`Acciones de ${p.titulo}`}>
														<MoreHorizontal className="h-4 w-4" />
													</Button>
												</DropdownMenuTrigger>
												<DropdownMenuContent align="end">
													<DropdownMenuItem onClick={() => setPreview(p)}>
														<Eye className="mr-2 h-4 w-4" /> Ver PDF
													</DropdownMenuItem>
													<DropdownMenuItem onClick={() => setEditor({ open: true, presupuesto: p })}>
														<Pencil className="mr-2 h-4 w-4" /> Editar
													</DropdownMenuItem>
													<DropdownMenuItem onClick={() => eliminar(p)} className="text-red-600 focus:text-red-600">
														<Trash2 className="mr-2 h-4 w-4" /> Eliminar
													</DropdownMenuItem>
												</DropdownMenuContent>
											</DropdownMenu>
										</div>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}

			<PresupuestoEditorDialog
				open={editor.open}
				presupuesto={editor.presupuesto}
				onClose={() => setEditor({ open: false, presupuesto: null })}
				onSaved={(p) => {
					setEditor({ open: false, presupuesto: null });
					setPresupuestos((ps) => [p, ...ps.filter((x) => x.id !== p.id)]);
					setPreview(p);
				}}
			/>
			<PresupuestoPreviewDialog presupuestoId={preview?.id ?? null} titulo={preview?.titulo} onClose={() => setPreview(null)} />
		</div>
	);
}
