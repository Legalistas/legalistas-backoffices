export const BASE_URL = `${process.env.NEXT_PUBLIC_BACKEND_URL}`;
export const API_BASE_URL =
	`${process.env.NEXT_PUBLIC_BACKEND_URL_API}` ||
	`http://localhost:5000/api/v1`;

// Authentication Endpoints
export const LOGIN_ENDPOINT = `${API_BASE_URL}/auth/login`;
export const GOOGLE_LOGIN_ENDPOINT = `${API_BASE_URL}/auth/google`;
export const REGISTER_ENDPOINT = `${API_BASE_URL}/auth/register`;
export const LOGOUT_ENDPOINT = `${API_BASE_URL}/auth/logout`;
export const FORGOT_PASSWORD_ENDPOINT = `${API_BASE_URL}/auth/forgot-password`;
export const SESSION_PAUSE_ENDPOINT = `${API_BASE_URL}/auth/session-pause`;
export const SESSION_END_ENDPOINT = `${API_BASE_URL}/auth/session-end`;
export const CLOSE_OTHER_SESSIONS_ENDPOINT = `${API_BASE_URL}/auth/sessions/close-others`;

// Mailer Endpoints (envío de email con templates — vive en el backend,
// antes era /api/notifications/email propio del frontend con SMTP directo)
export const MAILER_SEND_ENDPOINT = `${API_BASE_URL}/mailer/send`;

// Sesiones propias (Mi perfil) y auditoría del equipo (Equipo → Auditoría)
export const ACTIVITY_LOGS_BY_USER_ENDPOINT = (userId: number) =>
	`${API_BASE_URL}/activity-logs/user/${userId}`;
export const AUDITORIA_ENDPOINT = `${API_BASE_URL}/activity-logs/auditoria`;

// RRHH — Ficha de empleado (UserEmployment)
export const EMPLOYMENT_ENDPOINT = `${API_BASE_URL}/employment`;
export const EMPLOYMENT_BY_USER_ENDPOINT = (userId: number) =>
	`${API_BASE_URL}/employment/${userId}`;

// RRHH — Contratos laborales
export const CONTRACTS_BY_USER_ENDPOINT = (userId: number) =>
	`${API_BASE_URL}/employment/${userId}/contracts`;
export const CONTRACT_BY_ID_ENDPOINT = (contractId: number) =>
	`${API_BASE_URL}/contracts/${contractId}`;

// RRHH — Control de asistencia
export const ATTENDANCE_BY_USER_ENDPOINT = (userId: number) =>
	`${API_BASE_URL}/employment/${userId}/attendance`;
export const ATTENDANCE_TOGGLE_ENDPOINT = (userId: number) =>
	`${API_BASE_URL}/employment/${userId}/attendance/toggle`;
export const ATTENDANCE_BY_ID_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/attendance/${id}`;

// RRHH — Licencias y vacaciones
export const LEAVES_BY_USER_ENDPOINT = (userId: number) =>
	`${API_BASE_URL}/employment/${userId}/leaves`;
/** PDF of the year's approved vacations. */
export const LEAVES_CONSTANCIA_ENDPOINT = (userId: number, anio: number) =>
	`${API_BASE_URL}/employment/${userId}/leaves/constancia?anio=${anio}`;
export const LEAVE_BY_ID_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/leaves/${id}`;
export const LEAVE_APPROVE_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/leaves/${id}/approve`;
export const LEAVE_REJECT_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/leaves/${id}/reject`;
export const LEAVE_CANCEL_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/leaves/${id}/cancel`;

// RRHH — Recibos de sueldo
export const PAYROLLS_BY_USER_ENDPOINT = (userId: number) =>
	`${API_BASE_URL}/employment/${userId}/payrolls`;
export const PAYROLL_BY_ID_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/payrolls/${id}`;
// Panel RR.HH. (dirección): /sueldos?periodo=, /contratos, /licencias
export const RRHH_PANEL_ENDPOINT = `${API_BASE_URL}/rrhh/panel`;
// Bandeja de WhatsApp (Twilio): /conversations, /conversations/:id, /messages/:id/media/:index
export const WHATSAPP_ENDPOINT = `${API_BASE_URL}/whatsapp`;
// Contenido editable de la app de clientes: /:clave (GET, PUT) y /archivos (subir un PDF).
export const CONFIGURACION_ENDPOINT = `${API_BASE_URL}/configuracion`;
// Bandeja de Potenciales (bot de WhatsApp y "Nuevo accidente" de la app): /, /:id/tomar, /:id/crm.
export const POTENCIALES_ENDPOINT = `${API_BASE_URL}/potenciales`;
// El recibo armado por el sistema: HTML para la vista previa y el PDF.
export const PAYROLL_RECIBO_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/payrolls/${id}/recibo`;
export const PAYROLL_RECIBO_PDF_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/payrolls/${id}/recibo/pdf`;

// RRHH — Legajo disciplinario
export const DISCIPLINARY_BY_USER_ENDPOINT = (userId: number) =>
	`${API_BASE_URL}/employment/${userId}/disciplinary`;
export const DISCIPLINARY_BY_ID_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/disciplinary/${id}`;
export const DISCIPLINARY_ACKNOWLEDGE_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/disciplinary/${id}/acknowledge`;

// RRHH — Capacitaciones y certificaciones
export const TRAININGS_BY_USER_ENDPOINT = (userId: number) =>
	`${API_BASE_URL}/employment/${userId}/trainings`;
export const TRAINING_BY_ID_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/trainings/${id}`;

// RRHH — Evaluaciones de desempeño
export const REVIEWS_BY_USER_ENDPOINT = (userId: number) =>
	`${API_BASE_URL}/employment/${userId}/reviews`;
export const REVIEW_BY_ID_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/reviews/${id}`;
export const REVIEW_SUBMIT_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/reviews/${id}/submit`;
export const REVIEW_ACKNOWLEDGE_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/reviews/${id}/acknowledge`;

// RRHH — Reclutamiento (candidatos)
export const CANDIDATES_ENDPOINT = `${API_BASE_URL}/rrhh/candidates`;
export const CANDIDATE_BY_ID_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/rrhh/candidates/${id}`;
export const CANDIDATE_STAGE_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/rrhh/candidates/${id}/stage`;
export const CANDIDATE_CV_UPLOAD_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/rrhh/candidates/${id}/cv`;

// RRHH — Onboarding / Offboarding (checklists)
export const CHECKLISTS_BY_USER_ENDPOINT = (userId: number) =>
	`${API_BASE_URL}/employment/${userId}/checklists`;
export const CHECKLIST_BY_ID_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/checklists/${id}`;
export const CHECKLIST_ITEMS_ENDPOINT = (checklistId: number) =>
	`${API_BASE_URL}/checklists/${checklistId}/items`;
export const CHECKLIST_ITEM_BY_ID_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/checklist-items/${id}`;

// RRHH — Documentos del legajo (MinIO, carpeta rrhh/) y reporte
export const RRHH_DOCUMENTOS_BY_USER_ENDPOINT = (userId: number) =>
	`${API_BASE_URL}/employment/${userId}/documentos`;
export const RRHH_DOCUMENTO_BY_ID_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/rrhh/documentos/${id}`;
export const RRHH_REPORTE_ENDPOINT = `${API_BASE_URL}/rrhh/reporte`;

// RRHH — Self-service del empleado logueado
export const ME_ATTENDANCE_STATUS_ENDPOINT = `${API_BASE_URL}/me/attendance/status`;
export const ME_ATTENDANCE_ACTION_ENDPOINT = `${API_BASE_URL}/me/attendance/action`;

// LEGAL CASES
export const CASES_ENDPOINT = `${API_BASE_URL}/cases`;
export const CASES_EXPIRATION_ALERTS_ENDPOINT = `${API_BASE_URL}/cases/expiration-alerts`;
// Lead del CRM de la causa: notas y reunión de entrada.
export const CASE_CRM_ENDPOINT = (caseId: number) =>
	`${API_BASE_URL}/cases/${caseId}/crm`;
// Línea de tiempo: registro cronológico de la causa.
export const CASE_TIMELINE_ENDPOINT = (caseId: number) =>
	`${API_BASE_URL}/cases/${caseId}/timeline`;
// Expedientes del caso.
export const CASE_FILES_ENDPOINT = (caseId: number) =>
	`${API_BASE_URL}/cases/${caseId}/files`;
// Subida al caso: sin `fileId` va a Documentos; con `fileId`, a los Escritos
// de ese expediente.
export const CASE_DOCUMENTS_ENDPOINT = (caseId: number) =>
	`${API_BASE_URL}/cases/${caseId}/documents`;
// Escritos y plantillas.
export const ESCRITOS_ENDPOINT = `${API_BASE_URL}/escritos`;
export const ESCRITO_ENDPOINT = (id: number) => `${API_BASE_URL}/escritos/${id}`;
// Vista previa: PDF de lo último guardado, sin archivarlo.
export const ESCRITO_PDF_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/escritos/${id}/pdf`;
// Genera el PDF y lo guarda en la carpeta del expediente.
export const ESCRITO_GUARDAR_PDF_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/escritos/${id}/guardar-pdf`;
export const ESCRITO_PDF_GUARDADO_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/escritos/${id}/pdf-guardado`;
// Datos que faltaban (estado civil, monto, %) cargados desde el escrito: se
// guardan en el cliente o el caso.
export const ESCRITO_DATOS_ENDPOINT = (id: number) => `${API_BASE_URL}/escritos/${id}/datos`;
export const ESCRITOS_VARIABLES_ENDPOINT = `${API_BASE_URL}/escritos/variables`;
export const ESCRITOS_PLANTILLAS_ENDPOINT = `${API_BASE_URL}/escritos/plantillas`;
/** POST { fileId, clave }: escrito del sistema de un clic (Foja Cero), con el PDF guardado. */
export const ESCRITOS_GENERAR_ENDPOINT = `${API_BASE_URL}/escritos/generar`;
export const ESCRITOS_PLANTILLA_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/escritos/plantillas/${id}`;
// Subpath de la carpeta del expediente (en la raíz del caso: `2_JUDICIAL_… nº …/`).
export const CASE_EXPEDIENTE_FOLDER_ENDPOINT = (
	caseId: number,
	fileId: number,
) => `${API_BASE_URL}/cases/${caseId}/minio/expediente/${fileId}`;

// SRT — Formularios (maestro de abogados SRT + info del caso)
export const CASE_SRT_INFO_ENDPOINT = (caseId: number) =>
	`${API_BASE_URL}/cases/${caseId}/srt-info`;
export const CASE_SRT_FORMS_ENDPOINT = (caseId: number) =>
	`${API_BASE_URL}/cases/${caseId}/srt-forms`;
export const CASE_SRT_FORM_DOWNLOAD_ENDPOINT = (
	caseId: number,
	formId: number,
) => `${API_BASE_URL}/cases/${caseId}/srt-forms/${formId}/download`;
export const SRT_LAWYERS_ENDPOINT = `${API_BASE_URL}/lawyers`;
export const SRT_LAWYER_BY_ID_ENDPOINT = (userId: number) =>
	`${API_BASE_URL}/lawyers/${userId}`;
export const SRT_LAWYERS_ELIGIBLE_USERS_ENDPOINT = `${API_BASE_URL}/lawyers/eligible-users`;

// KPIs — manuales
export const MANUAL_KPIS_CATALOG_ENDPOINT = `${API_BASE_URL}/manual-kpis/catalog`;
export const MANUAL_KPIS_ENDPOINT = `${API_BASE_URL}/manual-kpis`;
export const MANUAL_KPI_BY_ID_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/manual-kpis/${id}`;

// KPIs — automáticos por área
export const KPI_LEGAL_ENDPOINT = `${API_BASE_URL}/kpis/legal`;
// Próximamente: /kpis/sales, /kpis/marketing, /kpis/accounting, /kpis/summary

// CRM Monitor (Proyecto 3) — alertas de estancamiento + reporte semanal
export const CRM_MONITOR_REPORT_ENDPOINT = `${API_BASE_URL}/crm-monitor/report`;
export const CRM_MONITOR_RUN_ENDPOINT = `${API_BASE_URL}/crm-monitor/run`;
export const CRM_MONITOR_RULES_ENDPOINT = `${API_BASE_URL}/crm-monitor/rules`;
export const CRM_MONITOR_REVISADA_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/crm-monitor/alerts/${id}/revisada`;

// Case Analyzer (Proyecto 4) — análisis de expedientes con IA
export const CASE_ANALYSIS_LIST_ENDPOINT = (caseId: number | string) =>
	`${API_BASE_URL}/cases/${caseId}/analysis`;
export const CASE_ANALYSIS_DETAIL_ENDPOINT = (
	caseId: number | string,
	analysisId: number | string,
) => `${API_BASE_URL}/cases/${caseId}/analysis/${analysisId}`;
// El endpoint POST para crear/subir usa CASE_ANALYSIS_LIST_ENDPOINT (misma URL, verbo POST).

export const CASES_NOTES_CREATE_ENDPOINT = (caseId: number) =>
	`${API_BASE_URL}/cases/${caseId}/notes`;
export const CASES_NOTES_DELETE_ENDPOINT = (caseId: number, noteId: number) =>
	`${API_BASE_URL}/cases/${caseId}/notes/${noteId}`;

export const CASES_FILES_BY_CASE_ID_ENDPOINT = (
	caseId: number,
	fileId: number,
) => `${API_BASE_URL}/cases/${caseId}/files/${fileId}`;

export const CASES_FILES_DELETE_BY_CASE_ID_ENDPOINT = (
	caseId: number,
	fileId: number,
) => `${API_BASE_URL}/cases/${caseId}/files/${fileId}`;

export const CASES_FILES_MOVEMENTS_CREATE_ENDPOINT = (
	caseId: number,
	fileId: number,
) => `${API_BASE_URL}/cases/${caseId}/files/${fileId}/movements`;

export const CASES_FILES_PARTS_CREATE_ENDPOINT = (
	caseId: number,
	fileId: number,
) => `${API_BASE_URL}/cases/${caseId}/files/${fileId}/parts`;
export const CASES_FILES_PARTS_UPDATE_ENDPOINT = (
	caseId: number,
	fileId: number,
	partId: number,
) => `${API_BASE_URL}/cases/${caseId}/files/${fileId}/parts/${partId}`;
export const CASES_FILES_PARTS_DELETE_ENDPOINT = (
	caseId: number,
	fileId: number,
	partId: number,
) => `${API_BASE_URL}/cases/${caseId}/files/${fileId}/parts/${partId}`;

export const CASES_FILES_NOTES_CREATE_ENDPOINT = (
	caseId: number,
	fileId: number,
) => `${API_BASE_URL}/cases/${caseId}/files/${fileId}/notes`;

export const CASES_FILES_NOTES_DELETE_ENDPOINT = (
	caseId: number,
	fileId: number,
	noteId: number,
) => `${API_BASE_URL}/cases/${caseId}/files/${fileId}/notes/${noteId}`;

export const CASES_FILES_EXPENSES_CREATE_ENDPOINT = (
	caseId: number,
	fileId: number,
) => `${API_BASE_URL}/cases/${caseId}/files/${fileId}/expenses`;

export const CASES_FILES_EXPENSES_UPDATE_ENDPOINT = (
	caseId: number,
	fileId: number,
	expenseId: number,
) => `${API_BASE_URL}/cases/${caseId}/files/${fileId}/expenses/${expenseId}`;

export const CASES_FILES_EXPENSES_DELETE_ENDPOINT = (
	caseId: number,
	fileId: number,
	expenseId: number,
) => `${API_BASE_URL}/cases/${caseId}/files/${fileId}/expenses/${expenseId}`;

export const CASE_CEDULAS_ENDPOINT = (caseId: number) =>
	`${API_BASE_URL}/cases/${caseId}/cedulas`;

export const CASE_CEDULAS_DRAFT_ENDPOINT = (caseId: number) =>
	`${API_BASE_URL}/cases/${caseId}/cedulas/draft`;

export const CASE_CEDULA_BY_ID_ENDPOINT = (caseId: number, cedulaId: number) =>
	`${API_BASE_URL}/cases/${caseId}/cedulas/${cedulaId}`;

// Legacy: cédulas a nivel expediente (usado por FilesCedulas)
export const CASES_FILES_CEDULAS_ENDPOINT = (caseId: number, fileId: number) =>
	`${API_BASE_URL}/cases/${caseId}/files/${fileId}/cedulas`;

export const CASES_FILES_CEDULAS_BY_ID_ENDPOINT = (
	caseId: number,
	fileId: number,
	cedulaId: number,
) => `${API_BASE_URL}/cases/${caseId}/files/${fileId}/cedulas/${cedulaId}`;

export const CASES_CONSULTATIONS_GET_ALL_ENDPOINT = `${API_BASE_URL}/consultations`;
export const CASES_CONSULTATIONS_MARK_ALL_READ_ENDPOINT = `${API_BASE_URL}/consultations/mark-all-read`;
export const CASES_CONSULTATIONS_GET_BY_ID_ENDPOINT = (id: string | number) =>
	`${API_BASE_URL}/consultations/${id}`;
export const CASES_CONSULTATIONS_MARK_READ_ENDPOINT = (id: string | number) =>
	`${API_BASE_URL}/consultations/${id}/mark-read`;
export const CASES_CONSULTATIONS_SEND_MESSAGE_ENDPOINT = (
	id: string | number,
) => `${API_BASE_URL}/consultations/${id}/messages`;
export const CASES_CONSULTATIONS_CLOSE_ENDPOINT = (id: string | number) =>
	`${API_BASE_URL}/consultations/${id}/close`;
export const CASES_CONSULTATIONS_REOPEN_ENDPOINT = (id: string | number) =>
	`${API_BASE_URL}/consultations/${id}/reopen`;

export const CASES_CONSULTATIONS_CREATE_ENDPOINT = (caseId: number) =>
	`${API_BASE_URL}/cases/${caseId}/consultation`;

export const CASES_CONSULTATIONS_DELETE_ENDPOINT = (
	caseId: number,
	consultationId: number,
) => `${API_BASE_URL}/cases/${caseId}/consultation/${consultationId}`;

export const CASES_CONSULTATIONS_MESSAGES_ENDPOINT = (caseId: number) =>
	`${API_BASE_URL}/cases/${caseId}/consultation/sendMessages`;

// CASE PARTS (Partes del Caso)
export const CASE_PARTS_ENDPOINT = (caseId: number) =>
	`${API_BASE_URL}/cases/${caseId}/parts`;
export const CASE_PART_BY_ID_ENDPOINT = (caseId: number, partId: number) =>
	`${API_BASE_URL}/cases/${caseId}/parts/${partId}`;

// CASE EXPENSES (Gastos del Caso)
export const CASE_EXPENSES_ENDPOINT = (caseId: number) =>
	`${API_BASE_URL}/cases/${caseId}/expenses`;
export const CASE_EXPENSE_BY_ID_ENDPOINT = (
	caseId: number,
	expenseId: number,
) => `${API_BASE_URL}/cases/${caseId}/expenses/${expenseId}`;

// CASE EVENTS
export const CASE_EVENTS_ENDPOINT = (caseId: number) =>
	`${API_BASE_URL}/cases/${caseId}/events`;
export const CASE_EVENT_BY_ID_ENDPOINT = (caseId: number, eventId: number) =>
	`${API_BASE_URL}/cases/${caseId}/events/${eventId}`;

// CASE DEADLINES
export const CASE_DEADLINES_ENDPOINT = (caseId: number) =>
	`${API_BASE_URL}/cases/${caseId}/deadlines`;
export const CASE_DEADLINE_BY_ID_ENDPOINT = (
	caseId: number,
	deadlineId: number,
) => `${API_BASE_URL}/cases/${caseId}/deadlines/${deadlineId}`;
// Vista previa del vencimiento (fecha de notificación + días), sin guardar.
export const CASE_DEADLINE_CALCULATE_ENDPOINT = (caseId: number) =>
	`${API_BASE_URL}/cases/${caseId}/deadlines/calculate`;

// Customers
export const CUSTOMERS_ENDPOINT = `${API_BASE_URL}/customers`;
export const CUSTOMERS_EXPORT_ENDPOINT = `${API_BASE_URL}/customers/export`;
export const USERS_ENDPOINT = `${API_BASE_URL}/users`;
export const LAWYERS_ENDPOINT = `${API_BASE_URL}/users/lawyers`;
export const SELLERS_ENDPOINT = `${API_BASE_URL}/users/sellers`;

export const USER_PROFILE_ENDPOINT = `${API_BASE_URL}/users/profile`;
export const MY_NOTIFICATION_PREFS_ENDPOINT = `${API_BASE_URL}/users/me/notification-preferences`;
export const USER_NOTIFICATIONS_MARK_ALL_READ_ENDPOINT = (userId: number) =>
	`${API_BASE_URL}/users/${userId}/notifications/read`;

// CRM ENDPOINTS
export const LEADS_ENDPOINT = `${API_BASE_URL}/crm/leads`;

export const LEADS_NOTES_ENDPOINT = (leadId: number) =>
	`${API_BASE_URL}/crm/leads/${leadId}/note`;

export const LEADS_NOTES_UPDATE_ENDPOINT = (leadId: number, noteId: number) =>
	`${API_BASE_URL}/crm/leads/${leadId}/note/${noteId}`;
export const LEADS_NOTES_DELETE_ENDPOINT = (leadId: number, noteId: number) =>
	`${API_BASE_URL}/crm/leads/${leadId}/note/${noteId}`;

export const LEADS_UPLOAD_ENDPOINT = (leadId: number) =>
	`${API_BASE_URL}/crm/leads/${leadId}/documents`;
// URL de descarga: firmada si está en MinIO (00_CRM/…), o la ruta vieja del disco.
export const LEADS_DOCUMENT_URL_ENDPOINT = (leadId: number, documentId: number) =>
	`${API_BASE_URL}/crm/leads/${leadId}/documents/${documentId}/url`;
export const LEADS_DOCUMENTS_DELETE_ENDPOINT = (
	leadId: number,
	documentId: number,
) => `${API_BASE_URL}/crm/leads/${leadId}/documents/${documentId}`;
// Carta Poder SRT / Acepta Patrocinio generated from the lead.
export const LEADS_SRT_DOCUMENT_ENDPOINT = (
	leadId: number,
	tipo: "carta-poder" | "patrocinio",
) => `${API_BASE_URL}/crm/leads/${leadId}/srt-documents/${tipo}`;

export const STATISTICS_CRM_ALL_ENDPOINT = `${API_BASE_URL}/statistics/crm-all`;
export const STATISTICS_CRM_DASHBOARD_ENDPOINT = `${API_BASE_URL}/statistics/crm-overview`;
export const STATISTICS_CRM_DASHBOARD_SC_ENDPOINT = `${API_BASE_URL}/statistics/crm-source-channel`;
export const STATISTICS_CRM_DASHBOARD_STATES_ENDPOINT = `${API_BASE_URL}/statistics/crm-states`;

export const STATISTICS_LAW_DASHBOARD_ENDPOINT = `${API_BASE_URL}/statistics/causes-overview`;
export const STATISTICS_LEGAL_OVERVIEW_ENDPOINT = `${API_BASE_URL}/statistics/legal-overview`;
export const RECENT_CASES_ENDPOINT = `${API_BASE_URL}/statistics/recent-cases`;
export const STATISTICS_MOVEMENTS_ENDPOINT = `${API_BASE_URL}/statistics/movements`;
export const STATISTICS_EVENTS_ENDPOINT = `${API_BASE_URL}/statistics/events`;
export const CALCULATOR_CAUSES_LIST_ENDPOINT = `${API_BASE_URL}/statistics/cause-calculator`;

// DASHBOARD ENDPOINTS
export const DASHBOARD_LEGAL_STATS_ENDPOINT = `${API_BASE_URL}/dashboard/legal-stats`;
// Seguimiento de Ventas: eventos que el cliente todavía no confirmó.
export const DASHBOARD_PENDING_VIDEO_CALLS_ENDPOINT = `${API_BASE_URL}/dashboard/videollamadas-pendientes`;

// PARTIES ENDPOINTS
// Catálogo global de partes reutilizables — aseguradoras, peritos habituales.
// Se carga una vez y se reutiliza entre expedientes (relevamiento 5.3).
export const PARTIES_ENDPOINT = `${API_BASE_URL}/parties`;
export const PARTY_BY_ID_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/parties/${id}`;

// TASKS ENDPOINTS
export const TASKS_ENDPOINT = `${API_BASE_URL}/tasks`;
export const TASKS_CASES_ENDPOINT = `${API_BASE_URL}/tasks/cases`;
export const TASK_BY_ID_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/tasks/${id}`;

// UPLOAD ENDPOINTS
export const SETTINGS_JURISDICTIONS_ENDPOINT = `${API_BASE_URL}/settings/jurisdictions`;
export const SETTINGS_JURISDICTIONS_EXPORT_EXCEL_ENDPOINT = `${API_BASE_URL}/settings/jurisdictions/export-excel`;
export const UPLOAD_ENDPOINT = `${API_BASE_URL}/upload`;
export const SETTINGS_HOLIDAY_ENDPOINT = `${API_BASE_URL}/settings/holidays`;
export const SETTINGS_COUNTRIES_ENDPOINT = `${API_BASE_URL}/settings/countries`;
// Localidades por provincia: `${SETTINGS_STATES_ENDPOINT}/${stateId}/localities`
export const SETTINGS_STATES_ENDPOINT = `${API_BASE_URL}/settings/states`;
export const SETTINGS_ROLES_ENDPOINT = `${API_BASE_URL}/settings/roles`;
export const SETTINGS_DEADLINE_TYPES_ENDPOINT = `${API_BASE_URL}/settings/deadline-types`;

// CHAT ENDPOINTS
export const CHAT_MESSAGES_ENDPOINT = `${API_BASE_URL}/chat/messages`;
export const CHAT_RECENT_ENDPOINT = `${API_BASE_URL}/chat/recent`;
export const CHAT_HISTORY_ENDPOINT = (userId: number) =>
	`${API_BASE_URL}/chat/messages/${userId}`;
export const CHAT_READ_ENDPOINT = (userId: number) =>
	`${API_BASE_URL}/chat/messages/${userId}/read`;

export const CALENDARS_EVENTS_ENDPOINT = `${API_BASE_URL}/calendar`;
export const CALENDAR_UNIFIED_ENDPOINT = `${API_BASE_URL}/calendar/unified`;
export const CALENDAR_EVENT_BY_ID_ENDPOINT = (id: string | number) =>
	`${API_BASE_URL}/calendar/${id}`;

// Google Calendar
export const GOOGLE_CALENDAR_AUTH_URL_ENDPOINT = `${API_BASE_URL}/google-calendar/auth-url`;
export const GOOGLE_CALENDAR_CALLBACK_ENDPOINT = `${API_BASE_URL}/google-calendar/callback`;
export const GOOGLE_CALENDAR_STATUS_ENDPOINT = `${API_BASE_URL}/google-calendar/status`;
export const GOOGLE_CALENDAR_DISCONNECT_ENDPOINT = `${API_BASE_URL}/google-calendar/disconnect`;
export const GOOGLE_CALENDAR_SYNC_ENDPOINT = `${API_BASE_URL}/google-calendar/sync`;

export const NOTIFICATIONS_ENDPOINT = (userId: number) =>
	`${API_BASE_URL}/notifications/${userId}`;
export const NOTIFICATIONS_READ_ENDPOINT = (notificationId: number) =>
	`${API_BASE_URL}/notifications/${notificationId}/read`;

// Push del informe trimestral al cliente. El backend (legalistas_backend) ya
// resuelve OneSignal — el frontend solo le pasa el caseId, el título, el mensaje
// y el link.
export const CASE_INFORME_PUSH_ENDPOINT = (caseId: number) =>
	`${API_BASE_URL}/cases/${caseId}/informe/push`;

export const CASH_ENDPOINT = `${API_BASE_URL}/cash`;

export const CREDIT_CARDS_ENDPOINT = `${API_BASE_URL}/credit-cards`;
export const CREDIT_CARD_BY_ID_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/credit-cards/${id}`;
export const CREDIT_CARD_SETTLE_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/credit-cards/${id}/settle`;

// ============================================================================
// CONTABLE - Gestor de Gastos e Ingresos (A Cobrar / A Pagar)
// ============================================================================

// Presupuestos (Gestor de Gastos e Ingresos): ítems por categoría + PDF.
export const PRESUPUESTOS_ENDPOINT = `${API_BASE_URL}/accounting/presupuestos`;
export const PRESUPUESTO_ENDPOINT = (id: number) => `${PRESUPUESTOS_ENDPOINT}/${id}`;
export const PRESUPUESTO_PREVIEW_ENDPOINT = (id: number) => `${PRESUPUESTOS_ENDPOINT}/${id}/preview`;
export const PRESUPUESTO_PDF_ENDPOINT = (id: number) => `${PRESUPUESTOS_ENDPOINT}/${id}/pdf`;
export const PRESUPUESTO_CATEGORIAS_ENDPOINT = `${PRESUPUESTOS_ENDPOINT}/categorias`;
export const PRESUPUESTO_CATEGORIA_ENDPOINT = (id: number) => `${PRESUPUESTO_CATEGORIAS_ENDPOINT}/${id}`;
export const SCHEDULED_TX_ENDPOINT = `${API_BASE_URL}/accounting/scheduled`;
export const SCHEDULED_TX_SUMMARY_ENDPOINT = `${API_BASE_URL}/accounting/scheduled/summary`;
export const SCHEDULED_TX_BY_ID_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/accounting/scheduled/${id}`;
export const SCHEDULED_TX_MARK_PAID_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/accounting/scheduled/${id}/mark-paid`;
export const SCHEDULED_TX_MARK_PENDING_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/accounting/scheduled/${id}/mark-pending`;
export const SCHEDULED_TX_CANCEL_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/accounting/scheduled/${id}/cancel`;

// ============================================================================
// NEGOTIATIONS MODULE - Sistema de Negociaciones
// ============================================================================

// Negotiations base endpoint
export const NEGOTIATIONS_ENDPOINT = `${API_BASE_URL}/negotiations`;

// Get negotiable causes (cases in stage 2)
export const NEGOTIATIONS_NEGOTIABLE_CAUSES_ENDPOINT = `${API_BASE_URL}/negotiations/negotiable-causes`;

// Get negotiations count by status
export const NEGOTIATIONS_COUNT_ENDPOINT = `${API_BASE_URL}/negotiations/count`;

// Individual negotiation endpoints
export const NEGOTIATION_BY_ID_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/negotiations/${id}`;

// Negotiation offers endpoints
export const NEGOTIATION_OFFERS_ENDPOINT = (negotiationId: number) =>
	`${API_BASE_URL}/negotiations/${negotiationId}/offers`;

export const NEGOTIATION_ACCEPT_OFFER_ENDPOINT = (
	negotiationId: number,
	offerId: number,
) => `${API_BASE_URL}/negotiations/${negotiationId}/offers/${offerId}/accept`;

// Abogados contraparte (reutilizables): GET ?search=, POST; PUT /:id
export const NEGOTIATION_ABOGADOS_CONTRAPARTE_ENDPOINT = `${API_BASE_URL}/negotiations/abogados-contraparte`;

// Casilla desde la que salen los mails de negociaciones ({ configurada, direccion })
export const NEGOTIATION_CASILLA_MAIL_ENDPOINT = `${API_BASE_URL}/negotiations/casilla-mail`;

// Línea de tiempo: eventos (GET, DELETE /:eventoId), mails (POST) y respuestas (POST)
export const NEGOTIATION_EVENTOS_ENDPOINT = (negotiationId: number) =>
	`${API_BASE_URL}/negotiations/${negotiationId}/eventos`;
export const NEGOTIATION_MAILS_ENDPOINT = (negotiationId: number) =>
	`${API_BASE_URL}/negotiations/${negotiationId}/mails`;
export const NEGOTIATION_RESPUESTAS_ENDPOINT = (negotiationId: number) =>
	`${API_BASE_URL}/negotiations/${negotiationId}/respuestas`;

// ============================================================================
// CLOSING MANAGER MODULE - Sistema de Gestión de Cierres
// ============================================================================

// Closings base endpoint
export const CLOSINGS_ENDPOINT = `${API_BASE_URL}/closings`;

// Create closing from negotiation
export const CLOSINGS_FROM_NEGOTIATION_ENDPOINT = (negotiationId: number) =>
	`${API_BASE_URL}/closings/from-negotiation/${negotiationId}`;

// KPIs financieros (mensuales/anuales)
export const CLOSINGS_KPIS_ENDPOINT = `${API_BASE_URL}/closings/kpis`;

// Cobros del mes (por fecha de cobro) y parte de los abogados representantes
export const CLOSINGS_COBROS_ENDPOINT = `${API_BASE_URL}/closings/cobros`;

// Exportar cierres a Excel/CSV
export const CLOSINGS_EXPORT_ENDPOINT = `${API_BASE_URL}/closings/export`;

// Lista de usuarios habilitados a registrar cobros (HP/PCL)
export const CLOSINGS_CHARGE_COLLECTORS_ENDPOINT = `${API_BASE_URL}/closings/charge-collectors`;

// Individual closing endpoints
export const CLOSING_BY_ID_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/closings/${id}`;

// Inline edit del campo detalle
export const CLOSING_DETAIL_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/closings/${id}/detail`;

// Historial de pagos parciales HP/PCL de un cierre
// "Liquidar honorarios": HP + PCL + gastos de la causa a cobrarle al cliente.
export const CLOSING_LIQUIDACION_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/closings/${id}/liquidacion`;
export const CLOSING_PAYMENTS_ENDPOINT = (id: number, subtype: "fee" | "pcl") =>
	`${API_BASE_URL}/closings/${id}/payments?subtype=${subtype}`;

// ============================================================================
// POSTS / BLOG MODULE - Sistema de Posts estilo WordPress
// ============================================================================

//https://backend.legalistas.ar/api/v1/posts
// Get all posts with filters, Create new post
export const POSTS_ENDPOINT = `${API_BASE_URL}/posts`;

// Get, update, delete post by ID
export const POST_BY_ID_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/posts/${id}`;

// Get post by slug
export const POST_BY_SLUG_ENDPOINT = (slug: string) =>
	`${API_BASE_URL}/posts/slug/${slug}`;

// Get related posts
export const POST_RELATED_ENDPOINT = (slug: string) =>
	`${API_BASE_URL}/posts/slug/${slug}/related`;

// Get posts by category
export const POSTS_BY_CATEGORY_ENDPOINT = (slug: string) =>
	`${API_BASE_URL}/posts/category/${slug}`;

// Get posts by tag
export const POSTS_BY_TAG_ENDPOINT = (slug: string) =>
	`${API_BASE_URL}/posts/tag/${slug}`;

// Get all categories
export const POSTS_CATEGORIES_ENDPOINT = `${API_BASE_URL}/posts/categories`;

// Get all tags
export const POSTS_TAGS_ENDPOINT = `${API_BASE_URL}/posts/tags`;

// Get recent posts
export const POSTS_RECENT_ENDPOINT = `${API_BASE_URL}/posts/recent`;

// Search posts
export const POSTS_SEARCH_ENDPOINT = `${API_BASE_URL}/posts/search`;

// INFORME TRIMESTRAL
export const CASE_INFORME_ENDPOINT = (caseId: number) =>
	`${API_BASE_URL}/cases/${caseId}/informe`;

// Genera el PDF del informe trimestral server-side (Puppeteer). El backend
// no persiste nada acá: solo renderiza y devuelve el PDF.
export const CASE_INFORME_GENERATE_PDF_ENDPOINT = (caseId: number) =>
	`${API_BASE_URL}/cases/${caseId}/informe/generate-pdf`;

// Vista previa: el HTML del informe tal cual sale en el PDF ({ html }).
export const CASE_INFORME_PREVIEW_ENDPOINT = (caseId: number) =>
	`${API_BASE_URL}/cases/${caseId}/informe/preview`;

// Historial: versiones del informe con sus envíos al cliente.
export const CASE_INFORMES_ENDPOINT = (caseId: number) =>
	`${API_BASE_URL}/cases/${caseId}/informes`;

// Manda una versión del informe (EMAIL | WHATSAPP | PUSH) y registra el envío.
export const CASE_INFORME_ENVIOS_ENDPOINT = (caseId: number, documentId: number) =>
	`${API_BASE_URL}/cases/${caseId}/informes/${documentId}/envios`;

// PDF de un informe por su token (público; lo que abre el link del cliente).
export const INFORME_DESCARGA_URL = (token: string) =>
	`${API_BASE_URL}/client-portal/public/descargas/${token}`;

// LEXIA - Analista IA
export const LEXIA_ANALYTICS_ENDPOINT = `${API_BASE_URL}/lexia/analytics`;

// SISFE (autoconsulta del Poder Judicial de Santa Fe): sesión y novedades
export const SISFE_CONEXION_ENDPOINT = `${API_BASE_URL}/sisfe/conexion`;
export const SISFE_SINCRONIZAR_ENDPOINT = `${API_BASE_URL}/sisfe/sincronizar`;
export const SISFE_CASO_ENDPOINT = (caseId: number | string) =>
	`${API_BASE_URL}/sisfe/casos/${caseId}`;

// Celebraciones: Papá Noel a mano para todos (solo Jonatan)
export const PAPA_NOEL_ENDPOINT = `${API_BASE_URL}/celebraciones/papa-noel`;
export const GRINCH_ENDPOINT = `${API_BASE_URL}/celebraciones/grinch`;
export const FUEGOS_ENDPOINT = `${API_BASE_URL}/celebraciones/fuegos`;
export const CELEBRACIONES_CONFIG_ENDPOINT = `${API_BASE_URL}/celebraciones/config`;

// CRM Analyzer - notas crudas → mensaje prolijo para la abogada/o (IA)
export const CRM_ANALYZER_ENDPOINT = `${API_BASE_URL}/crm-analyzer/analyze`;

// Web Contact - bandeja de contactos del formulario público (legalistas.ar)
export const WEB_CONTACT_ENDPOINT = `${API_BASE_URL}/web-contact`;
export const WEB_CONTACT_REJECT_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/web-contact/${id}/reject`;
export const WEB_CONTACT_CONVERT_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/web-contact/${id}/convert`;
export const WEB_CONTACT_FACTIBILIDAD_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/web-contact/${id}/factibilidad`;

// ============================================================================
// REPRESENTATIVES MODULE - Seguimiento de desempeño de representantes
// ============================================================================

// Agregador de KPIs por período (mes/año) — devuelve global + lista ordenada
export const REPRESENTATIVES_KPIS_ENDPOINT = `${API_BASE_URL}/representatives/kpis`;

// Asignación de nivel para un (mes, año) específico — se guarda en historial
// (la ruta del backend es PATCH /employments/:userId/representative-level)
export const REPRESENTATIVE_LEVEL_ENDPOINT = (userId: number) =>
	`${API_BASE_URL}/employments/${userId}/representative-level`;

// Historial completo de medallas de un representante (todas las entradas)
export const REPRESENTATIVE_LEVELS_HISTORY_ENDPOINT = (userId: number) =>
	`${API_BASE_URL}/representatives/${userId}/levels`;

// ============================================================================
// MINIO MODULE — bootstrap, health, backfill y resync de carpetas de casos
// ============================================================================
export const MINIO_HEALTH_ENDPOINT = `${API_BASE_URL}/minio/health`;
export const MINIO_BOOTSTRAP_ENDPOINT = `${API_BASE_URL}/minio/bootstrap`;
export const MINIO_BACKFILL_ENDPOINT = `${API_BASE_URL}/minio/backfill`;
export const MINIO_CLEANUP_OLD_SUBSTAGES_ENDPOINT = `${API_BASE_URL}/minio/cleanup-old-substages`;
export const MINIO_RESYNC_CASE_ENDPOINT = (caseId: number) =>
	`${API_BASE_URL}/minio/cases/${caseId}/resync`;
export const MINIO_RESYNC_LEAD_ENDPOINT = (leadId: number) =>
	`${API_BASE_URL}/minio/leads/${leadId}/resync`;

// Verificar disponibilidad de slug (admin)
export const POSTS_SLUG_CHECK_ENDPOINT = `${API_BASE_URL}/posts/slug-check`;

// Autores elegibles para firmar posts (E-E-A-T)
export const POSTS_AUTHORS_ENDPOINT = `${API_BASE_URL}/posts/authors`;
export const POST_AUTHOR_BY_ID_ENDPOINT = (id: number) =>
	`${API_BASE_URL}/posts/authors/${id}`;

// Subida de imágenes del blog (admin frontend — no toca el backend)
export const BLOG_UPLOAD_ENDPOINT = "/api/blog/upload";

// AI endpoints (admin only)
export const POSTS_AI_ANALYZE_ENDPOINT = `${API_BASE_URL}/posts/ai/analyze`;
export const POSTS_AI_GENERATE_META_ENDPOINT = `${API_BASE_URL}/posts/ai/generate-meta`;
export const POSTS_AI_GENERATE_TITLES_ENDPOINT = `${API_BASE_URL}/posts/ai/generate-titles`;
export const POSTS_AI_SUGGEST_KEYWORD_ENDPOINT = `${API_BASE_URL}/posts/ai/suggest-keyword`;
export const POSTS_AI_GENERATE_FAQ_ENDPOINT = `${API_BASE_URL}/posts/ai/generate-faq`;
export const POSTS_AI_INTERNAL_LINKS_ENDPOINT = `${API_BASE_URL}/posts/ai/suggest-internal-links`;

// ============================================================================
// CAJA CONTABLE — módulo /caja (cajas, movimientos, transferencias, rubros)
// ============================================================================
export const CAJA_ENDPOINT = `${API_BASE_URL}/caja`;
/** Caja Agustín privada: mismas rutas que /caja, con sus propias cajas, rubros y tarjetas. */
export const CAJA_PRIVADA_ENDPOINT = `${API_BASE_URL}/caja-privada`;

// Workspace: gestión de trabajo tipo Asana (equipos, proyectos, tableros y tareas).
export const WORKSPACE_ENDPOINT = `${API_BASE_URL}/workspace`;

// Agente IA por WhatsApp (backend modules/agente)
// Mi WhatsApp para el agente (cualquiera del equipo): GET, POST /codigo, POST /desactivar
export const AGENTE_MI_VINCULO_ENDPOINT = `${API_BASE_URL}/agente/mi-vinculo`;
// Módulo Agente (solo superadmin): estado, vínculos y conversaciones
export const AGENTE_ESTADO_ENDPOINT = `${API_BASE_URL}/agente/estado`;
export const AGENTE_VINCULOS_ENDPOINT = `${API_BASE_URL}/agente/vinculos`;
export const AGENTE_CONVERSACIONES_ENDPOINT = `${API_BASE_URL}/agente/conversaciones`;
