import { Extension, mergeAttributes, Node } from "@tiptap/react";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

declare module "@tiptap/core" {
	interface Commands<ReturnType> {
		saltoDePagina: {
			/** Inserta un salto de página (en el PDF y en Word el texto sigue en una hoja nueva). */
			insertarSaltoDePagina: () => ReturnType;
		};
		sangria: {
			/** Activa/desactiva la sangría de primera línea (1,25 cm) en los párrafos seleccionados. */
			alternarSangria: () => ReturnType;
		};
	}
}

/**
 * Salto de página. Se guarda como <div class="page-break">, que respetan el
 * PDF (break-after: page) y el export a Word.
 */
export const SaltoDePagina = Node.create({
	name: "saltoDePagina",
	group: "block",
	atom: true,
	selectable: true,

	parseHTML() {
		return [{ tag: "div.page-break" }, { tag: 'div[data-page-break="true"]' }];
	},

	renderHTML({ HTMLAttributes }) {
		return ["div", mergeAttributes(HTMLAttributes, { class: "page-break", "data-page-break": "true" })];
	},

	addCommands() {
		return {
			insertarSaltoDePagina:
				() =>
				({ chain }) =>
					chain().insertContent({ type: this.name }).createParagraphNear().run(),
		};
	},

	addKeyboardShortcuts() {
		return { "Mod-Enter": () => this.editor.commands.insertarSaltoDePagina() };
	},
});

/**
 * Sangría de primera línea en párrafos. Se guarda como
 * style="text-indent: 1.25cm" (el backend la pasa a sangría nativa en Word).
 */
export const Sangria = Extension.create({
	name: "sangria",

	addGlobalAttributes() {
		return [
			{
				types: ["paragraph"],
				attributes: {
					sangria: {
						default: false,
						parseHTML: (el) => Boolean(el.style.textIndent && el.style.textIndent !== "0px"),
						renderHTML: (attrs) => (attrs.sangria ? { style: "text-indent: 1.25cm" } : {}),
					},
				},
			},
		];
	},

	addCommands() {
		return {
			alternarSangria:
				() =>
				({ editor, commands }) =>
					commands.updateAttributes("paragraph", {
						sangria: !editor.getAttributes("paragraph").sangria,
					}),
		};
	},

	addKeyboardShortcuts() {
		return { "Mod-]": () => this.editor.commands.alternarSangria() };
	},
});

/**
 * Resalta las variables sin completar ({{CARATULA}}…) mientras se edita.
 * Es solo visual: no cambia el HTML guardado ni el PDF.
 */
export const ResaltarVariables = Extension.create({
	name: "resaltarVariables",

	addProseMirrorPlugins() {
		return [
			new Plugin({
				key: new PluginKey("resaltarVariables"),
				props: {
					decorations: (state) => {
						const decos: Decoration[] = [];
						state.doc.descendants((node, pos) => {
							if (!node.isText || !node.text) return;
							for (const m of node.text.matchAll(/\{\{\s*[A-Z_]+\s*\}\}/g)) {
								const from = pos + (m.index ?? 0);
								decos.push(
									Decoration.inline(from, from + m[0].length, { class: "escrito-variable" }),
								);
							}
						});
						return DecorationSet.create(state.doc, decos);
					},
				},
			}),
		];
	},
});
