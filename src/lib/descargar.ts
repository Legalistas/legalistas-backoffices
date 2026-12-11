/**
 * Download buttons: save the file without opening a tab (11/12/2026).
 *
 * `descargarUrl` is for URLs that already force the download (MinIO URLs signed
 * with `?descargar=1`, which carry `Content-Disposition: attachment`): a click
 * on a link without `target` saves the file and the page stays where it is.
 *
 * `descargarBlob` is for everything else (old files on the server disk, PDFs
 * generated on the fly): it fetches the file and saves it from memory.
 */
export function descargarUrl(url: string, nombre?: string) {
	const a = document.createElement("a");
	a.href = url;
	if (nombre) a.download = nombre;
	a.rel = "noopener";
	a.style.display = "none";
	document.body.appendChild(a);
	a.click();
	a.remove();
}

export async function descargarBlob(url: string, nombre: string, init?: RequestInit) {
	const res = await fetch(url, init);
	if (!res.ok) throw new Error(`Error ${res.status} al descargar`);
	guardarBlob(await res.blob(), nombre);
}

export function guardarBlob(blob: Blob, nombre: string) {
	const href = URL.createObjectURL(blob);
	descargarUrl(href, nombre);
	setTimeout(() => URL.revokeObjectURL(href), 10_000);
}
