"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import type React from "react";
import { useEffect, useState } from "react";

// Frases del panel izquierdo: cambian solas cada 6 segundos. Dos renglones como mucho.
const FRASES = [
	{
		titulo: "Del primer contacto a la sentencia.",
		bajada:
			"Consultas, expedientes, audiencias y clientes del estudio en un solo lugar.",
	},
	{
		titulo: "Cada plazo, bajo control.",
		bajada:
			"Vencimientos, audiencias y movimientos de cada expediente, sin que se escape nada.",
	},
	{
		titulo: "Del lado de quien se lastimó.",
		bajada:
			"Accidentes de trabajo, enfermedades profesionales y accidentes de tránsito.",
	},
	{
		titulo: "Ningún cliente sin respuesta.",
		bajada: "Las consultas, el WhatsApp y el seguimiento de cada caso, al día.",
	},
	{
		titulo: "Un solo equipo para cada caso.",
		bajada:
			"Ventas, Legales y Atención trabajan sobre la misma información.",
	},
];

// Login en dos columnas (como el panel de NextWeb) con los colores de Legalistas.
// Siempre oscuro: la clase `dark` hace que los formularios usen su versión oscura.
export default function AuthLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const { status } = useSession();
	const router = useRouter();
	const [frase, setFrase] = useState(0);

	useEffect(() => {
		const id = setInterval(
			() => setFrase((n) => (n + 1) % FRASES.length),
			6000,
		);
		return () => clearInterval(id);
	}, []);

	useEffect(() => {
		if (status === "authenticated") {
			router.push("/admin/dashboard");
		}
	}, [status, router]);

	return (
		<div className="dark grid min-h-dvh bg-[#060d18] text-white lg:grid-cols-2">
			<aside className="relative hidden flex-col justify-between overflow-hidden border-r border-white/10 bg-[#04090f] p-14 lg:flex">
				<div
					aria-hidden
					className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] [background-size:22px_22px]"
				/>
				<div
					aria-hidden
					className="absolute -top-48 left-1/4 h-[36rem] w-[36rem] rounded-full bg-[#09A4B5]/40 blur-[130px]"
				/>
				<div
					aria-hidden
					className="absolute -bottom-48 -left-40 h-[32rem] w-[32rem] rounded-full bg-[#1E5AA8]/55 blur-[130px]"
				/>

				<Link href="/" className="relative w-fit">
					<Image
						width={168}
						height={38}
						src="/images/logo/logo-dark.svg"
						alt="Legalistas"
						loading="eager"
						className="h-9 w-auto"
					/>
				</Link>

				<div className="relative max-w-md">
					<div className="mb-7 h-1 w-20 rounded-full bg-gradient-to-r from-[#5EE6F2] via-[#09A4B5] to-[#1E5AA8]" />
					{/* La key vuelve a montar el bloque: así corre el fundido. Alto fijo de dos renglones para que no salte. */}
					<div
						key={frase}
						className="animate-in fade-in duration-700 motion-reduce:animate-none"
					>
						<h2 className="min-h-[2.1em] text-5xl font-bold leading-[1.05] tracking-tight">
							{FRASES[frase].titulo}
						</h2>
						<p className="mt-4 min-h-[3.25em] leading-relaxed text-slate-400">
							{FRASES[frase].bajada}
						</p>
					</div>
					<p className="mt-8 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-sm font-medium">
						<span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_0_3px_rgba(52,211,153,0.25)]" />
						Acceso solo con usuario autorizado
					</p>
				</div>
			</aside>

			<main className="relative isolate flex items-center justify-center overflow-hidden px-6 py-16">
				<div
					aria-hidden
					className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgba(9,164,181,0.14),transparent_60%),radial-gradient(ellipse_at_bottom,rgba(30,90,168,0.12),transparent_55%)]"
				/>
				{children}
			</main>
		</div>
	);
}
