/** Datos de ejemplo del gestor de archivos (bucket de MinIO). Nada se sube ni se borra de verdad. */
import { SECTION_CASES, SECTION_CRM, STAGES_CASES, STAGES_CRM } from "@/constant/storage-structure";
import type { Tone } from "@/components/nuevo/ui";

export interface Nodo {
	/** Ruta completa; las carpetas terminan en "/". */
	key: string;
	name: string;
	carpeta: boolean;
	/** Bytes (0 en carpetas: se calcula sumando). */
	size: number;
	/** ISO o null en carpetas. */
	modificado: string | null;
	subidoPor?: string;
}

export type TipoArchivo = "pdf" | "imagen" | "documento" | "planilla" | "otro";

export const TIPOS: Record<TipoArchivo, { label: string; tone: Tone }> = {
	pdf: { label: "PDF", tone: "rose" },
	imagen: { label: "Imagen", tone: "violet" },
	documento: { label: "Documento", tone: "blue" },
	planilla: { label: "Planilla", tone: "emerald" },
	otro: { label: "Otro", tone: "slate" },
};

export function tipoDe(name: string): TipoArchivo {
	if (/\.pdf$/i.test(name)) return "pdf";
	if (/\.(jpe?g|png|gif|webp|heic|heif|avif|svg)$/i.test(name)) return "imagen";
	if (/\.(docx?|txt|pptx?)$/i.test(name)) return "documento";
	if (/\.(xlsx?|csv)$/i.test(name)) return "planilla";
	return "otro";
}

/** Vista previa como en el original: imagen, PDF u Office Online. */
export function previewDe(name: string): "image" | "pdf" | "office" | null {
	if (/\.(jpe?g|png|gif|webp|heic|heif|avif|svg)$/i.test(name)) return "image";
	if (/\.pdf$/i.test(name)) return "pdf";
	if (/\.(docx?|xlsx?|pptx?)$/i.test(name)) return "office";
	return null;
}

export function formatBytes(bytes: number): string {
	if (bytes === 0) return "0 B";
	const units = ["B", "KB", "MB", "GB", "TB"];
	const i = Math.floor(Math.log(bytes) / Math.log(1024));
	return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export const fechaHora = (iso: string | null) =>
	iso ? new Date(iso).toLocaleString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";

// ── Metadatos de carpetas (mismo criterio que el original) ─────────

const TONO_ETAPA: Record<string, Tone> = {
	[SECTION_CRM]: "violet",
	[SECTION_CASES]: "emerald",
	representantes: "teal",
	"nueva-consulta": "blue",
	"reunion-a-concretar": "amber",
	"reunion-coordinada": "amber",
	"en-tratamiento": "blue",
	telegramas: "rose",
	"pendiente-de-confirmacion": "violet",
	"coordinador-reunion-poder": "violet",
	"pendiente-de-poder": "teal",
	ganados: "emerald",
	perdidos: "rose",
	archivados: "slate",
	documentacion: "blue",
	administrativo: "amber",
	judicial: "violet",
	incapacidad: "violet",
	cierre: "teal",
	experiencia: "emerald",
	archivado: "slate",
};

export function metaCarpeta(key: string, name: string): { label: string; description: string | null; tone: Tone } {
	const parts = key.replace(/\/$/, "").split("/");
	if (parts.length === 1) {
		if (parts[0] === SECTION_CRM) return { label: "CRM", description: "Leads activos organizados por etapa", tone: "violet" };
		if (parts[0] === SECTION_CASES) return { label: "Casos", description: "Expedientes judiciales por etapa", tone: "emerald" };
		if (parts[0] === "representantes") return { label: "Representantes", description: "Una carpeta por abogado representante", tone: "teal" };
	}
	if (parts.length === 2) {
		const [sec, slug] = parts;
		const lista = sec === SECTION_CRM ? STAGES_CRM : sec === SECTION_CASES ? STAGES_CASES : [];
		const st = lista.find((s) => s.slug === slug);
		if (st) return { label: st.label, description: st.description, tone: TONO_ETAPA[slug] ?? "teal" };
	}
	return { label: name, description: null, tone: "teal" };
}

// ── Árbol de ejemplo ───────────────────────────────────────────────

const PERSONAS = ["Candela Ruiz", "Martina Gómez", "Jonatan Vilella", "Lucía Ferrero", "Dr. Pablo Andereggen"];
const REPRESENTANTES = ["Dra. Sofía Bertolino", "Dr. Ignacio Peralta", "Dra. Valeria Costa"];
const ARBOL_REP = ["00_NUEVO_CASO", "01_CRM", "02_ADMINISTRATIVO", "02_ADMINISTRATIVO/ART", "03_JUDICIAL", "03_JUDICIAL/TRANSITO", "04_CIERRE", "05_ARCHIVADOS"];
const CLIENTES = ["perez-juan-1042", "gomez-ana-1043", "sosa-marcos-1051", "rios-carla-1060", "acosta-luis-1077", "benitez-rocio-1081", "molina-diego-1090", "vera-julieta-1102"];
const ARCHIVOS = [
	["DNI frente.jpg", 1_820_000],
	["DNI dorso.jpg", 1_640_000],
	["Denuncia policial.pdf", 420_000],
	["Certificado médico.pdf", 310_000],
	["Poder especial firmado.pdf", 890_000],
	["Fotos del choque.zip", 18_400_000],
	["Recibo de sueldo octubre.pdf", 140_000],
	["Historia clínica.pdf", 6_200_000],
	["Presupuesto taller.xlsx", 64_000],
	["Telegrama laboral.docx", 38_000],
	["Pericia médica.pdf", 2_300_000],
	["Radiografía rodilla.png", 3_900_000],
	["Escrito de demanda.docx", 112_000],
	["Liquidación de daños.xlsx", 88_000],
	["Audio del cliente.ogg", 960_000],
] as const;

function fecha(diasAtras: number, hora: number) {
	const d = new Date("2026-12-09T12:00:00-03:00");
	d.setDate(d.getDate() - diasAtras);
	d.setHours(hora, (diasAtras * 17) % 60);
	return d.toISOString();
}

function slugRep(n: string) {
	return n.replace(/^(Dr|Dra)\.\s*/, "").toLowerCase().replace(/\s+/g, "-").normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function armar(): Nodo[] {
	const nodos: Nodo[] = [];
	const carpeta = (key: string) => {
		if (!nodos.some((n) => n.key === key)) nodos.push({ key, name: key.replace(/\/$/, "").split("/").pop() ?? key, carpeta: true, size: 0, modificado: null });
	};
	let seed = 7;
	const rnd = () => {
		seed = (seed * 9301 + 49297) % 233280;
		return seed / 233280;
	};
	const archivos = (prefix: string, cantidad: number) => {
		for (let i = 0; i < cantidad; i++) {
			const [name, size] = ARCHIVOS[Math.floor(rnd() * ARCHIVOS.length)];
			const key = `${prefix}${name}`;
			if (nodos.some((n) => n.key === key)) continue;
			nodos.push({ key, name, carpeta: false, size: Math.round(size * (0.6 + rnd() * 0.8)), modificado: fecha(Math.floor(rnd() * 40), 8 + Math.floor(rnd() * 10)), subidoPor: PERSONAS[Math.floor(rnd() * PERSONAS.length)] });
		}
	};

	carpeta(`${SECTION_CRM}/`);
	carpeta(`${SECTION_CASES}/`);
	carpeta("representantes/");
	STAGES_CRM.forEach((s) => carpeta(`${SECTION_CRM}/${s.slug}/`));
	STAGES_CASES.forEach((s) => carpeta(`${SECTION_CASES}/${s.slug}/`));

	CLIENTES.forEach((c, i) => {
		const crm = STAGES_CRM[i % 6].slug;
		const caso = STAGES_CASES[i % 5].slug;
		carpeta(`${SECTION_CRM}/${crm}/${c}/`);
		archivos(`${SECTION_CRM}/${crm}/${c}/`, 3 + (i % 3));
		if (i % 2 === 0) {
			carpeta(`${SECTION_CASES}/${caso}/${c}/`);
			archivos(`${SECTION_CASES}/${caso}/${c}/`, 4 + (i % 4));
		}
	});

	REPRESENTANTES.forEach((r, i) => {
		const base = `representantes/${slugRep(r)}/`;
		carpeta(base);
		ARBOL_REP.forEach((a) => carpeta(`${base}${a}/`));
		const c1 = CLIENTES[i * 2];
		const c2 = CLIENTES[i * 2 + 1];
		carpeta(`${base}02_ADMINISTRATIVO/ART/${c1}/`);
		archivos(`${base}02_ADMINISTRATIVO/ART/${c1}/`, 5);
		carpeta(`${base}03_JUDICIAL/TRANSITO/${c2}/`);
		archivos(`${base}03_JUDICIAL/TRANSITO/${c2}/`, 6);
		archivos(`${base}00_NUEVO_CASO/`, 2);
	});

	nodos.push({ key: "Modelo de poder especial.docx", name: "Modelo de poder especial.docx", carpeta: false, size: 54_000, modificado: fecha(12, 10), subidoPor: "Dr. Pablo Andereggen" });
	nodos.push({ key: "Logo Legalistas.png", name: "Logo Legalistas.png", carpeta: false, size: 220_000, modificado: fecha(60, 9), subidoPor: "Jonatan Vilella" });
	return nodos;
}

export const NODOS_INICIALES: Nodo[] = armar();

/** Hijos directos de una carpeta. */
export function hijos(nodos: Nodo[], prefix: string): Nodo[] {
	return nodos.filter((n) => {
		if (!n.key.startsWith(prefix) || n.key === prefix) return false;
		const resto = n.key.slice(prefix.length).replace(/\/$/, "");
		return !resto.includes("/");
	});
}

/** Tamaño total y cantidad de archivos bajo una carpeta. */
export function resumen(nodos: Nodo[], prefix: string) {
	let size = 0;
	let archivos = 0;
	let ultimo: string | null = null;
	for (const n of nodos) {
		if (n.carpeta || !n.key.startsWith(prefix)) continue;
		size += n.size;
		archivos++;
		if (n.modificado && (!ultimo || n.modificado > ultimo)) ultimo = n.modificado;
	}
	return { size, archivos, ultimo };
}

export function migas(prefix: string) {
	const parts = prefix.replace(/\/$/, "").split("/").filter(Boolean);
	return parts.map((label, i) => ({ label, prefix: `${parts.slice(0, i + 1).join("/")}/` }));
}
