"use client";

import { FilePlus2, FileText, LayoutTemplate, Plus, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useConfirm } from "@/hooks/useConfirm";
import type { EscritoPlantilla, EscritoResumen, PlantillaResumen } from "@/types/escritos-editor";
import { escritosFetch, formatearFechaHora } from "./api";
import { etiquetaCausa } from "./CausaSelector";
import NuevoEscritoDialog from "./NuevoEscritoDialog";

function FilasCargando({ columnas }: { columnas: number }) {
	return (
		<>
			{Array.from({ length: 4 }, (_, i) => (
				<TableRow key={i}>
					<TableCell colSpan={columnas}>
						<Skeleton className="h-5 w-full" />
					</TableCell>
				</TableRow>
			))}
		</>
	);
}

/** Listado de escritos y plantillas (Legal → Escritos). */
export default function EscritosPage() {
	const { data: session } = useSession();
	const token = session?.user?.accessToken;
	const router = useRouter();
	const searchParams = useSearchParams();
	const { confirm, ConfirmationDialog } = useConfirm();

	const [tab, setTab] = useState(searchParams.get("tab") === "plantillas" ? "plantillas" : "escritos");
	const [busqueda, setBusqueda] = useState("");
	const [escritos, setEscritos] = useState<EscritoResumen[] | null>(null);
	const [plantillas, setPlantillas] = useState<PlantillaResumen[] | null>(null);
	const [nuevoOpen, setNuevoOpen] = useState(false);

	const cargarEscritos = useCallback(async () => {
		if (!token) return;
		const q = busqueda.trim() ? `?search=${encodeURIComponent(busqueda.trim())}&limit=100` : "?limit=100";
		try {
			setEscritos((await escritosFetch<{ data: EscritoResumen[] }>(q, token)).data);
		} catch (e) {
			toast.error((e as Error).message);
			setEscritos([]);
		}
	}, [token, busqueda]);

	const cargarPlantillas = useCallback(async () => {
		if (!token) return;
		try {
			setPlantillas(
				(await escritosFetch<{ data: PlantillaResumen[] }>("/plantillas?incluirInactivas=true", token)).data,
			);
		} catch (e) {
			toast.error((e as Error).message);
			setPlantillas([]);
		}
	}, [token]);

	useEffect(() => {
		const t = setTimeout(cargarEscritos, 300);
		return () => clearTimeout(t);
	}, [cargarEscritos]);

	useEffect(() => {
		cargarPlantillas();
	}, [cargarPlantillas]);

	const eliminarEscrito = async (e: EscritoResumen) => {
		const ok = await confirm({
			title: `Eliminar "${e.titulo}"`,
			description: "Se borra el escrito. No se puede deshacer.",
			confirmLabel: "Eliminar",
			variant: "destructive",
		});
		if (!ok) return;
		try {
			await escritosFetch(`/${e.id}`, token, { method: "DELETE" });
			toast.success("Escrito eliminado");
			cargarEscritos();
		} catch (err) {
			toast.error((err as Error).message);
		}
	};

	const nuevaPlantilla = async () => {
		try {
			const { data } = await escritosFetch<{ data: EscritoPlantilla }>("/plantillas", token, {
				method: "POST",
				json: { nombre: "Nueva plantilla" },
			});
			router.push(`/admin/escritos/plantillas/${data.id}`);
		} catch (e) {
			toast.error((e as Error).message);
		}
	};

	const eliminarPlantilla = async (p: PlantillaResumen) => {
		const ok = await confirm({
			title: `Eliminar la plantilla "${p.nombre}"`,
			description:
				p._count.escritos > 0
					? `Los ${p._count.escritos} escritos creados con ella se conservan. Si solo querés que no aparezca, desactivala.`
					: "No se puede deshacer.",
			confirmLabel: "Eliminar",
			variant: "destructive",
		});
		if (!ok) return;
		try {
			await escritosFetch(`/plantillas/${p.id}`, token, { method: "DELETE" });
			toast.success("Plantilla eliminada");
			cargarPlantillas();
		} catch (e) {
			toast.error((e as Error).message);
		}
	};

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div>
					<h1 className="text-2xl font-semibold">Escritos</h1>
					<p className="text-sm text-muted-foreground">
						Redactá escritos en hojas A4, desde cero o con plantillas, y descargalos en PDF o Word.
					</p>
				</div>
				<div className="flex gap-2">
					<Button variant="outline" onClick={nuevaPlantilla}>
						<LayoutTemplate className="mr-2 h-4 w-4" />
						Nueva plantilla
					</Button>
					<Button onClick={() => setNuevoOpen(true)}>
						<FilePlus2 className="mr-2 h-4 w-4" />
						Nuevo escrito
					</Button>
				</div>
			</div>

			<Tabs value={tab} onValueChange={setTab}>
				<TabsList>
					<TabsTrigger value="escritos">Escritos</TabsTrigger>
					<TabsTrigger value="plantillas">Plantillas</TabsTrigger>
				</TabsList>

				<TabsContent value="escritos" className="mt-4 space-y-3">
					<div className="relative max-w-sm">
						<Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
						<Input
							value={busqueda}
							onChange={(e) => setBusqueda(e.target.value)}
							placeholder="Buscar por título, carátula o N° de causa…"
							className="pl-9"
						/>
					</div>
					<Table>
						<TableHeader className="bg-muted/50">
							<TableRow>
								<TableHead>Título</TableHead>
								<TableHead>Causa</TableHead>
								<TableHead>Plantilla</TableHead>
								<TableHead>Creado por</TableHead>
								<TableHead>Última edición</TableHead>
								<TableHead className="w-10" />
							</TableRow>
						</TableHeader>
						<TableBody>
							{!escritos ? (
								<FilasCargando columnas={6} />
							) : escritos.length === 0 ? (
								<TableRow>
									<TableCell colSpan={6} className="py-12 text-center text-muted-foreground">
										<FileText className="mx-auto mb-2 h-8 w-8 opacity-40" />
										{busqueda ? "No hay escritos que coincidan." : "Todavía no hay escritos."}
									</TableCell>
								</TableRow>
							) : (
								escritos.map((e) => (
									<TableRow
										key={e.id}
										className="cursor-pointer"
										onClick={() => router.push(`/admin/escritos/${e.id}`)}
									>
										<TableCell className="font-medium">
											<Link href={`/admin/escritos/${e.id}`} onClick={(ev) => ev.stopPropagation()}>
												{e.titulo}
											</Link>
										</TableCell>
										<TableCell className="max-w-72 truncate text-muted-foreground">
											{e.case ? etiquetaCausa(e.case) : "—"}
										</TableCell>
										<TableCell className="text-muted-foreground">{e.plantilla?.nombre ?? "—"}</TableCell>
										<TableCell className="text-muted-foreground">{e.createdBy.name}</TableCell>
										<TableCell className="whitespace-nowrap tabular-nums text-muted-foreground">
											{formatearFechaHora(e.updatedAt)}
										</TableCell>
										<TableCell>
											<Button
												variant="ghost"
												size="icon"
												className="h-8 w-8 text-muted-foreground hover:text-red-600"
												title="Eliminar"
												onClick={(ev) => {
													ev.stopPropagation();
													eliminarEscrito(e);
												}}
											>
												<Trash2 className="h-4 w-4" />
											</Button>
										</TableCell>
									</TableRow>
								))
							)}
						</TableBody>
					</Table>
				</TabsContent>

				<TabsContent value="plantillas" className="mt-4">
					{plantillas && plantillas.length === 0 ? (
						<Card>
							<CardContent className="flex flex-col items-center gap-3 py-12 text-center">
								<LayoutTemplate className="h-10 w-10 text-muted-foreground/50" />
								<p className="font-medium">Todavía no hay plantillas</p>
								<p className="max-w-md text-sm text-muted-foreground">
									Armá modelos de escritos con variables como {"{{CARATULA}}"} o {"{{CUIJ}}"}: al crear un
									escrito con una causa se completan solas.
								</p>
								<Button onClick={nuevaPlantilla}>
									<Plus className="mr-2 h-4 w-4" />
									Crear la primera
								</Button>
							</CardContent>
						</Card>
					) : (
						<Table>
							<TableHeader className="bg-muted/50">
								<TableRow>
									<TableHead>Nombre</TableHead>
									<TableHead>Categoría</TableHead>
									<TableHead className="text-right">Escritos creados</TableHead>
									<TableHead>Última edición</TableHead>
									<TableHead>Estado</TableHead>
									<TableHead className="w-10" />
								</TableRow>
							</TableHeader>
							<TableBody>
								{!plantillas ? (
									<FilasCargando columnas={6} />
								) : (
									plantillas.map((p) => (
										<TableRow
											key={p.id}
											className="cursor-pointer"
											onClick={() => router.push(`/admin/escritos/plantillas/${p.id}`)}
										>
											<TableCell className="font-medium">
												{p.nombre}
												{p.descripcion && (
													<span className="block text-xs font-normal text-muted-foreground">
														{p.descripcion}
													</span>
												)}
											</TableCell>
											<TableCell className="text-muted-foreground">{p.categoria ?? "—"}</TableCell>
											<TableCell className="text-right tabular-nums">{p._count.escritos}</TableCell>
											<TableCell className="whitespace-nowrap tabular-nums text-muted-foreground">
												{formatearFechaHora(p.updatedAt)}
											</TableCell>
											<TableCell>
												<Badge variant={p.activa ? "secondary" : "outline"}>
													{p.activa ? "Activa" : "Inactiva"}
												</Badge>
											</TableCell>
											<TableCell>
												<Button
													variant="ghost"
													size="icon"
													className="h-8 w-8 text-muted-foreground hover:text-red-600"
													title="Eliminar"
													onClick={(ev) => {
														ev.stopPropagation();
														eliminarPlantilla(p);
													}}
												>
													<Trash2 className="h-4 w-4" />
												</Button>
											</TableCell>
										</TableRow>
									))
								)}
							</TableBody>
						</Table>
					)}
				</TabsContent>
			</Tabs>

			<NuevoEscritoDialog
				open={nuevoOpen}
				onOpenChange={setNuevoOpen}
				token={token}
				plantillas={(plantillas ?? []).filter((p) => p.activa)}
			/>
			{ConfirmationDialog}
		</div>
	);
}
