"use client";

import { type Editor, EditorContent } from "@tiptap/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { STACK_FUENTES } from "@/constant/escritos";
import type { FormatoHoja } from "@/types/escritos-editor";
import "./escrito-hoja.css";

const PX_POR_MM = 96 / 25.4;
const ALTO_A4_MM = 297;

interface Corte {
	/** Posición (px) desde el inicio del contenido. */
	y: number;
	manual: boolean;
}

/**
 * Calcula dónde corta cada página: recorre los bloques del documento y
 * cuando uno pasa el alto útil de la hoja (297 mm − márgenes) marca un corte.
 * Los saltos de página manuales cortan en el lugar. Es una estimación del
 * PDF (que corta por líneas); con la misma fuente e interlineado coincide.
 */
function calcularCortes(dom: HTMLElement, altoUtil: number): Corte[] {
	const cortes: Corte[] = [];
	let inicioPagina = 0;
	for (const el of Array.from(dom.children) as HTMLElement[]) {
		const top = el.offsetTop;
		const bottom = top + el.offsetHeight;
		if (el.dataset.pageBreak === "true") {
			cortes.push({ y: top, manual: true });
			inicioPagina = top;
			continue;
		}
		while (bottom - inicioPagina > altoUtil) {
			inicioPagina += altoUtil;
			cortes.push({ y: inicioPagina, manual: false });
		}
	}
	return cortes;
}

/** Hoja A4 con márgenes reales donde se escribe; marca los cortes de página. */
export default function HojasA4({ editor, formato }: { editor: Editor | null; formato: FormatoHoja }) {
	const contenidoRef = useRef<HTMLDivElement>(null);
	const [cortes, setCortes] = useState<Corte[]>([]);

	const altoUtilMm = ALTO_A4_MM - formato.margenSuperior - formato.margenInferior;

	const medir = useCallback(() => {
		const dom = editor?.view.dom as HTMLElement | undefined;
		if (!dom) return;
		setCortes(calcularCortes(dom, altoUtilMm * PX_POR_MM));
	}, [editor, altoUtilMm]);

	useEffect(() => {
		if (!editor) return;
		medir();
		editor.on("update", medir);
		const ro = new ResizeObserver(medir);
		ro.observe(editor.view.dom);
		// Las fuentes pueden cargar después y cambiar el alto de las líneas.
		document.fonts?.ready.then(medir);
		return () => {
			editor.off("update", medir);
			ro.disconnect();
		};
	}, [editor, medir]);

	// Re-medir cuando cambia el formato (fuente, tamaño, márgenes…).
	useEffect(() => {
		const id = requestAnimationFrame(medir);
		return () => cancelAnimationFrame(id);
	}, [formato, medir]);

	const paginas = cortes.length + 1;

	return (
		<div className="flex flex-col items-center">
			<div
				className="escrito-hoja relative bg-white shadow-md ring-1 ring-black/5"
				style={
					{
						width: "210mm",
						padding: `${formato.margenSuperior}mm ${formato.margenDerecho}mm ${formato.margenInferior}mm ${formato.margenIzquierdo}mm`,
						"--eh-fuente": STACK_FUENTES[formato.fuente] ?? STACK_FUENTES["Times New Roman"],
						"--eh-tamano": `${formato.tamanoFuente}pt`,
						"--eh-interlineado": formato.interlineado,
					} as React.CSSProperties
				}
			>
				<div
					ref={contenidoRef}
					className="relative"
					style={{ minHeight: `${altoUtilMm * paginas}mm` }}
				>
					<EditorContent editor={editor} />

					{/* Cortes de página */}
					{cortes.map((c, i) => (
						<div
							key={`${i}-${c.y}`}
							className="pointer-events-none absolute"
							style={{
								top: c.y,
								left: `-${formato.margenIzquierdo}mm`,
								right: `-${formato.margenDerecho}mm`,
							}}
						>
							{!c.manual && <div className="border-t border-dashed border-sky-300" />}
							<span className="absolute -top-2.5 right-2 rounded bg-sky-50 px-1.5 text-[10px] font-medium text-sky-700 ring-1 ring-sky-200">
								Página {i + 2}
							</span>
						</div>
					))}
				</div>

				{formato.numerarPaginas && (
					<p className="pointer-events-none absolute bottom-3 left-0 right-0 text-center text-[9px] text-slate-400">
						Las páginas se numeran en el PDF y en Word
					</p>
				)}
			</div>
			<p className="mt-2 text-xs text-muted-foreground tabular-nums">
				{paginas} {paginas === 1 ? "página" : "páginas"} · A4
			</p>
		</div>
	);
}
