"use client";

import { Loader2, Send, StickyNote, Trash2 } from "lucide-react";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { WHATSAPP_ENDPOINT } from "@/constant/api-endpoints";

// Notas internas de una conversación (se abren tocando el nombre del cliente).
// Se guardan en el contacto y, si el número es lead, se trasladan al CRM.

interface Nota {
	id: number;
	note: string;
	createdAt: string;
	autor: string | null;
}

const fechaHora = (d: string) =>
	new Date(d).toLocaleString("es-AR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });

export default function NotasPanel({
	contactId,
	nombre,
	open,
	onOpenChange,
}: {
	contactId: number | null;
	nombre: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { data: session } = useSession();
	const token = session?.user?.accessToken;
	const [notas, setNotas] = useState<Nota[] | null>(null);
	const [texto, setTexto] = useState("");
	const [guardando, setGuardando] = useState(false);
	const [borrando, setBorrando] = useState<number | null>(null);

	const api = useCallback(
		async <T,>(path: string, init?: RequestInit): Promise<T> => {
			const res = await fetch(`${WHATSAPP_ENDPOINT}${path}`, {
				...init,
				headers: {
					Authorization: `Bearer ${token}`,
					...(init?.body ? { "Content-Type": "application/json" } : {}),
				},
			});
			const body = await res.json().catch(() => ({}));
			if (!res.ok) throw new Error(body.error || body.message || `Error ${res.status}`);
			return body as T;
		},
		[token],
	);

	useEffect(() => {
		if (!open || !contactId || !token) return;
		let vigente = true;
		setNotas(null);
		api<{ data: Nota[] }>(`/conversations/${contactId}/notas`)
			.then((r) => vigente && setNotas(r.data))
			.catch((e: Error) => vigente && toast.error(e.message));
		return () => {
			vigente = false;
		};
	}, [open, contactId, token, api]);

	const agregar = async () => {
		const note = texto.trim();
		if (!note || !contactId || guardando) return;
		setGuardando(true);
		try {
			const r = await api<{ data: Nota }>(`/conversations/${contactId}/notas`, {
				method: "POST",
				body: JSON.stringify({ note }),
			});
			setNotas((ns) => [r.data, ...(ns ?? [])]);
			setTexto("");
		} catch (err) {
			toast.error((err as Error).message);
		} finally {
			setGuardando(false);
		}
	};

	const borrar = async (id: number) => {
		if (!contactId || !window.confirm("¿Borrar esta nota?")) return;
		setBorrando(id);
		try {
			await api(`/conversations/${contactId}/notas/${id}`, { method: "DELETE" });
			setNotas((ns) => ns?.filter((n) => n.id !== id) ?? ns);
		} catch (err) {
			toast.error((err as Error).message);
		} finally {
			setBorrando(null);
		}
	};

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent className="flex w-full flex-col overflow-hidden sm:max-w-md">
				<SheetHeader>
					<SheetTitle className="flex items-center gap-1.5">
						<StickyNote className="h-4 w-4" />
						Notas de {nombre}
					</SheetTitle>
					<SheetDescription>
						Notas internas de esta conversación. Si el número es un lead, quedan también en su ficha del CRM.
					</SheetDescription>
				</SheetHeader>

				<div className="flex items-end gap-2 px-4">
					<Textarea
						value={texto}
						onChange={(e) => setTexto(e.target.value)}
						onKeyDown={(e) => {
							if (e.key === "Enter" && !e.shiftKey) {
								e.preventDefault();
								agregar();
							}
						}}
						placeholder="Escribí una nota"
						aria-label="Nueva nota"
						rows={2}
						maxLength={5000}
						className="min-h-0 resize-none"
					/>
					<Button onClick={agregar} disabled={guardando || !texto.trim()} className="gap-1.5">
						{guardando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
						Guardar
					</Button>
				</div>

				<div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 pb-6 pt-3">
					{notas === null ? (
						<div className="flex justify-center py-12">
							<Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
						</div>
					) : notas.length === 0 ? (
						<p className="py-8 text-center text-sm text-muted-foreground">Todavía no hay notas.</p>
					) : (
						notas.map((n) => (
							<div key={n.id} className="group rounded-lg bg-muted/50 p-2.5 text-sm">
								<div className="flex items-start justify-between gap-2">
									<p className="whitespace-pre-wrap wrap-break-word">{n.note}</p>
									<button
										type="button"
										aria-label="Borrar nota"
										title="Borrar nota"
										onClick={() => borrar(n.id)}
										disabled={borrando === n.id}
										className="shrink-0 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
									>
										{borrando === n.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
									</button>
								</div>
								<p className="mt-1 text-[11px] text-muted-foreground">
									{n.autor ? `${n.autor} · ` : ""}
									{fechaHora(n.createdAt)}
								</p>
							</div>
						))
					)}
				</div>
			</SheetContent>
		</Sheet>
	);
}
