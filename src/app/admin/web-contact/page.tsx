"use client";

import { Download, Loader2, MessageSquare } from "lucide-react";
import { useSession } from "next-auth/react";
import { useState } from "react";
import { toast } from "sonner";
import LeadFormDialog, {
	type WebContactPrefill,
} from "@/components/crm/LeadFormDialog";
import LostReasonDialog from "@/components/crm/LostReasonDialog";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { WEB_CONTACT_ENDPOINT } from "@/constant/api-endpoints";
import { LOST_REASONS, type LostReasonValue } from "@/constant/crm";
import { useWebContactSubmissions } from "@/components/web-contact/useWebContactSubmissions";
import { WebContactTable } from "@/components/web-contact/WebContactTable";
import type { WebContactSubmission } from "@/types/web-contact";

const TABS = [
	{ value: "PENDING", label: "Pendientes" },
	{ value: "CONVERTED", label: "Convertidos" },
	{ value: "REJECTED", label: "Rechazados" },
] as const;

function buildPrefill(s: WebContactSubmission): WebContactPrefill {
	const notes = [
		s.services ? `Servicio de interés: ${s.services}` : null,
		s.message ? `Mensaje: ${s.message}` : null,
		s.origen ? `Origen: ${s.origen}` : null,
	]
		.filter(Boolean)
		.join("\n");

	return {
		firstName: s.firstName,
		lastName: s.lastName,
		email: s.email,
		phone: s.phone,
		notes,
		utmSource: s.utmSource,
		utmMedium: s.utmMedium,
		utmCampaign: s.utmCampaign,
		utmContent: s.utmContent,
		utmTerm: s.utmTerm,
		gclid: s.gclid,
		landingPage: s.landingPage,
	};
}

const ESTADO_LABEL: Record<WebContactSubmission["status"], string> = {
	PENDING: "Pendiente",
	CONVERTED: "Convertido",
	REJECTED: "Rechazado",
};
const FACTIBLE_LABEL: Record<string, string> = {
	SI: "Factible",
	NO: "No factible",
	DUDOSO: "Dudoso",
};
const motivoRechazoLabel = (v: string | null) =>
	LOST_REASONS.find((r) => r.value === v)?.label ?? v ?? "";
const fechaExcel = (iso: string) =>
	new Date(iso).toLocaleString("es-AR", {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});

export default function WebContactPage() {
	const [tab, setTab] = useState<(typeof TABS)[number]["value"]>("PENDING");
	const { data, loading, reject, convert, analizar } =
		useWebContactSubmissions(tab);
	const { data: session } = useSession();
	const token = session?.user?.accessToken;
	const [selected, setSelected] = useState<WebContactSubmission | null>(null);
	const [dialogOpen, setDialogOpen] = useState(false);
	const [rejectTarget, setRejectTarget] = useState<WebContactSubmission | null>(
		null,
	);
	const [exportando, setExportando] = useState(false);

	const handleConvertClick = (s: WebContactSubmission) => {
		setSelected(s);
		setDialogOpen(true);
	};

	// Abre el modal de motivos (los mismos del CRM); el rechazo se confirma ahí.
	const handleReject = (s: WebContactSubmission) => setRejectTarget(s);

	const handleRejectConfirm = async (reason: LostReasonValue, notes: string) => {
		if (!rejectTarget) return;
		const ok = await reject(rejectTarget.id, reason, notes);
		if (ok) toast.success("Contacto rechazado");
		else toast.error("Error al rechazar el contacto");
		setRejectTarget(null);
	};

	// Exporta TODOS los contactos (todas las bandejas) a Excel, con toda su info.
	const handleExport = async () => {
		if (!token) return;
		setExportando(true);
		try {
			const res = await fetch(WEB_CONTACT_ENDPOINT, {
				headers: { Authorization: `Bearer ${token}` },
				cache: "no-store",
			});
			if (!res.ok) throw new Error();
			const json = await res.json();
			const rows: WebContactSubmission[] = Array.isArray(json.data)
				? json.data
				: [];
			const columnas = [
				"Fecha", "Estado", "Origen", "Nombre", "Apellido", "Teléfono",
				"Email", "Servicios", "Mensaje", "Factibilidad", "Motivo factibilidad",
				"Motivo rechazo", "Notas rechazo", "UTM source", "UTM medium",
				"UTM campaign", "UTM content", "UTM term", "gclid", "Landing",
				"Lead convertido",
			];
			const filas = rows.map((s) => [
				fechaExcel(s.createdAt),
				ESTADO_LABEL[s.status],
				s.origen, s.firstName, s.lastName, s.phone, s.email, s.services,
				s.message,
				s.factible ? FACTIBLE_LABEL[s.factible] : "",
				s.factibilidadMotivo,
				motivoRechazoLabel(s.motivoRechazo),
				s.motivoRechazoNotas,
				s.utmSource, s.utmMedium, s.utmCampaign, s.utmContent, s.utmTerm,
				s.gclid, s.landingPage,
				s.convertedLeadId ? `Lead #${s.convertedLeadId}` : "",
			]);
			const { exportarExcel } = await import("@/lib/exportar");
			await exportarExcel(
				`Contactos_web_${new Date().toISOString().slice(0, 10)}`,
				[{ titulo: "Contactos web", columnas, filas }],
			);
		} catch {
			toast.error("No se pudo exportar");
		} finally {
			setExportando(false);
		}
	};

	const handleAnalizar = async (s: WebContactSubmission) => {
		const ok = await analizar(s.id);
		if (ok) toast.success("Factibilidad analizada");
		else toast.error("No se pudo analizar la factibilidad");
	};

	const handleLeadCreated = async (leadId: number) => {
		if (!selected) return;
		await convert(selected.id, leadId);
	};

	return (
		<div className="mx-auto flex w-full max-w-[1800px] flex-col gap-4 p-3 md:px-4 md:py-5">
			<header className="flex items-center gap-3">
				<div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
					<MessageSquare className="size-5 text-primary" />
				</div>
				<div>
					<h1 className="text-2xl font-semibold text-slate-900">
						Contacto Web
					</h1>
					<p className="text-sm text-slate-500">
						Envíos del formulario de contacto de legalistas.ar. Convertí en
						lead o rechazá cada uno.
					</p>
				</div>
			</header>

			<Card>
				<CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
					<CardTitle className="text-base">Bandeja de contactos</CardTitle>
					<Button
						variant="outline"
						size="sm"
						onClick={handleExport}
						disabled={exportando}
					>
						{exportando ? (
							<Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
						) : (
							<Download className="mr-1.5 h-4 w-4" />
						)}
						Exportar a Excel
					</Button>
				</CardHeader>
				<CardContent className="px-2 md:px-3">
					<Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
						<TabsList>
							{TABS.map((t) => (
								<TabsTrigger key={t.value} value={t.value}>
									{t.label}
								</TabsTrigger>
							))}
						</TabsList>
						{TABS.map((t) => (
							<TabsContent key={t.value} value={t.value} className="mt-4">
								{loading ? (
									<div className="p-8 text-center text-sm text-slate-500">
										Cargando...
									</div>
								) : (
									<WebContactTable
										submissions={data}
										onConvert={handleConvertClick}
										onReject={handleReject}
										onAnalizar={handleAnalizar}
									/>
								)}
							</TabsContent>
						))}
					</Tabs>
				</CardContent>
			</Card>

			<LeadFormDialog
				open={dialogOpen}
				onOpenChange={setDialogOpen}
				lead={null}
				prefill={selected ? buildPrefill(selected) : null}
				onLeadCreated={handleLeadCreated}
			/>

			<LostReasonDialog
				open={rejectTarget !== null}
				leadName={
					rejectTarget
						? [rejectTarget.firstName, rejectTarget.lastName]
								.filter(Boolean)
								.join(" ") || undefined
						: undefined
				}
				title="¿Por qué se rechaza el contacto?"
				description="Elegí el motivo del rechazo (los mismos del CRM). Queda guardado en el contacto."
				confirmLabel="Rechazar contacto"
				onCancel={() => setRejectTarget(null)}
				onConfirm={handleRejectConfirm}
			/>
		</div>
	);
}
