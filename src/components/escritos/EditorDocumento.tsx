"use client";

import TextAlign from "@tiptap/extension-text-align";
import { useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
	ArrowLeft,
	Check,
	CloudOff,
	FileDown,
	FileText,
	Loader2,
	Settings2,
	Wand2,
} from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import type {
	CausaResumen,
	Escrito,
	EscritoPlantilla,
	FormatoHoja,
	VariablesResponse,
} from "@/types/escritos-editor";
import { aplicarVariables, descargarEscrito, escritosFetch } from "./api";
import BarraHerramientas from "./BarraHerramientas";
import CausaSelector from "./CausaSelector";
import { ResaltarVariables, SaltoDePagina, Sangria } from "./extensiones";
import FormatoDialog from "./FormatoDialog";
import HojasA4 from "./HojasA4";

type Tipo = "escrito" | "plantilla";
type EstadoGuardado = "guardado" | "pendiente" | "guardando" | "error";

const CAMPOS_FORMATO: (keyof FormatoHoja)[] = [
	"fuente",
	"tamanoFuente",
	"interlineado",
	"margenSuperior",
	"margenInferior",
	"margenIzquierdo",
	"margenDerecho",
	"numerarPaginas",
];

const formatoDe = (d: FormatoHoja): FormatoHoja =>
	Object.fromEntries(CAMPOS_FORMATO.map((k) => [k, d[k]])) as unknown as FormatoHoja;

function IndicadorGuardado({ estado, hora }: { estado: EstadoGuardado; hora: string | null }) {
	if (estado === "guardando" || estado === "pendiente")
		return (
			<span className="flex items-center gap-1 text-xs text-muted-foreground">
				<Loader2 className="h-3.5 w-3.5 animate-spin" /> Guardando…
			</span>
		);
	if (estado === "error")
		return (
			<span className="flex items-center gap-1 text-xs text-red-600">
				<CloudOff className="h-3.5 w-3.5" /> No se pudo guardar
			</span>
		);
	return (
		<span className="flex items-center gap-1 text-xs text-muted-foreground">
			<Check className="h-3.5 w-3.5 text-emerald-600" /> Guardado{hora ? ` ${hora}` : ""}
		</span>
	);
}

/**
 * Editor de escritos y plantillas sobre hojas A4. Autoguarda el contenido
 * (1,2 s después de dejar de escribir) y el resto de los cambios al momento.
 */
export default function EditorDocumento({ tipo, id }: { tipo: Tipo; id: number }) {
	const { data: session } = useSession();
	const token = session?.user?.accessToken;
	const base = tipo === "escrito" ? `/${id}` : `/plantillas/${id}`;

	const [cargando, setCargando] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [titulo, setTitulo] = useState("");
	const [causa, setCausa] = useState<CausaResumen | null>(null);
	const [categoria, setCategoria] = useState("");
	const [activa, setActiva] = useState(true);
	const [formato, setFormato] = useState<FormatoHoja | null>(null);
	const [contenidoInicial, setContenidoInicial] = useState<string | null>(null);
	const [vars, setVars] = useState<VariablesResponse | null>(null);
	const [formatoOpen, setFormatoOpen] = useState(false);
	const [exportando, setExportando] = useState<"pdf" | "docx" | null>(null);
	const [estado, setEstado] = useState<EstadoGuardado>("guardado");
	const [hora, setHora] = useState<string | null>(null);

	// ── Guardado ──
	const pendiente = useRef<Record<string, unknown>>({});
	const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const guardando = useRef<Promise<void> | null>(null);

	const flush = useCallback(async () => {
		if (timer.current) clearTimeout(timer.current);
		timer.current = null;
		await guardando.current;
		const cambios = pendiente.current;
		if (Object.keys(cambios).length === 0) return;
		pendiente.current = {};
		setEstado("guardando");
		guardando.current = (async () => {
			try {
				await escritosFetch(base, token, { method: "PUT", json: cambios });
				setHora(new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" }));
				setEstado(Object.keys(pendiente.current).length ? "pendiente" : "guardado");
			} catch (e) {
				pendiente.current = { ...cambios, ...pendiente.current };
				setEstado("error");
				toast.error((e as Error).message);
			}
		})();
		await guardando.current;
	}, [base, token]);

	const programar = useCallback(
		(cambios: Record<string, unknown>, inmediato = false) => {
			Object.assign(pendiente.current, cambios);
			setEstado("pendiente");
			if (timer.current) clearTimeout(timer.current);
			timer.current = setTimeout(flush, inmediato ? 0 : 1200);
		},
		[flush],
	);

	// Avisar si se cierra la pestaña con cambios sin guardar.
	useEffect(() => {
		const aviso = (e: BeforeUnloadEvent) => {
			if (Object.keys(pendiente.current).length) e.preventDefault();
		};
		window.addEventListener("beforeunload", aviso);
		return () => window.removeEventListener("beforeunload", aviso);
	}, []);

	// ── Carga ──
	useEffect(() => {
		if (!token) return;
		(async () => {
			try {
				if (tipo === "escrito") {
					const { data } = await escritosFetch<{ data: Escrito }>(base, token);
					setTitulo(data.titulo);
					setCausa(data.case);
					setFormato(formatoDe(data));
					setContenidoInicial(data.contenidoHtml);
				} else {
					const { data } = await escritosFetch<{ data: EscritoPlantilla }>(base, token);
					setTitulo(data.nombre);
					setCategoria(data.categoria ?? "");
					setActiva(data.activa);
					setFormato(formatoDe(data));
					setContenidoInicial(data.contenidoHtml);
				}
			} catch (e) {
				setError((e as Error).message);
			} finally {
				setCargando(false);
			}
		})();
	}, [tipo, base, token]);

	// Variables: en plantillas solo la lista (se insertan como {{CLAVE}}).
	const causaId = causa?.id ?? null;
	useEffect(() => {
		if (!token) return;
		const q = tipo === "escrito" && causaId ? `?caseId=${causaId}` : "";
		escritosFetch<{ data: VariablesResponse }>(`/variables${q}`, token)
			.then((r) => setVars(r.data))
			.catch(() => {});
	}, [token, tipo, causaId]);

	const editor = useEditor(
		{
			immediatelyRender: false,
			extensions: [
				StarterKit.configure({
					heading: { levels: [1, 2, 3] },
					code: false,
					codeBlock: false,
					horizontalRule: false,
					link: { openOnClick: false },
				}),
				TextAlign.configure({
					types: ["heading", "paragraph"],
					alignments: ["left", "center", "right", "justify"],
				}),
				Sangria,
				SaltoDePagina,
				ResaltarVariables,
			],
			content: contenidoInicial ?? "",
			onUpdate: ({ editor: e }) => programar({ contenidoHtml: e.getHTML() }),
		},
		[contenidoInicial !== null],
	);

	// ── Acciones ──
	const cambiarTitulo = (v: string) => {
		setTitulo(v);
		if (v.trim()) programar(tipo === "escrito" ? { titulo: v } : { nombre: v });
	};

	const cambiarFormato = (cambios: Partial<FormatoHoja>) => {
		setFormato((f) => (f ? { ...f, ...cambios } : f));
		programar(cambios, true);
	};

	const cambiarCausa = (c: CausaResumen | null) => {
		setCausa(c);
		programar({ caseId: c?.id ?? null }, true);
		if (c) toast.info('Causa vinculada. Tocá "Completar variables" para rellenar sus datos.');
	};

	const completarVariables = () => {
		if (!editor || !vars) return;
		const antes = editor.getHTML();
		const despues = aplicarVariables(antes, vars.valores);
		if (antes === despues) {
			toast.info(
				causaId
					? "No hay variables para completar con los datos de esta causa."
					: "Vinculá una causa para completar sus datos.",
			);
			return;
		}
		editor.commands.setContent(despues);
		programar({ contenidoHtml: editor.getHTML() }, true);
		const faltan = editor.getHTML().match(/\{\{\s*[A-Z_]+\s*\}\}/g)?.length ?? 0;
		toast.success(
			faltan
				? `Variables completadas. Quedan ${faltan} sin dato (resaltadas en amarillo).`
				: "Variables completadas.",
		);
	};

	const exportar = async (t: "pdf" | "docx") => {
		setExportando(t);
		try {
			await flush();
			await descargarEscrito(id, t, token);
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			setExportando(null);
		}
	};

	if (cargando || !formato) {
		return error ? (
			<div className="mx-auto mt-16 max-w-md text-center">
				<p className="font-medium">No se pudo abrir {tipo === "escrito" ? "el escrito" : "la plantilla"}</p>
				<p className="mt-1 text-sm text-muted-foreground">{error}</p>
				<Button asChild variant="outline" className="mt-4">
					<Link href="/admin/escritos">Volver a Escritos</Link>
				</Button>
			</div>
		) : (
			<div className="space-y-4">
				<Skeleton className="h-10 w-full" />
				<Skeleton className="mx-auto h-[70vh] w-full max-w-[210mm]" />
			</div>
		);
	}

	return (
		<div className="flex min-h-[calc(100vh-7rem)] flex-col rounded-xl border bg-muted/40">
			{/* Encabezado */}
			<div className="sticky top-0 z-20 space-y-2 rounded-t-xl border-b bg-background/95 px-4 py-3 backdrop-blur">
				<div className="flex flex-wrap items-center gap-2">
					<Button asChild variant="ghost" size="icon" title="Volver a Escritos">
						<Link href={tipo === "escrito" ? "/admin/escritos" : "/admin/escritos?tab=plantillas"}>
							<ArrowLeft className="h-4 w-4" />
						</Link>
					</Button>
					<FileText className="h-5 w-5 text-primary" />
					<Input
						value={titulo}
						onChange={(e) => cambiarTitulo(e.target.value)}
						placeholder={tipo === "escrito" ? "Título del escrito" : "Nombre de la plantilla"}
						className="h-9 max-w-md border-transparent px-2 text-base font-semibold shadow-none hover:border-input focus-visible:border-input"
					/>
					<IndicadorGuardado estado={estado} hora={hora} />

					<div className="ml-auto flex flex-wrap items-center gap-2">
						{tipo === "escrito" ? (
							<>
								<CausaSelector
									value={causa}
									onChange={cambiarCausa}
									token={token}
									className="w-72 max-w-full"
								/>
								<Button variant="outline" size="sm" onClick={completarVariables}>
									<Wand2 className="mr-1.5 h-4 w-4" />
									Completar variables
								</Button>
							</>
						) : (
							<>
								<Input
									value={categoria}
									onChange={(e) => {
										setCategoria(e.target.value);
										programar({ categoria: e.target.value });
									}}
									placeholder="Categoría (ej. Audiencias)"
									className="h-9 w-52"
								/>
								<label className="flex items-center gap-2 text-sm">
									<Switch
										checked={activa}
										onCheckedChange={(v) => {
											setActiva(v);
											programar({ activa: v }, true);
										}}
									/>
									Activa
								</label>
							</>
						)}
						<Button variant="outline" size="sm" onClick={() => setFormatoOpen(true)}>
							<Settings2 className="mr-1.5 h-4 w-4" />
							Formato
						</Button>
						{tipo === "escrito" && (
							<>
								<Button size="sm" onClick={() => exportar("pdf")} disabled={exportando !== null}>
									{exportando === "pdf" ? (
										<Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
									) : (
										<FileDown className="mr-1.5 h-4 w-4" />
									)}
									PDF
								</Button>
								<Button
									size="sm"
									variant="secondary"
									onClick={() => exportar("docx")}
									disabled={exportando !== null}
								>
									{exportando === "docx" ? (
										<Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
									) : (
										<FileDown className="mr-1.5 h-4 w-4" />
									)}
									Word
								</Button>
							</>
						)}
					</div>
				</div>
				<BarraHerramientas
					editor={editor}
					variables={vars?.variables ?? []}
					valores={tipo === "escrito" ? vars?.valores : undefined}
				/>
			</div>

			{/* Hojas */}
			<div className="flex-1 overflow-auto px-4 py-8">
				<HojasA4 editor={editor} formato={formato} />
				{tipo === "plantilla" && (
					<p className="mx-auto mt-4 max-w-[210mm] text-center text-xs text-muted-foreground">
						Las variables ({"{{CARATULA}}"}, {"{{CUIJ}}"}…) se completan solas al crear un escrito
						desde esta plantilla con una causa vinculada.
					</p>
				)}
			</div>

			<FormatoDialog
				open={formatoOpen}
				onOpenChange={setFormatoOpen}
				formato={formato}
				onChange={cambiarFormato}
			/>
		</div>
	);
}
