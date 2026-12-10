import { ESCRITOS_ENDPOINT } from "@/constant/api-endpoints";

/** fetch JSON contra /escritos con el token de la sesión. Tira Error con el mensaje del backend. */
export async function escritosFetch<T>(
	path: string,
	token: string | undefined,
	init: { method?: string; json?: unknown } = {},
): Promise<T> {
	const res = await fetch(`${ESCRITOS_ENDPOINT}${path}`, {
		method: init.method ?? "GET",
		headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
		body: init.json !== undefined ? JSON.stringify(init.json) : undefined,
	});
	const body = await res.json().catch(() => ({}));
	if (!res.ok) throw new Error(body.error || body.message || `Error ${res.status}`);
	return body as T;
}

/** Descarga el PDF o Word de un escrito (usa lo último guardado). */
export async function descargarEscrito(
	id: number,
	tipo: "pdf" | "docx",
	token: string | undefined,
): Promise<void> {
	const res = await fetch(`${ESCRITOS_ENDPOINT}/${id}/${tipo}`, {
		headers: { Authorization: `Bearer ${token}` },
	});
	if (!res.ok) {
		const body = await res.json().catch(() => ({}));
		throw new Error(body.error || `Error ${res.status}`);
	}
	const disposition = res.headers.get("Content-Disposition") ?? "";
	const nombre = disposition.match(/filename="([^"]+)"/)?.[1] ?? `escrito.${tipo}`;
	const url = URL.createObjectURL(await res.blob());
	const a = document.createElement("a");
	a.href = url;
	a.download = nombre;
	a.click();
	URL.revokeObjectURL(url);
}

const escapar = (s: string) =>
	s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Igual que aplicarVariables del backend: las que no tienen dato quedan {{CLAVE}}. */
export function aplicarVariables(html: string, valores: Record<string, string | null>): string {
	return html.replace(/\{\{\s*([A-Z_]+)\s*\}\}/g, (match, clave: string) => {
		const valor = valores[clave];
		return valor ? escapar(valor) : match;
	});
}

export const formatearFechaHora = (iso: string) =>
	new Date(iso).toLocaleString("es-AR", {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
