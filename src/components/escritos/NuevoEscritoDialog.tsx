"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectLabel,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import type { CausaResumen, Escrito, PlantillaResumen } from "@/types/escritos-editor";
import { escritosFetch } from "./api";
import CausaSelector from "./CausaSelector";

const EN_BLANCO = "blanco";

/** Nuevo escrito: título, causa (opcional) y plantilla (opcional). */
export default function NuevoEscritoDialog({
	open,
	onOpenChange,
	token,
	plantillas,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	token: string | undefined;
	plantillas: PlantillaResumen[];
}) {
	const router = useRouter();
	const [titulo, setTitulo] = useState("");
	const [causa, setCausa] = useState<CausaResumen | null>(null);
	const [plantillaId, setPlantillaId] = useState(EN_BLANCO);
	const [creando, setCreando] = useState(false);

	useEffect(() => {
		if (!open) return;
		setTitulo("");
		setCausa(null);
		setPlantillaId(EN_BLANCO);
	}, [open]);

	const elegirPlantilla = (v: string) => {
		setPlantillaId(v);
		const p = plantillas.find((x) => String(x.id) === v);
		if (p && !titulo.trim()) setTitulo(p.nombre);
	};

	const crear = async () => {
		if (!titulo.trim()) {
			toast.error("Poné un título");
			return;
		}
		setCreando(true);
		try {
			const { data } = await escritosFetch<{ data: Escrito }>("", token, {
				method: "POST",
				json: {
					titulo,
					caseId: causa?.id ?? null,
					plantillaId: plantillaId === EN_BLANCO ? null : Number(plantillaId),
				},
			});
			onOpenChange(false);
			router.push(`/admin/escritos/${data.id}`);
		} catch (e) {
			toast.error((e as Error).message);
			setCreando(false);
		}
	};

	const categorias = [...new Set(plantillas.map((p) => p.categoria ?? "Sin categoría"))];

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>Nuevo escrito</DialogTitle>
					<DialogDescription>
						Si elegís una plantilla y una causa, las variables se completan solas con los datos de la
						causa.
					</DialogDescription>
				</DialogHeader>

				<div className="grid gap-4">
					<div className="grid gap-1.5">
						<Label>Plantilla</Label>
						<Select value={plantillaId} onValueChange={elegirPlantilla}>
							<SelectTrigger className="w-full">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value={EN_BLANCO}>Documento en blanco</SelectItem>
								{categorias.map((cat) => (
									<SelectGroup key={cat}>
										<SelectLabel className="text-xs">{cat}</SelectLabel>
										{plantillas
											.filter((p) => (p.categoria ?? "Sin categoría") === cat)
											.map((p) => (
												<SelectItem key={p.id} value={String(p.id)}>
													{p.nombre}
												</SelectItem>
											))}
									</SelectGroup>
								))}
							</SelectContent>
						</Select>
					</div>

					<div className="grid gap-1.5">
						<Label>Causa</Label>
						<CausaSelector value={causa} onChange={setCausa} token={token} />
					</div>

					<div className="grid gap-1.5">
						<Label htmlFor="escrito-titulo">Título</Label>
						<Input
							id="escrito-titulo"
							value={titulo}
							onChange={(e) => setTitulo(e.target.value)}
							onKeyDown={(e) => e.key === "Enter" && crear()}
							placeholder="Ej.: Solicita audiencia"
						/>
					</div>
				</div>

				<DialogFooter>
					<Button variant="outline" onClick={() => onOpenChange(false)} disabled={creando}>
						Cancelar
					</Button>
					<Button onClick={crear} disabled={creando}>
						{creando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
						Crear y abrir
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
