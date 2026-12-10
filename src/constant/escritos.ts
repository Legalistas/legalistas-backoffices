import { Role } from "@/constant/user";

/**
 * Roles con acceso a Escritos. Espejo de ESCRITOS_ROLES del backend
 * (src/modules/escritos/access.ts): el backend bloquea, esto arma el menú.
 */
export const ESCRITOS_ROLES: string[] = [
	Role.ADMINISTRATOR,
	"administrator",
	Role.DIRECTOR_GENERAL_CEO,
	Role.GERENTE_GENERAL_COO,
	Role.DIRECTOR_AREA_IT,
	Role.DIRECTORA_AREA_LEGAL,
	Role.COORDINADOR_LEGAL,
	Role.ABOGADO_REPRESENTANTE,
	"abogado_interno",
	"asistente_legal",
];

export const FUENTES = ["Times New Roman", "Arial", "Calibri", "Garamond"] as const;

/** Igual que STACK_FUENTES del backend (alternativas métricamente compatibles). */
export const STACK_FUENTES: Record<string, string> = {
	"Times New Roman": "'Times New Roman', Tinos, 'Liberation Serif', serif",
	Arial: "Arial, Arimo, 'Liberation Sans', Helvetica, sans-serif",
	Calibri: "Calibri, Carlito, 'Liberation Sans', sans-serif",
	Garamond: "Garamond, 'EB Garamond', 'Liberation Serif', serif",
};

export const INTERLINEADOS = [1, 1.15, 1.5, 2] as const;
export const TAMANOS_FUENTE = [10, 11, 12, 13, 14] as const;
