"use client";
import { Loader2 } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";

const NORMAL_MS = 60_000;
const CAIDO_MS = 10_000;
const CONFIRMAR_MS = 5_000;

/** Pantalla de mantenimiento: aparece sola si el backend no responde o el sitio está cerrado, y se va cuando vuelve. */
export default function Mantenimiento() {
	const [caido, setCaido] = useState(false);

	useEffect(() => {
		let timer: ReturnType<typeof setTimeout>;
		let terminado = false;
		let revisando = false;
		let fallas = 0;
		let huboConexion = false;

		const revisar = async () => {
			if (revisando) return;
			revisando = true;
			clearTimeout(timer);
			let ok: boolean | null = null;
			try {
				const res = await fetch("/api/estado", { cache: "no-store" });
				if (res.ok) ok = (await res.json()).ok;
			} catch {
				// Sin internet: no se sabe nada del backend, queda como estaba.
			}
			revisando = false;
			if (terminado) return;

			if (ok === true) {
				// Si la página se abrió con el backend caído, quedó sin datos: se recarga.
				// Si ya estaba en uso, solo se saca el aviso y no se pierde lo escrito.
				if (fallas >= 2 && !huboConexion) return window.location.reload();
				huboConexion = true;
				fallas = 0;
				setCaido(false);
			} else if (ok === false) {
				// Dos fallas seguidas, para no taparle la pantalla a nadie por un parpadeo.
				fallas++;
				if (fallas >= 2) setCaido(true);
			}
			timer = setTimeout(
				revisar,
				fallas === 0 ? NORMAL_MS : fallas === 1 ? CONFIRMAR_MS : CAIDO_MS,
			);
		};

		const alVolver = () => {
			if (document.visibilityState === "visible") revisar();
		};
		revisar();
		document.addEventListener("visibilitychange", alVolver);
		return () => {
			terminado = true;
			clearTimeout(timer);
			document.removeEventListener("visibilitychange", alVolver);
		};
	}, []);

	return caido ? <PantallaMantenimiento /> : null;
}

export function PantallaMantenimiento() {
	return (
		<div
			role="alertdialog"
			aria-modal="true"
			aria-labelledby="mantenimiento-titulo"
			aria-describedby="mantenimiento-texto"
			tabIndex={-1}
			ref={(el) => el?.focus()}
			className="fixed inset-0 z-[2147483647] flex flex-col items-center justify-center overflow-y-auto bg-[#060d18] bg-[radial-gradient(ellipse_at_top,rgba(9,164,181,0.28),transparent_60%)] px-6 py-12 text-center text-white outline-none"
		>
			<Image
				width={168}
				height={38}
				src="/images/logo/logo-dark.svg"
				alt="Legalistas"
				className="mb-12 h-9 w-auto"
			/>
			<h1
				id="mantenimiento-titulo"
				className="max-w-xl text-balance text-4xl font-bold leading-tight tracking-tight sm:text-5xl"
			>
				Estamos en mantenimiento
			</h1>
			<p
				id="mantenimiento-texto"
				className="mt-5 max-w-md text-pretty leading-relaxed text-slate-300"
			>
				El sistema no está disponible por un rato. No cierres esta pestaña: cuando
				vuelva, seguís desde acá.
			</p>
			<p className="mt-10 inline-flex items-center gap-2 text-sm text-slate-400">
				<Loader2 className="h-4 w-4 animate-spin text-[#0BB8CB] motion-reduce:animate-none" />
				Revisando si ya volvió
			</p>
		</div>
	);
}
