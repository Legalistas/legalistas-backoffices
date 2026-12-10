"use client";

import { Check, ChevronsUpDown, Loader2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CASES_ENDPOINT } from "@/constant/api-endpoints";
import { cn } from "@/lib/utils";
import type { CausaResumen } from "@/types/escritos-editor";

export const etiquetaCausa = (c: CausaResumen) =>
	[c.number ? `N° ${c.number}` : null, c.title].filter(Boolean).join(" — ") || `Causa #${c.id}`;

/** Buscador de causas por carátula o número (GET /cases?search=). */
export default function CausaSelector({
	value,
	onChange,
	token,
	className,
}: {
	value: CausaResumen | null;
	onChange: (causa: CausaResumen | null) => void;
	token: string | undefined;
	className?: string;
}) {
	const [open, setOpen] = useState(false);
	const [busqueda, setBusqueda] = useState("");
	const [resultados, setResultados] = useState<CausaResumen[]>([]);
	const [cargando, setCargando] = useState(false);

	useEffect(() => {
		if (!open || !token) return;
		const ctrl = new AbortController();
		const t = setTimeout(async () => {
			setCargando(true);
			try {
				const params = new URLSearchParams({ page: "1", limit: "15" });
				if (busqueda.trim()) params.set("search", busqueda.trim());
				const res = await fetch(`${CASES_ENDPOINT}?${params}`, {
					headers: { Authorization: `Bearer ${token}` },
					signal: ctrl.signal,
				});
				const body = await res.json();
				setResultados(
					(body.data ?? []).map((c: CausaResumen) => ({ id: c.id, number: c.number, title: c.title })),
				);
			} catch {
				// búsqueda cancelada o sin conexión: se deja la lista anterior
			} finally {
				setCargando(false);
			}
		}, 300);
		return () => {
			clearTimeout(t);
			ctrl.abort();
		};
	}, [busqueda, open, token]);

	return (
		<div className={cn("flex items-center gap-1", className)}>
			<Popover open={open} onOpenChange={setOpen}>
				<PopoverTrigger asChild>
					<Button
						type="button"
						variant="outline"
						role="combobox"
						aria-expanded={open}
						className="w-full min-w-0 justify-between font-normal"
					>
						<span className={cn("truncate", !value && "text-muted-foreground")}>
							{value ? etiquetaCausa(value) : "Sin causa (opcional)"}
						</span>
						<ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
					</Button>
				</PopoverTrigger>
				<PopoverContent className="w-[420px] max-w-[90vw] p-0" align="start">
					<Command shouldFilter={false}>
						<CommandInput
							placeholder="Buscar por carátula o número…"
							value={busqueda}
							onValueChange={setBusqueda}
						/>
						<CommandList>
							{cargando ? (
								<div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
									<Loader2 className="h-4 w-4 animate-spin" /> Buscando…
								</div>
							) : (
								<CommandEmpty>No se encontraron causas.</CommandEmpty>
							)}
							<CommandGroup>
								{!cargando &&
									resultados.map((c) => (
										<CommandItem
											key={c.id}
											value={String(c.id)}
											onSelect={() => {
												onChange(c);
												setOpen(false);
											}}
										>
											<Check
												className={cn("mr-2 h-4 w-4", value?.id === c.id ? "opacity-100" : "opacity-0")}
											/>
											<span className="truncate">{etiquetaCausa(c)}</span>
										</CommandItem>
									))}
							</CommandGroup>
						</CommandList>
					</Command>
				</PopoverContent>
			</Popover>
			{value && (
				<Button
					type="button"
					variant="ghost"
					size="icon"
					className="h-9 w-9 shrink-0"
					title="Quitar causa"
					onClick={() => onChange(null)}
				>
					<X className="h-4 w-4" />
				</Button>
			)}
		</div>
	);
}
