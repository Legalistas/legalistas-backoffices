export interface WebContactSubmission {
	id: number;
	origen: string | null;
	firstName: string | null;
	lastName: string | null;
	phone: string | null;
	email: string | null;
	services: string | null;
	message: string | null;
	utmSource: string | null;
	utmMedium: string | null;
	utmCampaign: string | null;
	utmContent: string | null;
	utmTerm: string | null;
	gclid: string | null;
	landingPage: string | null;
	status: "PENDING" | "CONVERTED" | "REJECTED";
	convertedLeadId: number | null;
	reviewedById: number | null;
	reviewedAt: string | null;
	motivoRechazo: string | null;
	motivoRechazoNotas: string | null;
	factible: "SI" | "NO" | "DUDOSO" | null;
	factibilidadMotivo: string | null;
	factibilidadAt: string | null;
	/** Su celular ya es una consulta de Potenciales (el bot la sigue o ya pasó): estado de esa consulta. */
	bot: { estado: string; leadId: number | null } | null;
	createdAt: string;
}
