"use client";

import { Checkbox } from "@/components/ui/checkbox";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { FUENTES, INTERLINEADOS, TAMANOS_FUENTE } from "@/constant/escritos";
import type { FormatoHoja } from "@/types/escritos-editor";

const MARGENES = [
	{ campo: "margenSuperior", label: "Superior" },
	{ campo: "margenInferior", label: "Inferior" },
	{ campo: "margenIzquierdo", label: "Izquierdo" },
	{ campo: "margenDerecho", label: "Derecho" },
] as const;

/** Formato de la hoja A4. Los cambios se aplican (y guardan) al momento. */
export default function FormatoDialog({
	open,
	onOpenChange,
	formato,
	onChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	formato: FormatoHoja;
	onChange: (cambios: Partial<FormatoHoja>) => void;
}) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Formato de la hoja</DialogTitle>
					<DialogDescription>Hoja A4. Se aplica al editor, al PDF y al Word.</DialogDescription>
				</DialogHeader>

				<div className="grid gap-4">
					<div className="grid grid-cols-[1fr_auto_auto] gap-3">
						<div className="grid gap-1">
							<Label className="text-xs">Fuente</Label>
							<Select value={formato.fuente} onValueChange={(v) => onChange({ fuente: v })}>
								<SelectTrigger className="w-full">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{FUENTES.map((f) => (
										<SelectItem key={f} value={f}>
											<span style={{ fontFamily: f }}>{f}</span>
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="grid gap-1">
							<Label className="text-xs">Tamaño</Label>
							<Select
								value={String(formato.tamanoFuente)}
								onValueChange={(v) => onChange({ tamanoFuente: Number(v) })}
							>
								<SelectTrigger className="w-20">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{TAMANOS_FUENTE.map((t) => (
										<SelectItem key={t} value={String(t)}>
											{t} pt
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="grid gap-1">
							<Label className="text-xs">Interlineado</Label>
							<Select
								value={String(formato.interlineado)}
								onValueChange={(v) => onChange({ interlineado: Number(v) })}
							>
								<SelectTrigger className="w-20">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{INTERLINEADOS.map((i) => (
										<SelectItem key={i} value={String(i)}>
											{i.toLocaleString("es-AR")}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					</div>

					<div className="grid gap-1">
						<Label className="text-xs">Márgenes (mm)</Label>
						<div className="grid grid-cols-4 gap-2">
							{MARGENES.map(({ campo, label }) => (
								<div key={campo} className="grid gap-1">
									<span className="text-[11px] text-muted-foreground">{label}</span>
									<Input
										type="number"
										min={5}
										max={60}
										value={formato[campo]}
										onChange={(e) => {
											const n = Number(e.target.value);
											if (Number.isInteger(n) && n >= 5 && n <= 60) onChange({ [campo]: n });
										}}
									/>
								</div>
							))}
						</div>
					</div>

					<Label className="flex items-center gap-2 font-normal">
						<Checkbox
							checked={formato.numerarPaginas}
							onCheckedChange={(v) => onChange({ numerarPaginas: v === true })}
						/>
						Numerar páginas ("Página X de Y" al pie)
					</Label>
				</div>
			</DialogContent>
		</Dialog>
	);
}
