"use client";

import { Loader2, Plus, Tag, Trash2, X } from "lucide-react";
import { useSession } from "next-auth/react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
	PRESUPUESTO_CATEGORIA_ENDPOINT,
	PRESUPUESTO_CATEGORIAS_ENDPOINT,
	PRESUPUESTO_ENDPOINT,
	PRESUPUESTOS_ENDPOINT,
} from "@/constant/api-endpoints";
import { apiErrorMessage } from "@/lib/api-error";
import { cn } from "@/lib/utils";
import { type CategoriaPresupuesto, dinero, parsearMonto, type Presupuesto } from "./types";

// Alta y edición de un presupuesto: ítems (categoría, descripción, monto) que
// suman el total en vivo, con subtotal por categoría. Las categorías (MARKETING,
// SISTEMAS, LEGALES…) se agregan o quitan desde acá mismo.

interface Fila {
	key: number;
	categoriaId: string;
	descripcion: string;
	monto: string;
}

interface Props {
	open: boolean;
	/** null = nuevo */
	presupuesto: Presupuesto | null;
	onClose: () => void;
	/** Después de guardar: el presupuesto guardado (para abrir su PDF). */
	onSaved: (p: Presupuesto) => void;
}

let siguienteKey = 1;
const filaVacia = (categoriaId = ""): Fila => ({ key: siguienteKey++, categoriaId, descripcion: "", monto: "" });

const periodoActual = () => {
	const d = new Date();
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

export default function PresupuestoEditorDialog({ open, presupuesto, onClose, onSaved }: Props) {
	const { data: session } = useSession();
	const token = session?.user?.accessToken;

	const [categorias, setCategorias] = useState<CategoriaPresupuesto[]>([]);
	const [titulo, setTitulo] = useState("");
	const [periodo, setPeriodo] = useState("");
	const [moneda, setMoneda] = useState<"ARS" | "USD">("ARS");
	const [notas, setNotas] = useState("");
	const [filas, setFilas] = useState<Fila[]>([]);
	const [guardando, setGuardando] = useState(false);
	const [nuevaCategoria, setNuevaCategoria] = useState("");
	const [creandoCategoria, setCreandoCategoria] = useState(false);
	const [verCategorias, setVerCategorias] = useState(false);

	const auth = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);

	// Categorías activas, cada vez que se abre.
	useEffect(() => {
		if (!open || !token) return;
		fetch(PRESUPUESTO_CATEGORIAS_ENDPOINT, { headers: auth })
			.then(async (r) => {
				if (!r.ok) throw new Error(await apiErrorMessage(r, "No se pudieron cargar las categorías"));
				return r.json();
			})
			.then((d: { data: CategoriaPresupuesto[] }) => setCategorias(d.data))
			.catch((e: Error) => toast.error(e.message));
	}, [open, token, auth]);

	// Formulario: el presupuesto a editar o uno nuevo con una fila.
	useEffect(() => {
		if (!open) return;
		if (presupuesto) {
			setTitulo(presupuesto.titulo);
			setPeriodo(presupuesto.periodo ?? "");
			setMoneda(presupuesto.moneda);
			setNotas(presupuesto.notas ?? "");
			setFilas(
				presupuesto.items.map((i) => ({
					key: siguienteKey++,
					categoriaId: String(i.categoriaId),
					descripcion: i.descripcion,
					monto: new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 }).format(i.monto),
				})),
			);
		} else {
			setTitulo("");
			setPeriodo(periodoActual());
			setMoneda("ARS");
			setNotas("");
			setFilas([filaVacia()]);
		}
		setNuevaCategoria("");
		setVerCategorias(false);
	}, [open, presupuesto]);

	const nombreCategoria = (id: string) => categorias.find((c) => String(c.id) === id)?.nombre ?? "Sin categoría";

	const montos = filas.map((f) => parsearMonto(f.monto));
	const total = montos.reduce((t, m) => t + (Number.isFinite(m) ? m : 0), 0);
	const subtotales = useMemo(() => {
		const m = new Map<string, number>();
		filas.forEach((f) => {
			const v = parsearMonto(f.monto);
			if (!f.categoriaId || !Number.isFinite(v)) return;
			m.set(f.categoriaId, (m.get(f.categoriaId) ?? 0) + v);
		});
		return [...m.entries()];
	}, [filas]);

	const cambiar = (key: number, campo: keyof Omit<Fila, "key">, valor: string) =>
		setFilas((fs) => fs.map((f) => (f.key === key ? { ...f, [campo]: valor } : f)));

	// La fila nueva hereda la categoría de la última: se cargan varias seguidas.
	const agregarFila = () => setFilas((fs) => [...fs, filaVacia(fs.at(-1)?.categoriaId ?? "")]);

	const crearCategoria = async () => {
		const nombre = nuevaCategoria.trim();
		if (!nombre || !token) return;
		setCreandoCategoria(true);
		try {
			const res = await fetch(PRESUPUESTO_CATEGORIAS_ENDPOINT, {
				method: "POST",
				headers: { ...auth, "Content-Type": "application/json" },
				body: JSON.stringify({ nombre }),
			});
			if (!res.ok) throw new Error(await apiErrorMessage(res, "No se pudo crear la categoría"));
			const { data } = (await res.json()) as { data: CategoriaPresupuesto };
			setCategorias((cs) => [...cs, data]);
			setNuevaCategoria("");
			toast.success(`Categoría ${data.nombre} creada`);
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			setCreandoCategoria(false);
		}
	};

	const quitarCategoria = async (c: CategoriaPresupuesto) => {
		if (!token || !confirm(`¿Quitar la categoría ${c.nombre}? Los presupuestos que ya la usan la conservan.`)) return;
		try {
			const res = await fetch(PRESUPUESTO_CATEGORIA_ENDPOINT(c.id), { method: "DELETE", headers: auth });
			if (!res.ok) throw new Error(await apiErrorMessage(res, "No se pudo quitar la categoría"));
			setCategorias((cs) => cs.filter((x) => x.id !== c.id));
			toast.success(`Categoría ${c.nombre} quitada`);
		} catch (e) {
			toast.error((e as Error).message);
		}
	};

	const guardar = async () => {
		if (!token) return;
		if (!titulo.trim()) return toast.error("Poné un título al presupuesto");
		// Las filas en blanco no cuentan.
		const usadas = filas.filter((f) => f.descripcion.trim() || f.monto.trim());
		for (const [i, f] of usadas.entries()) {
			const n = i + 1;
			if (!f.categoriaId) return toast.error(`Ítem ${n}: elegí una categoría`);
			if (!f.descripcion.trim()) return toast.error(`Ítem ${n}: falta la descripción`);
			const m = parsearMonto(f.monto);
			if (!Number.isFinite(m) || m < 0) return toast.error(`Ítem ${n}: el monto no es válido`);
		}
		if (!usadas.length) return toast.error("Agregá al menos un ítem");

		setGuardando(true);
		try {
			const res = await fetch(presupuesto ? PRESUPUESTO_ENDPOINT(presupuesto.id) : PRESUPUESTOS_ENDPOINT, {
				method: presupuesto ? "PUT" : "POST",
				headers: { ...auth, "Content-Type": "application/json" },
				body: JSON.stringify({
					titulo: titulo.trim(),
					periodo: periodo || null,
					moneda,
					notas: notas.trim() || null,
					items: usadas.map((f) => ({
						categoriaId: Number(f.categoriaId),
						descripcion: f.descripcion.trim(),
						monto: parsearMonto(f.monto),
					})),
				}),
			});
			if (!res.ok) throw new Error(await apiErrorMessage(res, "No se pudo guardar el presupuesto"));
			const { data } = (await res.json()) as { data: Presupuesto };
			toast.success(presupuesto ? "Presupuesto actualizado" : "Presupuesto creado");
			onSaved(data);
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			setGuardando(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={(o) => !o && !guardando && onClose()}>
			<DialogContent className="flex max-h-[94vh] max-w-[min(960px,96vw)] flex-col gap-4 sm:max-w-[min(960px,96vw)]">
				<DialogHeader>
					<DialogTitle>{presupuesto ? "Editar presupuesto" : "Nuevo presupuesto"}</DialogTitle>
					<DialogDescription>Cargá los ítems por categoría: el total se suma solo.</DialogDescription>
				</DialogHeader>

				<div className="min-h-0 flex-1 space-y-5 overflow-y-auto pr-1">
					{/* Datos */}
					<div className="grid gap-3 sm:grid-cols-[1fr_180px_120px]">
						<div className="space-y-1.5">
							<Label htmlFor="pres-titulo">Título</Label>
							<Input
								id="pres-titulo"
								value={titulo}
								onChange={(e) => setTitulo(e.target.value)}
								placeholder="Ej.: Presupuesto de áreas — enero"
								maxLength={150}
							/>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="pres-periodo">Mes</Label>
							<Input id="pres-periodo" type="month" value={periodo} onChange={(e) => setPeriodo(e.target.value)} />
						</div>
						<div className="space-y-1.5">
							<Label>Moneda</Label>
							<Select value={moneda} onValueChange={(v) => setMoneda(v as "ARS" | "USD")}>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="ARS">Pesos</SelectItem>
									<SelectItem value="USD">Dólares</SelectItem>
								</SelectContent>
							</Select>
						</div>
					</div>

					{/* Categorías */}
					<div className="rounded-xl border border-border bg-muted/30 p-3">
						<div className="flex flex-wrap items-center gap-2">
							<Tag className="h-4 w-4 text-muted-foreground" />
							<span className="text-sm font-medium">Categorías</span>
							{categorias.map((c) => (
								<span
									key={c.id}
									className="inline-flex items-center gap-1 rounded-full bg-background px-2.5 py-0.5 text-xs font-semibold ring-1 ring-border"
								>
									{c.nombre}
									{verCategorias && (
										<button
											type="button"
											onClick={() => quitarCategoria(c)}
											className="rounded-full p-0.5 text-muted-foreground hover:bg-red-50 hover:text-red-600"
											aria-label={`Quitar ${c.nombre}`}
										>
											<X className="h-3 w-3" />
										</button>
									)}
								</span>
							))}
							<Button
								type="button"
								variant="ghost"
								size="sm"
								className="ml-auto h-7"
								onClick={() => setVerCategorias((v) => !v)}
							>
								{verCategorias ? "Listo" : "Administrar"}
							</Button>
						</div>
						{verCategorias && (
							<form
								className="mt-3 flex gap-2"
								onSubmit={(e) => {
									e.preventDefault();
									crearCategoria();
								}}
							>
								<Input
									value={nuevaCategoria}
									onChange={(e) => setNuevaCategoria(e.target.value)}
									placeholder="Nueva categoría (ej.: ADMINISTRACIÓN)"
									maxLength={60}
									className="h-9 uppercase"
								/>
								<Button type="submit" size="sm" className="h-9" disabled={!nuevaCategoria.trim() || creandoCategoria}>
									{creandoCategoria ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Plus className="mr-1 h-4 w-4" />}
									Agregar
								</Button>
							</form>
						)}
					</div>

					{/* Ítems */}
					<div className="space-y-2">
						<div className="hidden grid-cols-[190px_1fr_180px_36px] gap-2 px-1 text-xs font-medium uppercase tracking-wide text-muted-foreground sm:grid">
							<span>Categoría</span>
							<span>Descripción</span>
							<span className="text-right">Monto</span>
							<span />
						</div>
						{filas.map((f, i) => {
							const m = montos[i];
							const montoInvalido = f.monto.trim() !== "" && !Number.isFinite(m);
							return (
								<div key={f.key} className="grid grid-cols-[1fr_36px] gap-2 sm:grid-cols-[190px_1fr_180px_36px]">
									<Select value={f.categoriaId} onValueChange={(v) => cambiar(f.key, "categoriaId", v)}>
										<SelectTrigger className="col-span-2 sm:col-span-1" aria-label={`Categoría del ítem ${i + 1}`}>
											<SelectValue placeholder="Categoría" />
										</SelectTrigger>
										<SelectContent>
											{categorias.map((c) => (
												<SelectItem key={c.id} value={String(c.id)}>
													{c.nombre}
												</SelectItem>
											))}
											{/* Una categoría quitada que el presupuesto ya usa. */}
											{f.categoriaId && !categorias.some((c) => String(c.id) === f.categoriaId) && (
												<SelectItem value={f.categoriaId}>
													{presupuesto?.items.find((it) => String(it.categoriaId) === f.categoriaId)?.categoria.nombre ??
														"Categoría quitada"}
												</SelectItem>
											)}
										</SelectContent>
									</Select>
									<Input
										value={f.descripcion}
										onChange={(e) => cambiar(f.key, "descripcion", e.target.value)}
										placeholder="Descripción"
										maxLength={255}
										aria-label={`Descripción del ítem ${i + 1}`}
										className="col-span-2 sm:col-span-1"
									/>
									<Input
										value={f.monto}
										onChange={(e) => cambiar(f.key, "monto", e.target.value)}
										onKeyDown={(e) => {
											if (e.key === "Enter" && i === filas.length - 1) {
												e.preventDefault();
												agregarFila();
											}
										}}
										inputMode="decimal"
										placeholder="$ 0,00"
										aria-label={`Monto del ítem ${i + 1}`}
										aria-invalid={montoInvalido}
										className={cn("text-right tabular-nums", montoInvalido && "border-red-400")}
									/>
									<Button
										type="button"
										variant="ghost"
										size="icon"
										onClick={() => setFilas((fs) => (fs.length > 1 ? fs.filter((x) => x.key !== f.key) : [filaVacia()]))}
										aria-label={`Quitar ítem ${i + 1}`}
										className="text-muted-foreground hover:text-red-600"
									>
										<Trash2 className="h-4 w-4" />
									</Button>
								</div>
							);
						})}
						<Button type="button" variant="outline" size="sm" onClick={agregarFila}>
							<Plus className="mr-1.5 h-4 w-4" />
							Agregar ítem
						</Button>
					</div>

					{/* Totales */}
					<div className="rounded-xl bg-[#09A4B5]/8 p-4 ring-1 ring-[#09A4B5]/20">
						{subtotales.length > 0 && (
							<ul className="mb-3 space-y-1 text-sm">
								{subtotales.map(([id, monto]) => (
									<li key={id} className="flex justify-between">
										<span className="font-medium text-muted-foreground">{nombreCategoria(id)}</span>
										<span className="tabular-nums">{dinero(monto, moneda)}</span>
									</li>
								))}
							</ul>
						)}
						<div className="flex items-center justify-between border-t border-[#09A4B5]/20 pt-3">
							<span className="text-sm font-semibold uppercase tracking-wide text-[#067C89]">Total</span>
							<span className="text-2xl font-bold tabular-nums text-[#067C89]">{dinero(total, moneda)}</span>
						</div>
					</div>

					<div className="space-y-1.5">
						<Label htmlFor="pres-notas">Observaciones (salen en el PDF)</Label>
						<Textarea id="pres-notas" value={notas} onChange={(e) => setNotas(e.target.value)} rows={2} maxLength={5000} />
					</div>
				</div>

				<DialogFooter>
					<Button variant="outline" onClick={onClose} disabled={guardando}>
						Cancelar
					</Button>
					<Button onClick={guardar} disabled={guardando}>
						{guardando && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
						{presupuesto ? "Guardar cambios" : "Crear presupuesto"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
