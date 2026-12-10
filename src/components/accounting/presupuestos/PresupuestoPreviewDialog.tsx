"use client";

import { Download, Loader2 } from "lucide-react";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PRESUPUESTO_PDF_ENDPOINT, PRESUPUESTO_PREVIEW_ENDPOINT } from "@/constant/api-endpoints";
import { apiErrorMessage } from "@/lib/api-error";

// Vista previa del presupuesto: el mismo HTML con el que el backend arma el
// PDF (templates/presupuesto.ts, el diseño del recibo de sueldo), en una hoja
// A4 que se achica para entrar en la pantalla.

const ANCHO_A4 = 794;
const ALTO_A4 = 1123;

interface Props {
	/** Presupuesto a mostrar; null = cerrado. */
	presupuestoId: number | null;
	titulo?: string;
	onClose: () => void;
}

export async function descargarPresupuestoPdf(id: number, token: string, fileName?: string) {
	const res = await fetch(PRESUPUESTO_PDF_ENDPOINT(id), { headers: { Authorization: `Bearer ${token}` } });
	if (!res.ok) throw new Error(await apiErrorMessage(res, "No se pudo generar el PDF"));
	const nombre =
		fileName ?? res.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1] ?? `Presupuesto_${id}.pdf`;
	const url = URL.createObjectURL(await res.blob());
	const a = document.createElement("a");
	a.href = url;
	a.download = nombre;
	a.click();
	URL.revokeObjectURL(url);
}

export default function PresupuestoPreviewDialog({ presupuestoId, titulo, onClose }: Props) {
	const { data: session } = useSession();
	const token = session?.user?.accessToken;
	const [html, setHtml] = useState<string | null>(null);
	const [fileName, setFileName] = useState("presupuesto.pdf");
	const [error, setError] = useState<string | null>(null);
	const [descargando, setDescargando] = useState(false);
	const [alto, setAlto] = useState(ALTO_A4);
	const [escala, setEscala] = useState(1);
	const iframeRef = useRef<HTMLIFrameElement>(null);

	useEffect(() => {
		if (!presupuestoId || !token) return;
		const ctrl = new AbortController();
		setHtml(null);
		setError(null);
		setAlto(ALTO_A4);
		(async () => {
			try {
				const res = await fetch(PRESUPUESTO_PREVIEW_ENDPOINT(presupuestoId), {
					headers: { Authorization: `Bearer ${token}` },
					signal: ctrl.signal,
				});
				if (!res.ok) throw new Error(await apiErrorMessage(res, "No se pudo armar el presupuesto"));
				const data: { html: string; fileName: string } = await res.json();
				setHtml(data.html);
				setFileName(data.fileName);
			} catch (e) {
				if ((e as Error).name !== "AbortError") {
					setError(e instanceof Error ? e.message : "No se pudo armar el presupuesto");
				}
			}
		})();
		return () => ctrl.abort();
	}, [presupuestoId, token]);

	const observador = useRef<ResizeObserver | null>(null);
	const medirContenedor = useCallback((nodo: HTMLDivElement | null) => {
		observador.current?.disconnect();
		if (!nodo) return;
		observador.current = new ResizeObserver(([entrada]) => {
			setEscala(Math.min(1, entrada.contentRect.width / ANCHO_A4));
		});
		observador.current.observe(nodo);
	}, []);

	// Con muchos ítems ocupa más de una hoja: se ve entero.
	const medirHoja = () => {
		const doc = iframeRef.current?.contentDocument;
		if (doc) setAlto(Math.max(doc.documentElement.scrollHeight, ALTO_A4));
	};

	const descargar = async () => {
		if (!presupuestoId || !token) return;
		setDescargando(true);
		try {
			await descargarPresupuestoPdf(presupuestoId, token, fileName);
		} catch (e) {
			toast.error(e instanceof Error ? e.message : "No se pudo generar el PDF");
		} finally {
			setDescargando(false);
		}
	};

	return (
		<Dialog open={presupuestoId !== null} onOpenChange={(abierto) => !abierto && onClose()}>
			<DialogContent className="flex max-h-[94vh] max-w-[min(900px,96vw)] flex-col gap-3 sm:max-w-[min(900px,96vw)]">
				<DialogHeader>
					<div className="flex flex-wrap items-center justify-between gap-3 pr-8">
						<div className="min-w-0 text-left">
							<DialogTitle>Presupuesto{titulo ? ` — ${titulo}` : ""}</DialogTitle>
							<DialogDescription>Vista previa: así sale el PDF.</DialogDescription>
						</div>
						<Button size="sm" onClick={descargar} disabled={!html || descargando}>
							{descargando ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Download className="mr-1.5 h-4 w-4" />}
							Descargar PDF
						</Button>
					</div>
				</DialogHeader>

				<div className="min-h-0 flex-1 overflow-y-auto rounded-lg bg-muted/60 p-3 sm:p-5">
					{error ? (
						<p className="py-16 text-center text-sm text-red-600">{error}</p>
					) : !html ? (
						<div className="flex items-center justify-center py-24">
							<Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
						</div>
					) : (
						<div ref={medirContenedor}>
							<div className="mx-auto" style={{ width: ANCHO_A4 * escala, height: alto * escala }}>
								<iframe
									ref={iframeRef}
									title="Vista previa del presupuesto"
									srcDoc={html}
									onLoad={medirHoja}
									sandbox="allow-same-origin"
									className="block origin-top-left border-0 bg-white shadow-md"
									style={{ width: ANCHO_A4, height: alto, transform: `scale(${escala})` }}
								/>
							</div>
						</div>
					)}
				</div>
			</DialogContent>
		</Dialog>
	);
}
