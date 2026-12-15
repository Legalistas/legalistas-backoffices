"use client";

import {
	Ban,
	Check,
	Download,
	Loader2,
	Palmtree,
	Pencil,
	Plus,
	Trash2,
	X,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Can } from "@/components/auth/Can";
import { Role } from "@/constant/user";
import { SUPERADMIN } from "@/constant/menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	LEAVE_APPROVE_ENDPOINT,
	LEAVE_BY_ID_ENDPOINT,
	LEAVE_CANCEL_ENDPOINT,
	LEAVE_REJECT_ENDPOINT,
	LEAVES_BY_USER_ENDPOINT,
	LEAVES_CONSTANCIA_ENDPOINT,
} from "@/constant/api-endpoints";
import { apiErrorMessage } from "@/lib/api-error";
import Adjuntos from "@/components/rrhh/Adjuntos";
import { useDocumentos, useEsRrhhAdmin } from "@/components/rrhh/api";
import { AREA_CONTABLE_ROLES } from "@/constant/rrhh";

const APPROVER_ROLES = [
	...SUPERADMIN,
	Role.COORDINADOR_FINANCIERO,
	Role.DIRECTOR_FINANCIERO,
	Role.CONTADOR_SENIOR,
	Role.ANALISTA_FINANCIERO,
	Role.TESORERO,
	Role.AUDITOR_INTERNO,
];

type LeaveType =
	| "VACATION"
	| "SICK"
	| "MEDICAL_APPOINTMENT"
	| "STUDY"
	| "MATERNITY"
	| "PATERNITY"
	| "UNPAID"
	| "OTHER";

type LeaveStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

interface Leave {
	id: number;
	userId: number;
	type: LeaveType;
	status: LeaveStatus;
	startDate: string;
	endDate: string;
	daysRequested: number;
	reason: string | null;
	documentUrl: string | null;
	approvedById: number | null;
	approvedAt: string | null;
	rejectionReason: string | null;
	createdAt: string;
	approvedBy?: { id: number; name: string; image: string | null } | null;
}

interface Stats {
	vacationDaysYear: number;
	pendingCount: number;
	/** Saldo del año según la antigüedad (LCT art. 150). */
	vacaciones?: {
		anio: number;
		corresponden: number | null;
		antiguedadAnios: number | null;
		proporcional: boolean;
		tomados: number;
		pedidos: number;
		disponibles: number | null;
	};
}

interface FormState {
	type: LeaveType;
	startDate: string;
	/** "HH:mm"; vacía = sin hora (el día entero). */
	startTime: string;
	endDate: string;
	endTime: string;
	reason: string;
	documentUrl: string;
}

const EMPTY_FORM: FormState = {
	type: "VACATION",
	startDate: "",
	startTime: "",
	endDate: "",
	endTime: "",
	reason: "",
	documentUrl: "",
};

const typeLabel: Record<LeaveType, string> = {
	VACATION: "Vacaciones",
	SICK: "Enfermedad",
	MEDICAL_APPOINTMENT: "Turno médico / Salida temporal",
	STUDY: "Estudios / Exámenes",
	MATERNITY: "Maternidad",
	PATERNITY: "Paternidad",
	UNPAID: "Sin goce",
	OTHER: "Otra",
};

const statusBadge: Record<
	LeaveStatus,
	{ label: string; className: string }
> = {
	PENDING: {
		label: "Pendiente",
		className:
			"bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400",
	},
	APPROVED: {
		label: "Aprobada",
		className:
			"bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400",
	},
	REJECTED: {
		label: "Rechazada",
		className:
			"bg-destructive/10 text-destructive border-destructive/20",
	},
	CANCELLED: {
		label: "Cancelada",
		className: "bg-muted text-muted-foreground border-border",
	},
};

// Para campos "día calendario" (startDate, endDate) almacenados como medianoche UTC:
// extraemos YYYY-MM-DD del ISO para evitar el shift por zona horaria.
const formatDay = (iso: string) => {
	const [y, m, d] = iso.slice(0, 10).split("-");
	return `${d}/${m}/${y}`;
};

// Para timestamps reales (approvedAt, createdAt) sí queremos la zona horaria local.
const formatDate = (iso: string) =>
	new Date(iso).toLocaleDateString("es-AR", {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
	});

const toInputDate = (iso: string) => iso.slice(0, 10);

// La hora se guarda "literal" (lo que se carga es lo que queda, sin zona):
// sale del ISO tal cual. Medianoche = sin hora (las licencias de días enteros).
const toInputTime = (iso: string) => {
	const hora = iso.slice(11, 16);
	return hora === "00:00" ? "" : hora;
};

/** "2026-10-16" o "2026-10-16T10:00", como lo espera el backend. */
const conHora = (fecha: string, hora: string) => (hora ? `${fecha}T${hora}` : fecha);

/** "16/10/2026 → 20/10/2026", o con las horas si las tiene. */
const rangoLicencia = (l: Leave) => {
	const [hi, hf] = [toInputTime(l.startDate), toInputTime(l.endDate)];
	const [di, df] = [formatDay(l.startDate), formatDay(l.endDate)];
	if (!hi && !hf) return `${di} → ${df}`;
	if (di === df) return `${di} · ${hi || "—"} a ${hf || "—"}`;
	return `${di} ${hi} → ${df} ${hf}`.replace(/\s+→/, " →").trim();
};

/** Duración de una salida temporal: "2 h", "1 h 30 min", "45 min". */
const duracion = (l: Leave) => {
	const min = Math.round((Date.parse(l.endDate) - Date.parse(l.startDate)) / 60_000);
	if (!(min > 0)) return null;
	const [h, m] = [Math.floor(min / 60), min % 60];
	return [h ? `${h} h` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
};

type FilterType = "all" | LeaveStatus;

interface LeavesTabProps {
	userId: number;
}

export default function LeavesTab({ userId }: LeavesTabProps) {
	const { data: session } = useSession();
	const [leaves, setLeaves] = useState<Leave[]>([]);
	const [stats, setStats] = useState<Stats>({
		vacationDaysYear: 0,
		pendingCount: 0,
	});
	const [isLoading, setIsLoading] = useState(false);
	const [isSaving, setIsSaving] = useState(false);
	const [formOpen, setFormOpen] = useState(false);
	const [editingId, setEditingId] = useState<number | null>(null);
	const [form, setForm] = useState<FormState>(EMPTY_FORM);
	const [filter, setFilter] = useState<FilterType>("all");
	const [descargando, setDescargando] = useState(false);

	const token = session?.user?.accessToken;
	const esAdmin = useEsRrhhAdmin();
	const esContable = AREA_CONTABLE_ROLES.includes(
		session?.user?.role?.toLowerCase?.() ?? "",
	);
	const esPropia = Number(session?.user?.id) === userId;
	const { documentos, recargar: recargarDocs } = useDocumentos(userId);
	const vac = stats.vacaciones;

	const loadLeaves = async () => {
		if (!token) return;
		setIsLoading(true);
		try {
			const res = await fetch(LEAVES_BY_USER_ENDPOINT(userId), {
				headers: { Authorization: `Bearer ${token}` },
			});
			if (!res.ok) throw new Error();
			const json = await res.json();
			setLeaves(json.data || []);
			setStats(json.stats || { vacationDaysYear: 0, pendingCount: 0 });
		} catch {
			toast.error("Error al cargar licencias");
		} finally {
			setIsLoading(false);
		}
	};

	useEffect(() => {
		if (userId && token) loadLeaves();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [userId, token]);

	const filtered = useMemo(() => {
		if (filter === "all") return leaves;
		return leaves.filter((l) => l.status === filter);
	}, [leaves, filter]);

	const openCreateForm = () => {
		setEditingId(null);
		setForm(EMPTY_FORM);
		setFormOpen(true);
	};

	const openEditForm = (l: Leave) => {
		setEditingId(l.id);
		setForm({
			type: l.type,
			startDate: toInputDate(l.startDate),
			startTime: toInputTime(l.startDate),
			endDate: toInputDate(l.endDate),
			endTime: toInputTime(l.endDate),
			reason: l.reason || "",
			documentUrl: l.documentUrl || "",
		});
		setFormOpen(true);
	};

	const closeForm = () => {
		setFormOpen(false);
		setEditingId(null);
		setForm(EMPTY_FORM);
	};

	const handleSave = async () => {
		if (!token) return;
		if (!form.startDate || !form.endDate) {
			toast.error("Fechas de inicio y fin son obligatorias");
			return;
		}
		if (form.type === "MEDICAL_APPOINTMENT" && (!form.startTime || !form.endTime)) {
			toast.error("Indicá la hora de salida y la de regreso");
			return;
		}
		// Sin hora, el día cuenta entero (el fin, hasta las 23:59).
		if (
			conHora(form.endDate, form.endTime || "23:59") <
			conHora(form.startDate, form.startTime || "00:00")
		) {
			toast.error("La licencia no puede terminar antes de empezar");
			return;
		}
		setIsSaving(true);
		try {
			const payload = {
				type: form.type,
				startDate: conHora(form.startDate, form.startTime),
				endDate: conHora(form.endDate, form.endTime),
				reason: form.reason || null,
				documentUrl: form.documentUrl || null,
			};
			const url = editingId
				? LEAVE_BY_ID_ENDPOINT(editingId)
				: LEAVES_BY_USER_ENDPOINT(userId);
			const res = await fetch(url, {
				method: editingId ? "PUT" : "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token}`,
				},
				body: JSON.stringify(payload),
			});
			if (!res.ok) throw new Error(await apiErrorMessage(res, "Error al guardar"));
			toast.success(editingId ? "Solicitud actualizada" : "Solicitud enviada");
			closeForm();
			loadLeaves();
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Error al guardar");
		} finally {
			setIsSaving(false);
		}
	};

	const handleAction = async (
		url: string,
		successMsg: string,
		body?: object,
	) => {
		if (!token) return;
		try {
			const res = await fetch(url, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token}`,
				},
				body: body ? JSON.stringify(body) : undefined,
			});
			if (!res.ok) throw new Error(await apiErrorMessage(res, "Error al ejecutar la acción"));
			toast.success(successMsg);
			loadLeaves();
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Error al ejecutar la acción");
		}
	};

	const handleApprove = (l: Leave) =>
		handleAction(LEAVE_APPROVE_ENDPOINT(l.id), "Solicitud aprobada");

	const handleReject = (l: Leave) => {
		const reason = prompt("Motivo del rechazo (opcional):") ?? "";
		handleAction(LEAVE_REJECT_ENDPOINT(l.id), "Solicitud rechazada", {
			rejectionReason: reason || null,
		});
	};

	const handleCancel = (l: Leave) => {
		if (!confirm("¿Cancelar esta solicitud?")) return;
		handleAction(LEAVE_CANCEL_ENDPOINT(l.id), "Solicitud cancelada");
	};

	const handleDelete = async (l: Leave) => {
		if (!token) return;
		if (!confirm(`¿Eliminar la solicitud de ${typeLabel[l.type]}?`)) return;
		try {
			const res = await fetch(LEAVE_BY_ID_ENDPOINT(l.id), {
				method: "DELETE",
				headers: { Authorization: `Bearer ${token}` },
			});
			if (!res.ok) throw new Error(await apiErrorMessage(res, "Error al eliminar"));
			toast.success("Solicitud eliminada");
			loadLeaves();
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Error al eliminar");
		}
	};

	// Constancia en PDF de las vacaciones aprobadas del año (la arma el backend).
	const descargarConstancia = async () => {
		if (!token) return;
		const anio = vac?.anio ?? new Date().getFullYear();
		setDescargando(true);
		try {
			const res = await fetch(LEAVES_CONSTANCIA_ENDPOINT(userId, anio), {
				headers: { Authorization: `Bearer ${token}` },
			});
			if (!res.ok) throw new Error(await apiErrorMessage(res, "No se pudo generar la constancia"));
			const url = URL.createObjectURL(await res.blob());
			const a = document.createElement("a");
			a.href = url;
			a.download = `Constancia_vacaciones_${anio}.pdf`;
			a.click();
			URL.revokeObjectURL(url);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "No se pudo generar la constancia");
		} finally {
			setDescargando(false);
		}
	};

	const setF = <K extends keyof FormState>(k: K, v: FormState[K]) =>
		setForm((s) => ({ ...s, [k]: v }));

	return (
		<div className="space-y-4 py-2">
			{/* Stats */}
			<div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
				<div className="rounded-lg border border-sky-500/30 bg-sky-50/50 dark:bg-sky-900/10 p-3">
					<div className="flex items-center gap-2">
						<Palmtree className="h-4 w-4 text-sky-600" />
						<span className="text-xs font-medium text-muted-foreground">
							Le corresponden en {vac?.anio ?? new Date().getFullYear()}
						</span>
					</div>
					{vac?.corresponden != null ? (
						<>
							<p className="text-lg font-bold text-foreground mt-1">
								{vac.corresponden}{" "}
								<span className="text-xs font-normal text-muted-foreground">días corridos</span>
							</p>
							<p className="text-[11px] text-muted-foreground">
								{vac.proporcional
									? "Proporcional: ingresó este año (1 día cada 20 trabajados)"
									: `Antigüedad al 31/12: ${vac.antiguedadAnios} ${vac.antiguedadAnios === 1 ? "año" : "años"}`}
							</p>
						</>
					) : (
						<p className="text-xs text-muted-foreground mt-1">
							Cargá la fecha de ingreso en Datos laborales para calcularlo.
						</p>
					)}
				</div>
				<div className="rounded-lg border border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-900/10 p-3">
					<div className="flex items-center gap-2">
						<Palmtree className="h-4 w-4 text-emerald-600" />
						<span className="text-xs font-medium text-muted-foreground">
							Tomadas / disponibles
						</span>
						{/* Solo el área contable (ni superadmin ni la propia persona). Sin vacaciones aprobadas en el año,
						    el backend responde "No hay vacaciones aprobadas en …" y se muestra como aviso. */}
						{esContable && (
						<Button
							variant="ghost"
							size="sm"
							className="ml-auto h-6 px-2 text-xs text-emerald-700 hover:text-emerald-800 hover:bg-emerald-100/60 dark:text-emerald-400"
							onClick={descargarConstancia}
							disabled={descargando}
							title={`Constancia en PDF de las vacaciones aprobadas en ${vac?.anio ?? new Date().getFullYear()}`}
						>
							{descargando ? (
								<Loader2 className="h-3.5 w-3.5 animate-spin" />
							) : (
								<Download className="h-3.5 w-3.5" />
							)}
							Constancia
						</Button>
						)}
					</div>
					<p className="text-lg font-bold text-foreground mt-1">
						{stats.vacationDaysYear}
						{vac?.disponibles != null && (
							<span
								className={`text-sm font-semibold ${vac.disponibles < 0 ? "text-destructive" : "text-emerald-600"}`}
							>
								{" "}
								/ {vac.disponibles}
							</span>
						)}{" "}
						<span className="text-xs font-normal text-muted-foreground">días</span>
					</p>
					{(vac?.pedidos ?? 0) > 0 && (
						<p className="text-[11px] text-amber-600">{vac?.pedidos} días pedidos sin aprobar</p>
					)}
				</div>
				<div className="rounded-lg border border-amber-500/30 bg-amber-50/50 dark:bg-amber-900/10 p-3">
					<div className="flex items-center gap-2">
						<div className="h-2 w-2 rounded-full bg-amber-500" />
						<span className="text-xs font-medium text-muted-foreground">
							Solicitudes pendientes
						</span>
					</div>
					<p className="text-lg font-bold text-foreground mt-1">
						{stats.pendingCount}
					</p>
				</div>
			</div>

			<div className="flex items-center justify-between gap-2 flex-wrap">
				<div className="flex items-center gap-2">
					<Select value={filter} onValueChange={(v) => setFilter(v as FilterType)}>
						<SelectTrigger className="w-[160px] h-8 text-xs">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">Todas</SelectItem>
							<SelectItem value="PENDING">Pendientes</SelectItem>
							<SelectItem value="APPROVED">Aprobadas</SelectItem>
							<SelectItem value="REJECTED">Rechazadas</SelectItem>
							<SelectItem value="CANCELLED">Canceladas</SelectItem>
						</SelectContent>
					</Select>
				</div>
				{!formOpen && (
					<Button size="sm" onClick={openCreateForm}>
						<Plus className="h-4 w-4 mr-1" />
						Nueva solicitud
					</Button>
				)}
			</div>

			{formOpen && (
				<div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-3">
					<div className="flex items-center justify-between">
						<p className="text-sm font-medium">
							{editingId ? "Editar solicitud" : "Nueva solicitud"}
						</p>
						<Button
							size="icon"
							variant="ghost"
							onClick={closeForm}
							className="h-7 w-7"
						>
							<X className="h-4 w-4" />
						</Button>
					</div>
					<div className="grid grid-cols-1 md:grid-cols-2 gap-3">
						<div className="space-y-1.5">
							<Label className="text-xs">Tipo</Label>
							<Select
								value={form.type}
								onValueChange={(v) => setF("type", v as LeaveType)}
							>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="VACATION">Vacaciones</SelectItem>
									<SelectItem value="SICK">Enfermedad</SelectItem>
									<SelectItem value="MEDICAL_APPOINTMENT">Turno médico / Salida temporal</SelectItem>
									<SelectItem value="STUDY">Estudios / Exámenes</SelectItem>
									<SelectItem value="MATERNITY">Maternidad</SelectItem>
									<SelectItem value="PATERNITY">Paternidad</SelectItem>
									<SelectItem value="UNPAID">Sin goce</SelectItem>
									<SelectItem value="OTHER">Otra</SelectItem>
								</SelectContent>
							</Select>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="licencia-desde" className="text-xs">Desde *</Label>
							<div className="flex gap-2">
								<Input
									id="licencia-desde"
									type="date"
									value={form.startDate}
									onChange={(e) => {
										const startDate = e.target.value;
										// El fin arranca en el mismo día (lo habitual en una salida).
										setForm((f) => ({
											...f,
											startDate,
											endDate: !f.endDate || f.endDate < startDate ? startDate : f.endDate,
										}));
									}}
									className="min-w-0 flex-1"
								/>
								<Input
									type="time"
									aria-label="Hora desde"
									value={form.startTime}
									onChange={(e) => setF("startTime", e.target.value)}
									className="w-28 shrink-0"
								/>
							</div>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="licencia-hasta" className="text-xs">Hasta *</Label>
							<div className="flex gap-2">
								<Input
									id="licencia-hasta"
									type="date"
									value={form.endDate}
									onChange={(e) => setF("endDate", e.target.value)}
									className="min-w-0 flex-1"
								/>
								<Input
									type="time"
									aria-label="Hora hasta"
									value={form.endTime}
									onChange={(e) => setF("endTime", e.target.value)}
									className="w-28 shrink-0"
								/>
							</div>
						</div>
						<p className="text-xs text-muted-foreground md:col-span-2">
							{form.type === "MEDICAL_APPOINTMENT"
								? "Indicá la hora de salida y la de regreso. No descuenta días."
								: "La hora es opcional: sin hora, cuenta el día entero."}
						</p>
						<div className="space-y-1.5 md:col-span-2">
							<Label className="text-xs">Motivo / observaciones</Label>
							<Input
								value={form.reason}
								onChange={(e) => setF("reason", e.target.value)}
								placeholder="Detalles adicionales..."
							/>
						</div>
					</div>
					<div className="flex justify-end gap-2">
						<Button variant="outline" onClick={closeForm} disabled={isSaving}>
							Cancelar
						</Button>
						<Button onClick={handleSave} disabled={isSaving}>
							{isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
							{editingId ? "Guardar" : "Enviar"}
						</Button>
					</div>
				</div>
			)}

			{isLoading ? (
				<div className="flex items-center justify-center py-8">
					<Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
				</div>
			) : filtered.length === 0 ? (
				<div className="flex flex-col items-center justify-center py-8 text-center">
					<div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted mb-2">
						<Palmtree className="h-4 w-4 text-muted-foreground" />
					</div>
					<p className="text-sm text-muted-foreground">
						{filter === "all"
							? "Sin solicitudes todavía"
							: "No hay solicitudes con ese filtro"}
					</p>
				</div>
			) : (
				<div className="space-y-2">
					{filtered.map((l) => {
						const badge = statusBadge[l.status];
						return (
							<div
								key={l.id}
								className="flex items-start justify-between gap-3 p-3 rounded-lg border border-border hover:bg-muted/30 transition-colors"
							>
								<div className="min-w-0 flex-1">
									<div className="flex items-center gap-2 flex-wrap">
										<p className="text-sm font-medium text-foreground">
											{typeLabel[l.type]}
										</p>
										<Badge variant="outline" className={`text-[10px] ${badge.className}`}>
											{badge.label}
										</Badge>
										<span className="text-xs text-muted-foreground">
											{l.type === "MEDICAL_APPOINTMENT"
												? duracion(l)
												: `${l.daysRequested} ${l.daysRequested === 1 ? "día" : "días"}`}
										</span>
									</div>
									<p className="text-xs text-muted-foreground mt-0.5">{rangoLicencia(l)}</p>
									{l.reason && (
										<p className="text-xs text-muted-foreground mt-1 italic">
											{l.reason}
										</p>
									)}
									{l.status === "REJECTED" && l.rejectionReason && (
										<p className="text-xs text-destructive mt-1">
											Rechazo: {l.rejectionReason}
										</p>
									)}
									{l.approvedBy && (
										<p className="text-[10px] text-muted-foreground mt-1">
											{l.status === "APPROVED" ? "Aprobada" : "Resuelta"} por {l.approvedBy.name}
											{l.approvedAt && ` · ${formatDate(l.approvedAt)}`}
										</p>
									)}
									{l.documentUrl && (
										<a
											href={l.documentUrl}
											target="_blank"
											rel="noopener noreferrer"
											className="text-xs text-primary hover:underline mt-1 inline-block"
										>
											Ver documento →
										</a>
									)}
									<Adjuntos
										userId={userId}
										documentos={documentos.filter((d) => d.licenciaId === l.id)}
										fijo={{
											tipo: "CERTIFICADO",
											licenciaId: l.id,
											titulo: `Certificado ${typeLabel[l.type].toLowerCase()} ${formatDay(l.startDate)}`,
										}}
										puedeSubir={(esAdmin || esPropia) && l.status !== "CANCELLED" && l.status !== "REJECTED"}
										puedeBorrar={esAdmin}
										textoBoton="Adjuntar certificado"
										onCambio={recargarDocs}
									/>
								</div>
								<div className="flex items-center gap-0.5 shrink-0">
									{l.status === "PENDING" && (
										<>
											<Can role={APPROVER_ROLES}>
												<Button
													size="icon"
													variant="ghost"
													onClick={() => handleApprove(l)}
													title="Aprobar"
													className="h-8 w-8 text-emerald-600 hover:text-emerald-700"
												>
													<Check className="h-3.5 w-3.5" />
												</Button>
												<Button
													size="icon"
													variant="ghost"
													onClick={() => handleReject(l)}
													title="Rechazar"
													className="h-8 w-8 text-destructive hover:text-destructive"
												>
													<Ban className="h-3.5 w-3.5" />
												</Button>
											</Can>
											<Button
												size="icon"
												variant="ghost"
												onClick={() => openEditForm(l)}
												title="Editar"
												className="h-8 w-8"
											>
												<Pencil className="h-3.5 w-3.5" />
											</Button>
											<Button
												size="icon"
												variant="ghost"
												onClick={() => handleCancel(l)}
												title="Cancelar"
												className="h-8 w-8"
											>
												<X className="h-3.5 w-3.5" />
											</Button>
										</>
									)}
									<Can role={APPROVER_ROLES}>
										<Button
											size="icon"
											variant="ghost"
											onClick={() => handleDelete(l)}
											title="Eliminar"
											className="h-8 w-8 text-destructive hover:text-destructive"
										>
											<Trash2 className="h-3.5 w-3.5" />
										</Button>
									</Can>
								</div>
							</div>
						);
					})}
				</div>
			)}
		</div>
	);
}
