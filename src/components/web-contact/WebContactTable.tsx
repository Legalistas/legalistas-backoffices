"use client";

import {
	Bot,
	CheckCircle2,
	HelpCircle,
	Loader2,
	Sparkles,
	UserPlus,
	XCircle,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { LOST_REASONS } from "@/constant/crm";
import { cn } from "@/lib/utils";
import type { WebContactSubmission } from "@/types/web-contact";

interface Props {
	submissions: WebContactSubmission[];
	onConvert: (submission: WebContactSubmission) => void;
	onReject: (submission: WebContactSubmission) => void;
	onAnalizar: (submission: WebContactSubmission) => Promise<void>;
}

function fullName(s: WebContactSubmission): string {
	return [s.firstName, s.lastName].filter(Boolean).join(" ") || "Sin nombre";
}

const motivoRechazoLabel = (v: string | null) =>
	LOST_REASONS.find((r) => r.value === v)?.label ?? v ?? "";

// Fecha en dos líneas: el día grande, la hora chica debajo.
function formatFecha(iso: string): { dia: string; hora: string } {
	const d = new Date(iso);
	return {
		dia: d.toLocaleDateString("es-AR", {
			day: "2-digit",
			month: "2-digit",
			year: "numeric",
		}),
		hora: d.toLocaleTimeString("es-AR", {
			hour: "2-digit",
			minute: "2-digit",
		}),
	};
}

const FACTIBLE_STYLE: Record<
	NonNullable<WebContactSubmission["factible"]>,
	{ label: string; className: string; icon: typeof CheckCircle2 }
> = {
	SI: {
		label: "Factible",
		className: "border-emerald-200 bg-emerald-50 text-emerald-700",
		icon: CheckCircle2,
	},
	NO: {
		label: "No factible",
		className: "border-red-200 bg-red-50 text-red-700",
		icon: XCircle,
	},
	DUDOSO: {
		label: "Dudoso",
		className: "border-amber-200 bg-amber-50 text-amber-700",
		icon: HelpCircle,
	},
};

// Columna de factibilidad: botón para analizar con IA, o el resultado guardado.
function Factibilidad({
	s,
	onAnalizar,
}: {
	s: WebContactSubmission;
	onAnalizar: (s: WebContactSubmission) => Promise<void>;
}) {
	const [cargando, setCargando] = useState(false);

	const analizar = async () => {
		setCargando(true);
		try {
			await onAnalizar(s);
		} finally {
			setCargando(false);
		}
	};

	if (!s.factible) {
		return (
			<Button size="sm" variant="outline" onClick={analizar} disabled={cargando}>
				{cargando ? (
					<Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
				) : (
					<Sparkles className="mr-1.5 h-3.5 w-3.5" />
				)}
				Analizar con IA
			</Button>
		);
	}

	const style = FACTIBLE_STYLE[s.factible];
	const Icon = style.icon;
	return (
		<div className="flex flex-col gap-1">
			<div className="flex items-center gap-2">
				<Badge
					variant="outline"
					className={cn("gap-1 font-medium", style.className)}
				>
					<Icon className="h-3.5 w-3.5" />
					{style.label}
				</Badge>
				<button
					type="button"
					onClick={analizar}
					disabled={cargando}
					title="Volver a analizar con IA"
					className="text-slate-400 transition-colors hover:text-slate-600 disabled:opacity-50"
				>
					{cargando ? (
						<Loader2 className="h-3.5 w-3.5 animate-spin" />
					) : (
						<Sparkles className="h-3.5 w-3.5" />
					)}
				</button>
			</div>
			{s.factibilidadMotivo && (
				<p className="text-xs leading-snug text-slate-500">
					{s.factibilidadMotivo}
				</p>
			)}
		</div>
	);
}

// El bot de WhatsApp ya la sigue (o ya la cerró): para que Ventas no la atienda dos veces.
const BOT_TEXTO: Record<string, string> = {
	BOT: "La sigue el bot por WhatsApp",
	TOMADA: "Bot: la tomó una persona",
	FACTIBLE: "Bot: pasó al CRM",
	DUDOSA: "Bot: dudosa, revisar en Potenciales",
	NO_FACTIBLE: "Bot: no factible",
	FUERA_DE_ALCANCE: "Bot: fuera de alcance",
};

function BotEstado({ s }: { s: WebContactSubmission }) {
	if (!s.bot) return null;
	return (
		<p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-sky-700">
			<Bot className="h-3.5 w-3.5" />
			{BOT_TEXTO[s.bot.estado] ?? `Bot: ${s.bot.estado}`}
		</p>
	);
}

export function WebContactTable({
	submissions,
	onConvert,
	onReject,
	onAnalizar,
}: Props) {
	if (submissions.length === 0) {
		return (
			<div className="rounded-md border border-dashed p-8 text-center text-sm text-slate-500">
				No hay contactos en esta bandeja.
			</div>
		);
	}

	return (
		<div className="overflow-x-auto rounded-lg border">
			<Table>
				<TableHeader>
					<TableRow className="bg-slate-50">
						<TableHead className="w-28">Fecha</TableHead>
						<TableHead className="w-24">Origen</TableHead>
						<TableHead className="w-40">Nombre</TableHead>
						<TableHead className="w-44">Contacto</TableHead>
						<TableHead className="w-36">Servicios</TableHead>
						<TableHead className="w-[18rem]">Mensaje</TableHead>
						<TableHead className="w-56">Factibilidad IA</TableHead>
						<TableHead className="w-44 text-right">Acciones</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{submissions.map((s) => {
						const fecha = formatFecha(s.createdAt);
						return (
							<TableRow key={s.id} className="align-top">
								<TableCell className="whitespace-nowrap">
									<div className="text-base font-semibold text-slate-900">
										{fecha.dia}
									</div>
									<div className="text-xs text-slate-400">{fecha.hora} hs</div>
								</TableCell>
								<TableCell className="text-sm text-slate-600">
									{s.origen || <span className="italic text-slate-400">—</span>}
								</TableCell>
								<TableCell className="font-medium text-slate-900">
									{fullName(s)}
								</TableCell>
								<TableCell className="break-words text-sm text-slate-600">
									<div>{s.phone}</div>
									<div className="break-all text-slate-400">{s.email}</div>
								</TableCell>
								<TableCell className="text-sm text-slate-600">
									{s.services || (
										<span className="italic text-slate-400">—</span>
									)}
								</TableCell>
								<TableCell>
									<p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
										{s.message || (
											<span className="italic text-slate-400">—</span>
										)}
									</p>
								</TableCell>
								<TableCell>
									<Factibilidad s={s} onAnalizar={onAnalizar} />
									<BotEstado s={s} />
								</TableCell>
								<TableCell className="text-right">
									{s.status === "PENDING" ? (
										<div className="flex flex-col items-stretch gap-2">
											<Button size="sm" onClick={() => onConvert(s)}>
												<UserPlus className="mr-1.5 h-3.5 w-3.5" />
												Cliente potencial
											</Button>
											<Button
												size="sm"
												variant="outline"
												onClick={() => onReject(s)}
											>
												<XCircle className="mr-1.5 h-3.5 w-3.5" />
												Rechazar
											</Button>
										</div>
									) : s.status === "CONVERTED" ? (
										<Link href={`/admin/crm/leads/${s.convertedLeadId}`}>
											<Badge
												variant="secondary"
												className="gap-1 hover:bg-slate-200"
											>
												<CheckCircle2 className="h-3.5 w-3.5" />
												Lead #{s.convertedLeadId}
											</Badge>
										</Link>
									) : (
										<div className="flex flex-col items-end gap-1">
											<Badge variant="destructive" className="gap-1">
												<XCircle className="h-3.5 w-3.5" />
												Rechazado
											</Badge>
											{s.motivoRechazo && (
												<span className="text-xs leading-snug text-slate-500">
													{motivoRechazoLabel(s.motivoRechazo)}
												</span>
											)}
										</div>
									)}
								</TableCell>
							</TableRow>
						);
					})}
				</TableBody>
			</Table>
		</div>
	);
}
