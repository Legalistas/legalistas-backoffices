"use client";

import { type Editor, useEditorState } from "@tiptap/react";
import {
	AlignCenter,
	AlignJustify,
	AlignLeft,
	AlignRight,
	Bold,
	Braces,
	IndentIncrease,
	Italic,
	List,
	ListOrdered,
	Redo2,
	RemoveFormatting,
	SeparatorHorizontal,
	Strikethrough,
	Underline,
	Undo2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import type { VariableEscrito } from "@/types/escritos-editor";

function Boton({
	onClick,
	activo,
	disabled,
	titulo,
	children,
}: {
	onClick: () => void;
	activo?: boolean;
	disabled?: boolean;
	titulo: string;
	children: React.ReactNode;
}) {
	return (
		<Button
			type="button"
			variant="ghost"
			size="icon"
			title={titulo}
			aria-label={titulo}
			aria-pressed={activo}
			disabled={disabled}
			onMouseDown={(e) => e.preventDefault()}
			onClick={onClick}
			className={cn("h-8 w-8", activo && "bg-primary/10 text-primary")}
		>
			{children}
		</Button>
	);
}

const ESTILOS = [
	{ value: "p", label: "Párrafo" },
	{ value: "h1", label: "Título 1" },
	{ value: "h2", label: "Título 2" },
	{ value: "h3", label: "Título 3" },
] as const;

interface BarraHerramientasProps {
	editor: Editor | null;
	variables: VariableEscrito[];
	/** Valores de la causa; si hay valor se inserta el dato, si no {{CLAVE}}. */
	valores?: Record<string, string | null>;
}

/** Barra estilo Word del editor de escritos. */
export default function BarraHerramientas({ editor, variables, valores }: BarraHerramientasProps) {
	const estado = useEditorState({
		editor,
		selector: ({ editor: e }) =>
			e
				? {
						estilo: e.isActive("heading", { level: 1 })
							? "h1"
							: e.isActive("heading", { level: 2 })
								? "h2"
								: e.isActive("heading", { level: 3 })
									? "h3"
									: "p",
						bold: e.isActive("bold"),
						italic: e.isActive("italic"),
						underline: e.isActive("underline"),
						strike: e.isActive("strike"),
						izq: e.isActive({ textAlign: "left" }),
						centro: e.isActive({ textAlign: "center" }),
						der: e.isActive({ textAlign: "right" }),
						justif: e.isActive({ textAlign: "justify" }),
						sangria: Boolean(e.getAttributes("paragraph").sangria),
						vinetas: e.isActive("bulletList"),
						numerada: e.isActive("orderedList"),
						puedeDeshacer: e.can().undo(),
						puedeRehacer: e.can().redo(),
					}
				: null,
	});

	if (!editor || !estado) return <div className="h-10" />;
	const c = () => editor.chain().focus();

	const cambiarEstilo = (v: string) => {
		if (v === "p") c().setParagraph().run();
		else c().setHeading({ level: Number(v.slice(1)) as 1 | 2 | 3 }).run();
	};

	const grupos = [...new Set(variables.map((v) => v.grupo))];
	const insertarVariable = (clave: string) => {
		const valor = valores?.[clave];
		c().insertContent(valor ? valor : `{{${clave}}}`).run();
	};

	return (
		<div className="flex flex-wrap items-center gap-0.5 rounded-lg border bg-background px-2 py-1 shadow-sm">
			<Boton titulo="Deshacer (Ctrl+Z)" onClick={() => c().undo().run()} disabled={!estado.puedeDeshacer}>
				<Undo2 className="h-4 w-4" />
			</Boton>
			<Boton titulo="Rehacer (Ctrl+Y)" onClick={() => c().redo().run()} disabled={!estado.puedeRehacer}>
				<Redo2 className="h-4 w-4" />
			</Boton>
			<Separator orientation="vertical" className="mx-1 h-6" />

			<Select value={estado.estilo} onValueChange={cambiarEstilo}>
				<SelectTrigger className="h-8 w-32 text-xs">
					<SelectValue />
				</SelectTrigger>
				<SelectContent>
					{ESTILOS.map((e) => (
						<SelectItem key={e.value} value={e.value}>
							{e.label}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
			<Separator orientation="vertical" className="mx-1 h-6" />

			<Boton titulo="Negrita (Ctrl+B)" activo={estado.bold} onClick={() => c().toggleBold().run()}>
				<Bold className="h-4 w-4" />
			</Boton>
			<Boton titulo="Cursiva (Ctrl+I)" activo={estado.italic} onClick={() => c().toggleItalic().run()}>
				<Italic className="h-4 w-4" />
			</Boton>
			<Boton
				titulo="Subrayado (Ctrl+U)"
				activo={estado.underline}
				onClick={() => c().toggleUnderline().run()}
			>
				<Underline className="h-4 w-4" />
			</Boton>
			<Boton titulo="Tachado" activo={estado.strike} onClick={() => c().toggleStrike().run()}>
				<Strikethrough className="h-4 w-4" />
			</Boton>
			<Separator orientation="vertical" className="mx-1 h-6" />

			<Boton titulo="Alinear a la izquierda" activo={estado.izq} onClick={() => c().setTextAlign("left").run()}>
				<AlignLeft className="h-4 w-4" />
			</Boton>
			<Boton titulo="Centrar" activo={estado.centro} onClick={() => c().setTextAlign("center").run()}>
				<AlignCenter className="h-4 w-4" />
			</Boton>
			<Boton titulo="Alinear a la derecha" activo={estado.der} onClick={() => c().setTextAlign("right").run()}>
				<AlignRight className="h-4 w-4" />
			</Boton>
			<Boton titulo="Justificar" activo={estado.justif} onClick={() => c().setTextAlign("justify").run()}>
				<AlignJustify className="h-4 w-4" />
			</Boton>
			<Boton
				titulo="Sangría de primera línea (Ctrl+])"
				activo={estado.sangria}
				onClick={() => c().alternarSangria().run()}
			>
				<IndentIncrease className="h-4 w-4" />
			</Boton>
			<Separator orientation="vertical" className="mx-1 h-6" />

			<Boton titulo="Lista con viñetas" activo={estado.vinetas} onClick={() => c().toggleBulletList().run()}>
				<List className="h-4 w-4" />
			</Boton>
			<Boton titulo="Lista numerada" activo={estado.numerada} onClick={() => c().toggleOrderedList().run()}>
				<ListOrdered className="h-4 w-4" />
			</Boton>
			<Separator orientation="vertical" className="mx-1 h-6" />

			<Boton titulo="Salto de página (Ctrl+Enter)" onClick={() => c().insertarSaltoDePagina().run()}>
				<SeparatorHorizontal className="h-4 w-4" />
			</Boton>

			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						className="h-8 gap-1.5 text-xs"
						onMouseDown={(e) => e.preventDefault()}
					>
						<Braces className="h-4 w-4" />
						Variable
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="start" className="max-h-96 w-72 overflow-y-auto">
					{grupos.map((g, i) => (
						<DropdownMenuGroup key={g}>
							{i > 0 && <DropdownMenuSeparator />}
							<DropdownMenuLabel className="text-xs text-muted-foreground">{g}</DropdownMenuLabel>
							{variables
								.filter((v) => v.grupo === g)
								.map((v) => (
									<DropdownMenuItem
										key={v.clave}
										onSelect={() => insertarVariable(v.clave)}
										className="flex flex-col items-start gap-0"
									>
										<span className="text-sm">{v.etiqueta}</span>
										<span className="max-w-full truncate text-[11px] text-muted-foreground">
											{valores?.[v.clave] ?? `{{${v.clave}}}`}
										</span>
									</DropdownMenuItem>
								))}
						</DropdownMenuGroup>
					))}
				</DropdownMenuContent>
			</DropdownMenu>

			<Boton titulo="Limpiar formato" onClick={() => c().unsetAllMarks().clearNodes().run()}>
				<RemoveFormatting className="h-4 w-4" />
			</Boton>
		</div>
	);
}
