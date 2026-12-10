/** Formato de hoja A4 (márgenes en mm). */
export interface FormatoHoja {
	fuente: string;
	tamanoFuente: number;
	interlineado: number;
	margenSuperior: number;
	margenInferior: number;
	margenIzquierdo: number;
	margenDerecho: number;
	numerarPaginas: boolean;
}

export interface CausaResumen {
	id: number;
	number: string | null;
	title: string | null;
}

export interface EscritoResumen {
	id: number;
	titulo: string;
	caseId: number | null;
	createdAt: string;
	updatedAt: string;
	case: CausaResumen | null;
	plantilla: { id: number; nombre: string } | null;
	createdBy: { id: number; name: string };
}

export interface Escrito extends FormatoHoja {
	id: number;
	titulo: string;
	contenidoHtml: string;
	caseId: number | null;
	plantillaId: number | null;
	createdAt: string;
	updatedAt: string;
	case: CausaResumen | null;
}

export interface PlantillaResumen {
	id: number;
	nombre: string;
	descripcion: string | null;
	categoria: string | null;
	activa: boolean;
	updatedAt: string;
	createdBy: { id: number; name: string };
	_count: { escritos: number };
}

export interface EscritoPlantilla extends FormatoHoja {
	id: number;
	nombre: string;
	descripcion: string | null;
	categoria: string | null;
	contenidoHtml: string;
	activa: boolean;
	updatedAt: string;
}

export interface VariableEscrito {
	clave: string;
	etiqueta: string;
	grupo: string;
}

export interface VariablesResponse {
	variables: VariableEscrito[];
	valores: Record<string, string | null>;
}
