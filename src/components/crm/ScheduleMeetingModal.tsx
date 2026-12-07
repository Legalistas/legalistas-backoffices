"use client";

import { Loader2, Video } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useState } from "react";
import { toast } from "sonner";
import { LEADS_ENDPOINT, MAILER_SEND_ENDPOINT } from "@/constant/api-endpoints";
import { apiErrorMessage } from "@/lib/api-error";
import { MEETING_TYPES } from "@/constant/crm";
import { shouldBlockAutomaticEmail } from "@/lib/send-stage-email";
import moment from "moment";
import "moment/locale/es";
import type { CrmMeeting, Lead } from "@/types/crm";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DateTimeQuarterInput } from "@/components/ui/datetime-quarter-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";

interface ScheduleMeetingModalProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	lead: Lead;
	onLeadUpdate: (updatedLead: Lead) => void;
	/** Edits this meeting instead of scheduling a new one. */
	meeting?: CrmMeeting;
	/** Extra lawyers to offer (editing: reassign to anyone). */
	lawyers?: { id: number; name: string }[];
}

export default function ScheduleMeetingModal({
	open,
	onOpenChange,
	lead,
	onLeadUpdate,
	meeting,
	lawyers = [],
}: ScheduleMeetingModalProps) {
	const { data: session } = useSession();
	const router = useRouter();
	const [meetingType, setMeetingType] = useState<string>(
		meeting?.type ?? "VIDEO_CALL",
	);
	const [selectedLawyer, setSelectedLawyer] = useState<string>(
		String(
			meeting?.responsibleLawyerId ||
				lead.responsibleLawyerId ||
				lead.internalLawyerId ||
				"",
		),
	);
	// The meeting keeps Argentine time in a UTC field: read it back as UTC.
	const [meetingDateTime, setMeetingDateTime] = useState(
		meeting ? moment.utc(meeting.date).format("YYYY-MM-DDTHH:mm") : "",
	);
	const [meetLink, setMeetLink] = useState(meeting?.event?.meetLink ?? "");
	const [notes, setNotes] = useState(meeting?.note ?? "");
	// Off by default: re-notifying on every edit is what editing avoids.
	const [notifyClient, setNotifyClient] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);

	const availableLawyers = [
		lead.responsibleLawyer,
		lead.internalLawyer,
		meeting?.responsibleLawyer,
		...lawyers,
	].filter(
		(l, i, all): l is { id: number; name: string } =>
			!!l && all.findIndex((o) => o?.id === l.id) === i,
	);

	const handleScheduleMeeting = async () => {
		if (!meetingDateTime || !selectedLawyer || !meetingType) {
			toast.error("Por favor complete todos los campos requeridos");
			return;
		}

		setIsSubmitting(true);

		const fields = {
			meetingType,
			lawyerId: Number(selectedLawyer),
			scheduledAt: meetingDateTime,
			notes,
			meetLink:
				meetingType === "VIDEO_CALL" && meetLink.trim() ? meetLink.trim() : null,
		};

		try {
			const response = await fetch(
				meeting
					? `${LEADS_ENDPOINT}/${lead.id}/meetings/${meeting.id}`
					: `${LEADS_ENDPOINT}/${lead.id}/meetings`,
				{
					method: meeting ? "PATCH" : "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${session?.user?.accessToken}`,
					},
					body: JSON.stringify(
						meeting
							? { ...fields, notifyClient }
							: {
									...fields,
									leadId: lead.id,
									userId: Number(session?.user?.id),
									customerId: lead.userId,
								},
					),
				},
			);

			if (!response.ok) {
				throw new Error(
					await apiErrorMessage(
						response,
						meeting ? "Error al guardar la reunión" : "Error al programar la reunión",
					),
				);
			}

			const data = await response.json();

			// Enviar email con datos de la reunión al cliente (al editar, solo si se eligió avisarle)
			const email = lead.email || lead.user?.email;
			if (email && !shouldBlockAutomaticEmail(email) && (!meeting || notifyClient)) {
				const meetingDate = moment.utc(data.meeting.date);
				const meetingLabel = MEETING_TYPES.find((t) => t.id === meetingType)?.name || meetingType;
				fetch(MAILER_SEND_ENDPOINT, {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						...(session?.user?.accessToken
							? { Authorization: `Bearer ${session.user.accessToken}` }
							: {}),
					},
					body: JSON.stringify({
						to: email,
						leadId: Number(lead.id),
						template: "crm-reunion-concretar",
						variables: {
							leadName: lead.name || lead.user?.name,
							meetingType: meetingLabel,
							meetingTypeId: meetingType,
							meetingNotes: notes,
							date: meetingDate.format("dddd D [de] MMMM [de] YYYY"),
							hours: meetingDate.format("HH:mm"),
							phoneNumber: lead.phone || lead.user?.userProfile?.phone,
							confirmationUrl: data.confirmationUrl,
						},
					}),
				}).catch((err) => console.error("[Meeting Email]", err));
			}

			// `data` es el sobre de la respuesta ({ message, meeting, ... }).
			// Hay que apilar la reunión, no el sobre: si no, la fila queda sin
			// date/type/abogado y se ve "Invalid Date" hasta recargar.
			if (meeting) {
				onLeadUpdate({
					...lead,
					crmMeetings: (lead.crmMeetings || []).map((m) =>
						m.id === meeting.id ? data.meeting : m,
					),
				});
				toast.success(
					notifyClient
						? "Reunión actualizada y aviso enviado al cliente"
						: "Reunión actualizada (sin aviso al cliente)",
				);
			} else {
				onLeadUpdate({
					...lead,
					crmMeetings: [...(lead.crmMeetings || []), data.meeting],
				});
				router.push(`/admin/crm/leads/${lead.id}`);
				toast.success("Reunión programada correctamente");
			}
			onOpenChange(false);
		} catch (error) {
			console.error("Error saving meeting:", error);
			toast.error(
				error instanceof Error ? error.message : "Error al guardar la reunión",
			);
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>{meeting ? "Editar reunión" : "Programar reunión"}</DialogTitle>
					<DialogDescription>
						{meeting ? "Reunión con" : "Programa una reunión con"}{" "}
						<span className="font-medium text-foreground">
							{lead.user?.name}
						</span>
					</DialogDescription>
				</DialogHeader>

				<div className="space-y-4">
					<div className="space-y-2">
						<Label htmlFor="meeting-type">Tipo de actividad</Label>
						<Select value={meetingType} onValueChange={setMeetingType}>
							<SelectTrigger>
								<SelectValue placeholder="Seleccionar tipo" />
							</SelectTrigger>
							<SelectContent>
								{MEETING_TYPES.map((type) => (
									<SelectItem key={type.id} value={type.id}>
										{type.name}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>

					<div className="space-y-2">
						<Label htmlFor="lawyer">Abogado responsable</Label>
						<Select value={selectedLawyer} onValueChange={setSelectedLawyer}>
							<SelectTrigger>
								<SelectValue placeholder="Seleccionar abogado" />
							</SelectTrigger>
							<SelectContent>
								{availableLawyers.map((lawyer) => (
									<SelectItem key={lawyer.id} value={String(lawyer.id)}>
										{lawyer.name}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>

					<div className="space-y-2">
						<Label htmlFor="meeting-datetime">Fecha y hora</Label>
						<DateTimeQuarterInput
							id="meeting-datetime"
							value={meetingDateTime}
							onChange={setMeetingDateTime}
						/>
					</div>

					{meetingType === "VIDEO_CALL" && (
						<div className="space-y-2">
							<Label htmlFor="meet-link" className="flex items-center gap-1.5">
								<Video className="h-4 w-4 text-emerald-500" />
								Link de Google Meet (opcional)
							</Label>
							<Input
								id="meet-link"
								type="url"
								value={meetLink}
								onChange={(e) => setMeetLink(e.target.value)}
								placeholder="https://meet.google.com/..."
							/>
						</div>
					)}

					<div className="space-y-2">
						<Label htmlFor="notes">Notas</Label>
						<Textarea
							id="notes"
							placeholder="Agregar notas sobre la reunión..."
							value={notes}
							onChange={(e) => setNotes(e.target.value)}
							rows={4}
						/>
					</div>

					{meeting && (
						<div className="flex items-start gap-2 rounded-md border p-3">
							<Checkbox
								id="notify-client"
								checked={notifyClient}
								onCheckedChange={(v) => setNotifyClient(v === true)}
								className="mt-0.5"
							/>
							<div className="space-y-1">
								<Label htmlFor="notify-client">Avisar al cliente del cambio</Label>
								<p className="text-xs text-muted-foreground">
									{notifyClient
										? "Se le reenvían el email y el WhatsApp de la reunión con los datos nuevos."
										: "El cambio queda registrado solo en el CRM; al cliente no le llega nada."}
								</p>
							</div>
						</div>
					)}
				</div>

				<DialogFooter>
					<Button
						variant="outline"
						onClick={() => onOpenChange(false)}
						disabled={isSubmitting}
					>
						Cancelar
					</Button>
					<Button onClick={handleScheduleMeeting} disabled={isSubmitting}>
						{isSubmitting ? (
							<>
								<Loader2 className="mr-2 h-4 w-4 animate-spin" />
								{meeting ? "Guardando..." : "Programando..."}
							</>
						) : meeting ? (
							"Guardar cambios"
						) : (
							"Programar reunión"
						)}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
