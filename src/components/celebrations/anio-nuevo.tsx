"use client";

import { useSession } from "next-auth/react";
import { type CSSProperties, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { evento } from "./navidad";

// New Year (11/12/2026): a fireworks show with a "¡Feliz 2027!" sign, shortly
// after entering and then every 4 minutes, from Dec 31 to Jan 13 (`automatico`).
// It also plays on demand: "Ver ahora" in Configuración → Apariencia (only this
// screen) or Jonatan's "Fuegos artificiales para todos" (socket event "fuegos").
// Each person can turn it off in Apariencia; Agustín never sees it.

const PRIMERA_MS = 30_000;
const CADA_MS = 4 * 60_000;
const SHOW_MS = 8_500;
const COHETES = 10;
const CHISPAS = 18;
const PALETAS = [
	["#facc15", "#fde68a"],
	["#f43f5e", "#fda4af"],
	["#38bdf8", "#bae6fd"],
	["#a855f7", "#e9d5ff"],
	["#22c55e", "#bbf7d0"],
	["#fb923c", "#fed7aa"],
];

type Cohete = { id: number; x: number; alto: number; demora: number; radio: number; paleta: number };
let idCohete = 0;

/** The year being celebrated: in December, the next one. */
const anioQueEmpieza = (d = new Date()) => (d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear());

const nuevoShow = (): Cohete[] =>
	Array.from({ length: COHETES }, (_, i) => ({
		id: ++idCohete,
		x: 8 + Math.random() * 84,
		// Height of the burst, from the top of the screen.
		alto: 14 + Math.random() * 30,
		demora: i * 0.65 + Math.random() * 0.3,
		radio: 80 + Math.random() * 60,
		paleta: (idCohete + i) % PALETAS.length,
	}));

export function AnioNuevo({ automatico }: { automatico: boolean }) {
	const { data: session } = useSession();
	const token = session?.user?.accessToken;
	const [show, setShow] = useState<{ n: number; cohetes: Cohete[] } | null>(null);
	const lanzar = () => setShow((s) => ({ n: (s?.n ?? 0) + 1, cohetes: nuevoShow() }));

	// Jonatan sends it to everyone (Configuración → Apariencia).
	useEffect(() => {
		if (!token) return;
		const socket = io(`${process.env.NEXT_PUBLIC_BACKEND_URL}/celebraciones`, {
			auth: { token },
			path: "/socket.io",
			transports: ["websocket", "polling"],
		});
		socket.on("fuegos", lanzar);
		return () => {
			socket.disconnect();
		};
	}, [token]);
	// "Ver ahora" in Apariencia.
	useEffect(() => {
		window.addEventListener(evento("fuegos"), lanzar);
		return () => window.removeEventListener(evento("fuegos"), lanzar);
	}, []);
	// On its own only in season.
	useEffect(() => {
		if (!automatico) return;
		let intervalo: ReturnType<typeof setInterval> | undefined;
		const primera = setTimeout(() => {
			lanzar();
			intervalo = setInterval(lanzar, CADA_MS);
		}, PRIMERA_MS);
		return () => {
			clearTimeout(primera);
			clearInterval(intervalo);
		};
	}, [automatico]);
	// Each show ends by itself.
	useEffect(() => {
		if (!show) return;
		const fin = setTimeout(() => setShow(null), SHOW_MS);
		return () => clearTimeout(fin);
	}, [show]);

	if (!show) return null;
	return (
		<div key={show.n} aria-hidden className="anio-nuevo pointer-events-none fixed inset-0 z-[58] overflow-hidden">
			<div className="anio-nuevo-cartel absolute inset-x-0 top-[30vh] text-center">
				<span className="bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 bg-clip-text text-5xl font-black tracking-tight text-transparent drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)] sm:text-7xl">
					¡Feliz {anioQueEmpieza()}! 🥂
				</span>
			</div>
			{show.cohetes.map((c) => {
				const [color, claro] = PALETAS[c.paleta];
				return (
					<div key={c.id}>
						{/* The rocket going up from the bottom. */}
						<span
							className="anio-cohete absolute bottom-0 h-10 w-[3px] rounded-full"
							style={
								{
									left: `${c.x}%`,
									background: `linear-gradient(to top, transparent, ${claro})`,
									"--subida": `calc(-100vh + ${c.alto}vh)`,
									animationDelay: `${c.demora}s`,
								} as CSSProperties
							}
						/>
						{/* The burst where it got to. */}
						<span
							className="anio-destello absolute size-16 rounded-full"
							style={
								{
									left: `${c.x}%`,
									top: `${c.alto}vh`,
									background: `radial-gradient(circle, ${claro}cc, transparent 70%)`,
									animationDelay: `${c.demora + 0.9}s`,
								} as CSSProperties
							}
						/>
						{Array.from({ length: CHISPAS }, (_, i) => {
							const angulo = (i / CHISPAS) * Math.PI * 2;
							return (
								<span
									// biome-ignore lint/suspicious/noArrayIndexKey: fixed burst
									key={i}
									className="anio-chispa absolute size-[5px] rounded-full"
									style={
										{
											left: `${c.x}%`,
											top: `${c.alto}vh`,
											background: i % 3 === 0 ? claro : color,
											boxShadow: `0 0 6px ${color}`,
											"--dx": `${Math.cos(angulo) * c.radio}px`,
											"--dy": `${Math.sin(angulo) * c.radio}px`,
											animationDelay: `${c.demora + 0.9}s`,
										} as CSSProperties
									}
								/>
							);
						})}
					</div>
				);
			})}
		</div>
	);
}

const BRILLOS = [
	["17px", "-6px", "#facc15"],
	["8px", "-17px", "#f43f5e"],
	["-9px", "-17px", "#38bdf8"],
	["-17px", "-4px", "#a855f7"],
	["-11px", "12px", "#facc15"],
	["11px", "12px", "#22c55e"],
] as const;

/** Success toast icon in the New Year: two glasses toasting and sparkles. */
export function ExitoAnioNuevo() {
	return (
		<span className="navidad-exito relative -mx-[3px] inline-flex size-[22px]">
			<svg viewBox="0 0 20 20" className="ml-0! size-[22px] overflow-visible" aria-hidden>
				<g transform="rotate(-14 7 10)">
					<path d="M4 2.5 H9.5 L9 8 Q8.6 10 6.75 10 Q4.9 10 4.5 8 Z" fill="#fde68a" stroke="#ca8a04" strokeWidth=".7" />
					<path d="M4.4 5.5 H9.1 L9 8 Q8.6 10 6.75 10 Q4.9 10 4.5 8 Z" fill="#facc15" />
					<path d="M6.75 10 V15.5 M4.6 16 H8.9" stroke="#ca8a04" strokeWidth="1" strokeLinecap="round" />
				</g>
				<g transform="rotate(14 13 10)">
					<path d="M10.5 2.5 H16 L15.5 8 Q15.1 10 13.25 10 Q11.4 10 11 8 Z" fill="#fde68a" stroke="#ca8a04" strokeWidth=".7" />
					<path d="M10.9 5.5 H15.6 L15.5 8 Q15.1 10 13.25 10 Q11.4 10 11 8 Z" fill="#facc15" />
					<path d="M13.25 10 V15.5 M11.1 16 H15.4" stroke="#ca8a04" strokeWidth="1" strokeLinecap="round" />
				</g>
			</svg>
			{BRILLOS.map(([dx, dy, color]) => (
				<span
					key={`${dx}${dy}`}
					aria-hidden
					className="navidad-chispa text-[10px] leading-none"
					style={{ "--dx": dx, "--dy": dy, color } as CSSProperties}
				>
					✦
				</span>
			))}
		</span>
	);
}
