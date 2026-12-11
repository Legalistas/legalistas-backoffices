"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useRolePermissions } from "@/hooks/useRolePermissions";
import { useConfigCelebraciones } from "./global";

// Holiday greeting (11/12/2026): a modal for everyone (team and representatives,
// Agustín too), from Dec 1 to Jan 13. It shows once per person per season,
// shortly after entering; closing it is remembered in this browser. "Ver saludo"
// in Apariencia opens it again. Jonatan can turn it off for everyone.

const EVENTO_VER = "celebracion:saludo";
const DEMORA_MS = 2500;

export const verSaludo = () => window.dispatchEvent(new Event(EVENTO_VER));

/** Dec 1 to Jan 13. */
const enFiestas = (d = new Date()) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 13);
/** The season is named after its December: Jan 2027 still belongs to 2026. */
const temporada = (d = new Date()) => (d.getMonth() === 11 ? d.getFullYear() : d.getFullYear() - 1);

const TEXTO = {
	equipo: {
		saludo: "Querido equipo:",
		parrafos: [
			"Llegamos al final de un año intenso, lleno de desafíos, aprendizajes y logros que construimos entre todos. Detrás de cada causa, de cada cliente acompañado y de cada problema resuelto está el compromiso de ustedes.",
			"Gracias por la dedicación, por el buen humor y por las ganas de todos los días. Les deseamos una Navidad llena de paz junto a quienes más quieren, y un {anio} con salud, alegrías y muchos proyectos para seguir creciendo juntos.",
		],
	},
	representantes: {
		saludo: "Queridos representantes:",
		parrafos: [
			"Cerramos un año de mucho trabajo compartido y queremos agradecerles por la confianza, el compromiso y la dedicación que ponen en cada causa que llevamos adelante juntos.",
			"Les deseamos unas fiestas llenas de paz, en familia y con sus seres queridos, y un {anio} con salud, alegrías y muchos logros para seguir creciendo a la par.",
		],
	},
};

export function SaludoFiestas() {
	const { data: session } = useSession();
	const { isLawyer: esRepresentante } = useRolePermissions();
	const global = useConfigCelebraciones();
	const [abierto, setAbierto] = useState(false);
	const clave = `saludo-fiestas-${temporada()}:${session?.user?.id ?? ""}`;

	// Once per season, shortly after entering.
	useEffect(() => {
		if (!session?.user?.id || !global.saludo || !enFiestas()) return;
		if (localStorage.getItem(clave) === "visto") return;
		const t = setTimeout(() => setAbierto(true), DEMORA_MS);
		return () => clearTimeout(t);
	}, [clave, session?.user?.id, global.saludo]);

	// "Ver saludo" in Apariencia.
	useEffect(() => {
		const ver = () => setAbierto(true);
		window.addEventListener(EVENTO_VER, ver);
		return () => window.removeEventListener(EVENTO_VER, ver);
	}, []);

	const cerrar = (valor: boolean) => {
		setAbierto(valor);
		if (!valor) localStorage.setItem(clave, "visto");
	};

	const anio = String(temporada() + 1);
	const texto = esRepresentante ? TEXTO.representantes : TEXTO.equipo;

	return (
		<Dialog open={abierto} onOpenChange={cerrar}>
			<DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-lg">
				{/* Header: red to green, hanging ornaments, stars and snow. */}
				<div className="relative h-44 overflow-hidden bg-gradient-to-br from-red-700 via-red-600 to-emerald-700 text-white">
					<svg aria-hidden viewBox="0 0 400 176" preserveAspectRatio="xMidYMin slice" className="absolute inset-0 h-full w-full">
						{[
							[40, 46, "#facc15"],
							[95, 26, "#f8fafc"],
							[300, 34, "#facc15"],
							[355, 56, "#f8fafc"],
						].map(([x, largo, color]) => (
							<g key={`${x}`} className="saludo-adorno" style={{ transformOrigin: `${x}px 0px` }}>
								<line x1={x} y1="0" x2={x} y2={largo} stroke="#ffffff99" strokeWidth="1" />
								<rect x={Number(x) - 3} y={Number(largo) - 2} width="6" height="4" rx="1" fill="#e5e7eb" />
								<circle cx={x} cy={Number(largo) + 11} r="10" fill={String(color)} opacity=".95" />
								<path
									d={`M${Number(x) - 6} ${Number(largo) + 8} q6 -4 12 0`}
									stroke="#ffffffaa"
									strokeWidth="1.4"
									fill="none"
								/>
							</g>
						))}
						{[
							[150, 30],
							[250, 22],
							[200, 150],
							[60, 140],
							[345, 128],
							[130, 110],
							[280, 98],
						].map(([x, y], i) => (
							<text
								key={`${x}-${y}`}
								x={x}
								y={y}
								fontSize={i % 2 ? 12 : 16}
								fill="#ffffff"
								opacity=".55"
								className="saludo-brillo"
								style={{ animationDelay: `${i * 0.4}s` }}
							>
								{i % 3 === 0 ? "✦" : "❄"}
							</text>
						))}
					</svg>
					<div className="relative flex h-full flex-col items-center justify-center px-6 pt-6 text-center">
						<DialogTitle className="font-serif text-4xl font-bold tracking-tight drop-shadow-sm">
							¡Felices fiestas!
						</DialogTitle>
						<p className="mt-1 text-sm font-medium text-white/90">y un muy feliz {anio} 🎄✨</p>
					</div>
				</div>

				<div className="space-y-3 px-6 pt-5 pb-2 text-sm leading-relaxed text-foreground">
					<DialogDescription className="font-semibold text-foreground">{texto.saludo}</DialogDescription>
					{texto.parrafos.map((p) => (
						<p key={p.slice(0, 20)} className="text-muted-foreground">
							{p.replace("{anio}", anio)}
						</p>
					))}
					<p className="pt-1 font-medium text-foreground">
						Con cariño,
						<br />
						<span className="text-emerald-700 dark:text-emerald-400">todo el equipo de Legalistas 💚</span>
					</p>
				</div>

				<div className="flex justify-end px-6 pt-3 pb-5">
					<Button
						onClick={() => cerrar(false)}
						className="bg-gradient-to-r from-red-600 to-emerald-600 text-white hover:from-red-700 hover:to-emerald-700"
					>
						¡Felices fiestas! 🎁
					</Button>
				</div>
			</DialogContent>
		</Dialog>
	);
}
