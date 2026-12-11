// Quién usa las herramientas de IA de casos (Análisis IA del expediente y
// Analista IA): dirección y todo Legales, menos los abogados representantes.
// Misma lista que CASE_ANALYZER_ALLOWED_ROLES del backend.
export const ROLES_IA_CASOS: ReadonlySet<string> = new Set([
	"administrator",
	"director_general_ceo",
	"director_area_it",
	"directora_area_contable",
	"directora_area_legal",
	"coordinador_legal",
	"abogado_interno",
	"asistente_legal",
]);

export const tieneRolIaCasos = (rol: string | null | undefined): boolean =>
	ROLES_IA_CASOS.has(rol?.toLowerCase() ?? "");
