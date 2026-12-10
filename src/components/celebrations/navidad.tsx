"use client";

import { useSession } from "next-auth/react";
import { type CSSProperties, useEffect, useState, useSyncExternalStore } from "react";
import { io } from "socket.io-client";
import { useRolePermissions } from "@/hooks/useRolePermissions";
import { cn } from "@/lib/utils";

// Christmas decoration (04/12/2026): string of lights on top, light snow, a
// little tree on success toasts and Santa's sleigh crossing the screen every
// 5 minutes (09/12/2026). Shown from Dec 1 to Jan 6; each person can turn
// it off in Configuración > Apariencia. Saved in this browser, per user, so it
// needs no migration (another computer starts with it on).

const EVENTO = "adorno-navidad";

export const enTemporada = (d = new Date()) =>
	d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);

const suscribir = (cb: () => void) => {
	window.addEventListener("storage", cb);
	window.addEventListener(EVENTO, cb);
	return () => {
		window.removeEventListener("storage", cb);
		window.removeEventListener(EVENTO, cb);
	};
};

export function useNavidad() {
	const { data: session } = useSession();
	const clave = `adorno-navidad:${session?.user?.id ?? ""}`;
	const encendido = useSyncExternalStore(
		suscribir,
		() => localStorage.getItem(clave) !== "0",
		() => false,
	);
	const setEncendido = (valor: boolean) => {
		localStorage.setItem(clave, valor ? "1" : "0");
		window.dispatchEvent(new Event(EVENTO));
	};
	return { encendido, setEncendido, visible: encendido && enTemporada() };
}

const COLORES = ["#e11d48", "#f59e0b", "#16a34a", "#2563eb"];
// Fixed values (not random) so every render and every person sees the same snowfall.
const COPOS = Array.from({ length: 18 }, (_, i) => ({
	left: (i * 37 + 11) % 100,
	size: 10 + ((i * 5) % 9),
	duracion: 13 + ((i * 7) % 11),
	demora: -((i * 13) % 22),
	vaiven: ((i % 5) - 2) * 14,
}));

export function AdornoNavidad() {
	// Santa and the Grinch are for the internal team only; representatives (external
	// lawyers) just get the lights and the snow.
	const { isLawyer: esRepresentante } = useRolePermissions();
	return (
		<>
			<div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[55] flex h-[22px] overflow-hidden">
				{Array.from({ length: 72 }, (_, i) => (
					<svg
						// biome-ignore lint/suspicious/noArrayIndexKey: fixed decorative list
						key={i}
						viewBox="0 0 56 22"
						className="h-[22px] w-14 shrink-0 text-emerald-900/50 dark:text-emerald-200/40"
					>
						<path d="M0 1 Q28 12 56 1" fill="none" stroke="currentColor" strokeWidth="1" />
						<rect x="26.4" y="6" width="3.2" height="2.8" rx=".6" fill="#64748b" />
						<g className="navidad-foco" style={{ animationDelay: `${(i % 7) * -0.37}s` }}>
							<ellipse cx="28" cy="12.8" rx="6.5" ry="7.5" fill={COLORES[i % 4]} opacity=".22" />
							<ellipse cx="28" cy="12.8" rx="3.3" ry="4.6" fill={COLORES[i % 4]} />
						</g>
					</svg>
				))}
			</div>
			<div aria-hidden className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
				{COPOS.map((c, i) => (
					<span
						// biome-ignore lint/suspicious/noArrayIndexKey: fixed decorative list
						key={i}
						className="navidad-copo absolute top-0 text-sky-300/70 dark:text-white/50"
						style={
							{
								left: `${c.left}%`,
								fontSize: c.size,
								animationDuration: `${c.duracion}s`,
								animationDelay: `${c.demora}s`,
								"--vaiven": `${c.vaiven}px`,
							} as CSSProperties
						}
					>
						{"❄︎"}
					</span>
				))}
			</div>
			{!esRepresentante && (
				<>
					<PapaNoel />
					<Grinch />
				</>
			)}
		</>
	);
}

// The grumpy one: peeks up from the bottom of the screen with an evil grin, says
// something mean and hides again. Tapping him scares him away.
const GRINCH_PRIMERA_MS = 90_000;
const GRINCH_CADA_MS = 4 * 60_000;
const FRASES_GRINCH = [
	"¡Bah, Navidad!",
	"Me llevo todos los regalos 😈",
	"¿Trabajando? Ja, ja, ja…",
	"Odio los villancicos",
	"Ese arbolito se ve muy rompible…",
	"Nadie va a tener pan dulce este año",
];

let apariciones = 0;
const nuevaAparicion = () => ({
	n: ++apariciones,
	x: 8 + Math.random() * 72,
	frase: FRASES_GRINCH[Math.floor(Math.random() * FRASES_GRINCH.length)],
});

function Grinch() {
	const { data: session } = useSession();
	const token = session?.user?.accessToken;
	const [aparicion, setAparicion] = useState<{ n: number; x: number; frase: string } | null>(null);
	const [asustado, setAsustado] = useState(false);
	// Also when Jonatan sends him to everyone (Configuración → Apariencia).
	useEffect(() => {
		if (!token) return;
		const socket = io(`${process.env.NEXT_PUBLIC_BACKEND_URL}/celebraciones`, {
			auth: { token },
			path: "/socket.io",
			transports: ["websocket", "polling"],
		});
		socket.on("grinch", () => {
			setAsustado(false);
			setAparicion(nuevaAparicion());
		});
		return () => {
			socket.disconnect();
		};
	}, [token]);
	useEffect(() => {
		const salir = () => {
			setAsustado(false);
			setAparicion(nuevaAparicion());
		};
		let intervalo: ReturnType<typeof setInterval> | undefined;
		const primera = setTimeout(() => {
			salir();
			intervalo = setInterval(salir, GRINCH_CADA_MS);
		}, GRINCH_PRIMERA_MS);
		return () => {
			clearTimeout(primera);
			clearInterval(intervalo);
		};
	}, []);
	if (!aparicion) return null;
	return (
		<div
			key={aparicion.n}
			className={cn("navidad-grinch pointer-events-none fixed bottom-0 z-[56] w-[150px]", asustado && "navidad-grinch-huye")}
			style={{ left: `${aparicion.x}%` }}
			onAnimationEnd={() => setAparicion(null)}
		>
			<div className="navidad-grinch-globo absolute -top-12 left-1/2 w-max max-w-[220px] -translate-x-1/2 rounded-xl border border-emerald-800/30 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 shadow-md dark:bg-zinc-900 dark:text-emerald-200">
				{asustado ? "¡Ay! ¡Ya me voy!" : aparicion.frase}
			</div>
			<button
				type="button"
				aria-label="Grinch: tocalo para espantarlo"
				title="¡Espantalo!"
				onClick={() => setAsustado(true)}
				className="pointer-events-auto block w-full cursor-pointer border-0 bg-transparent p-0"
			>
				<GrinchSvg enojado={!asustado} />
			</button>
		</div>
	);
}

function GrinchSvg({ enojado }: { enojado: boolean }) {
	return (
		<svg viewBox="0 0 150 130" className="block w-full drop-shadow-lg">
			{/* tuft of hair */}
			<path d="M75 22c-4-10 2-18 10-20-3 6 0 10 4 12" fill="#4d7c0f" />
			{/* head */}
			<path
				d="M30 130c-6-30 -4-62 10-82 9-14 22-24 35-24s26 10 35 24c14 20 16 52 10 82z"
				fill="#65a30d"
				stroke="#3f6212"
				strokeWidth="2"
			/>
			{/* furry cheeks */}
			<path d="M32 78l-8 4 7 3-6 5 8 1" fill="none" stroke="#3f6212" strokeWidth="2" strokeLinecap="round" />
			<path d="M118 78l8 4-7 3 6 5-8 1" fill="none" stroke="#3f6212" strokeWidth="2" strokeLinecap="round" />
			{/* eyes */}
			<ellipse cx="57" cy="66" rx="11" ry="8" fill="#fde047" />
			<ellipse cx="93" cy="66" rx="11" ry="8" fill="#fde047" />
			<circle cx="60" cy="67" r="4" fill="#dc2626" />
			<circle cx="90" cy="67" r="4" fill="#dc2626" />
			<circle cx="60" cy="67" r="1.6" fill="#111" />
			<circle cx="90" cy="67" r="1.6" fill="#111" />
			{/* eyebrows: angry, or raised when scared */}
			{enojado ? (
				<>
					<path d="M42 52l26 10" stroke="#365314" strokeWidth="5" strokeLinecap="round" />
					<path d="M108 52l-26 10" stroke="#365314" strokeWidth="5" strokeLinecap="round" />
				</>
			) : (
				<>
					<path d="M44 50q12-8 24 0" fill="none" stroke="#365314" strokeWidth="5" strokeLinecap="round" />
					<path d="M82 50q12-8 24 0" fill="none" stroke="#365314" strokeWidth="5" strokeLinecap="round" />
				</>
			)}
			{/* nose */}
			<path d="M71 80q4 4 8 0" fill="none" stroke="#3f6212" strokeWidth="2" strokeLinecap="round" />
			{/* mouth: evil grin with teeth, or an "o" when scared */}
			{enojado ? (
				<>
					<path d="M38 88q37 34 74 0q-37 14 -74 0z" fill="#1a2e05" />
					<path d="M46 92l4 6 4-5 4 6 4-5 4 6 4-5 4 6 4-5 4 6 4-5 4 6 4-6" fill="#fef9c3" />
				</>
			) : (
				<ellipse cx="75" cy="98" rx="8" ry="10" fill="#1a2e05" />
			)}
			{/* hands gripping the bottom edge */}
			<path d="M6 130c2-12 10-18 20-16 6 1 8 8 6 16z" fill="#65a30d" stroke="#3f6212" strokeWidth="2" />
			<path d="M144 130c-2-12-10-18-20-16-6 1-8 8-6 16z" fill="#65a30d" stroke="#3f6212" strokeWidth="2" />
			<path d="M12 118l-3-6M20 115l-1-7M28 116l2-6" stroke="#3f6212" strokeWidth="2" strokeLinecap="round" />
			<path d="M138 118l3-6M130 115l1-7M122 116l-2-6" stroke="#3f6212" strokeWidth="2" strokeLinecap="round" />
		</svg>
	);
}

// Santa: first pass shortly after entering, then every 5 minutes (and on demand,
// when Jonatan sends it to everyone).
const PRIMERA_PASADA_MS = 20_000;
const CADA_MS = 5 * 60_000;

/** Santa's sleigh flying across the top of the screen from time to time. */
function PapaNoel() {
	const { data: session } = useSession();
	const token = session?.user?.accessToken;
	const [pasada, setPasada] = useState(0);
	// Also when someone sends it to everyone (Configuración → Apariencia).
	useEffect(() => {
		if (!token) return;
		const socket = io(`${process.env.NEXT_PUBLIC_BACKEND_URL}/celebraciones`, {
			auth: { token },
			path: "/socket.io",
			transports: ["websocket", "polling"],
		});
		socket.on("papa-noel", () => setPasada((n) => n + 1));
		return () => {
			socket.disconnect();
		};
	}, [token]);
	useEffect(() => {
		let intervalo: ReturnType<typeof setInterval> | undefined;
		const primera = setTimeout(() => {
			setPasada((n) => n + 1);
			intervalo = setInterval(() => setPasada((n) => n + 1), CADA_MS);
		}, PRIMERA_PASADA_MS);
		return () => {
			clearTimeout(primera);
			clearInterval(intervalo);
		};
	}, []);
	const [regalos, setRegalos] = useState<RegaloCayendo[]>([]);
	const tirarRegalos = (e: React.MouseEvent) => {
		const nuevos = Array.from({ length: 6 }, (_, i) => ({
			id: ++idRegalo,
			x: e.clientX + (Math.random() - 0.5) * 60,
			y: e.clientY,
			dx: (Math.random() - 0.5) * 220,
			giro: (Math.random() - 0.5) * 720,
			demora: i * 0.08,
			color: COLORES_REGALO[Math.floor(Math.random() * COLORES_REGALO.length)],
		}));
		setRegalos((r) => [...r, ...nuevos]);
	};
	const quitar = (id: number) => setRegalos((r) => r.filter((g) => g.id !== id));
	if (!pasada) return null;
	return (
		<>
			{/* The key restarts the animation on every pass; it ends off screen. */}
			<div key={pasada} className="navidad-trineo pointer-events-none fixed left-0 top-[12vh] z-[56] w-[280px]">
				<div className="navidad-trineo-globo absolute -top-9 right-6 w-max rounded-xl border border-red-800/30 bg-white px-3 py-1.5 text-xs font-bold text-red-700 shadow-md after:absolute after:-bottom-1.5 after:right-8 after:h-3 after:w-3 after:rotate-45 after:border-b after:border-r after:border-red-800/30 after:bg-white dark:bg-zinc-900 dark:text-red-300 dark:after:bg-zinc-900">
					¡Ho, ho, ho! ¡Feliz Navidad! 🎄
				</div>
				<button
					type="button"
					title="¡Jo jo jo! Tocá para recibir regalos"
					aria-label="Papá Noel: tocá para recibir regalos"
					onClick={tirarRegalos}
					className="navidad-trineo-vuelo pointer-events-auto block w-full cursor-pointer border-0 bg-transparent p-0"
				>
					<TrineoSvg />
				</button>
			</div>
			<div aria-hidden className="pointer-events-none fixed inset-0 z-[57] overflow-hidden">
				{regalos.map((g) => (
					<div
						key={g.id}
						className="navidad-regalo absolute"
						style={
							{
								left: g.x - 14,
								top: g.y - 14,
								"--dx": `${g.dx}px`,
								"--giro": `${g.giro}deg`,
								animationDelay: `${g.demora}s`,
							} as CSSProperties
						}
						onAnimationEnd={() => quitar(g.id)}
					>
						<Regalo color={g.color} />
					</div>
				))}
			</div>
		</>
	);
}

type RegaloCayendo = { id: number; x: number; y: number; dx: number; giro: number; demora: number; color: string };
let idRegalo = 0;
const COLORES_REGALO = ["#dc2626", "#16a34a", "#2563eb", "#9333ea", "#f59e0b"];

function Regalo({ color }: { color: string }) {
	return (
		<svg width="28" height="28" viewBox="0 0 28 28">
			<rect x="3" y="11" width="22" height="15" rx="2" fill={color} />
			<rect x="1" y="7" width="26" height="6" rx="1.5" fill={color} stroke="#00000022" />
			<rect x="12" y="7" width="4" height="19" fill="#fde047" />
			<path d="M14 7c-3-5-8-5-8-2s5 2 8 2zm0 0c3-5 8-5 8-2s-5 2-8 2z" fill="#fde047" stroke="#ca8a04" strokeWidth="0.8" />
		</svg>
	);
}

function Reno({ x, nariz }: { x: number; nariz?: boolean }) {
	return (
		<g transform={`translate(${x} 0)`}>
			{/* legs (galloping) */}
			<g className="navidad-patas-a" stroke="#6b3e1f" strokeWidth="2.4" strokeLinecap="round">
				<line x1="6" y1="52" x2="1" y2="63" />
				<line x1="25" y1="52" x2="31" y2="62" />
			</g>
			<g className="navidad-patas-b" stroke="#5a3218" strokeWidth="2.4" strokeLinecap="round">
				<line x1="9" y1="52" x2="13" y2="63" />
				<line x1="22" y1="52" x2="18" y2="63" />
			</g>
			{/* body, tail, neck and head */}
			<ellipse cx="16" cy="47" rx="15" ry="7.5" fill="#8b5a2b" />
			<ellipse cx="1.5" cy="44" rx="3" ry="2.2" fill="#f5f5f4" />
			<path d="M26 44 Q31 35 33 31 L38 33 Q34 40 31 47 Z" fill="#8b5a2b" />
			<ellipse cx="38" cy="30" rx="6.5" ry="4.6" fill="#8b5a2b" />
			<ellipse cx="42.5" cy="31.5" rx="3.2" ry="2.6" fill="#a0693a" />
			<circle cx="38.5" cy="28.4" r="1" fill="#1c1917" />
			<circle cx="45.5" cy="31.4" r={nariz ? 2.3 : 1.4} fill={nariz ? "#ef4444" : "#3f2a1a"} className={nariz ? "navidad-nariz" : undefined} />
			{/* antlers */}
			<g stroke="#a16207" strokeWidth="1.6" strokeLinecap="round" fill="none">
				<path d="M35 26 L31 17 M32.5 20 L28 18.5 M31.5 18.5 L32.5 14" />
				<path d="M38 25.5 L39 16 M38.6 19.5 L42.5 16.5 M39 17 L37 13.5" />
			</g>
			<path d="M33.5 25.5 L30 23 L34.5 23.5 Z" fill="#6b3e1f" />
			{/* collar with bell */}
			<path d="M28.5 39 Q31 42 34 39" stroke="#b91c1c" strokeWidth="2.2" fill="none" />
			<circle cx="31.3" cy="41.6" r="1.5" fill="#facc15" />
		</g>
	);
}

function TrineoSvg() {
	return (
		<svg viewBox="0 0 280 90" className="w-full overflow-visible drop-shadow-[0_3px_4px_rgba(0,0,0,0.25)]">
			{/* magic trail */}
			<g className="navidad-estela" fill="#fde047">
				<circle cx="-6" cy="70" r="2" />
				<circle cx="-20" cy="63" r="1.5" opacity=".8" />
				<circle cx="-34" cy="72" r="1.2" opacity=".6" />
				<circle cx="-48" cy="66" r="1" opacity=".4" />
				<path d="M-14 76 l1.2 2.6 2.6 1.2 -2.6 1.2 -1.2 2.6 -1.2 -2.6 -2.6 -1.2 2.6 -1.2z" />
				<path d="M-40 58 l.9 2 2 .9 -2 .9 -.9 2 -.9 -2 -2 -.9 2 -.9z" opacity=".7" />
			</g>
			{/* reins */}
			<path d="M84 56 Q130 46 150 50 Q175 44 198 49" stroke="#7c2d12" strokeWidth="1.3" fill="none" />
			<path d="M84 60 Q120 58 150 55" stroke="#7c2d12" strokeWidth="1.1" fill="none" />
			<Reno x={146} />
			<Reno x={196} nariz />
			{/* sack */}
			<path d="M8 52 Q4 30 20 26 Q30 22 36 32 Q40 44 34 54 Z" fill="#92400e" />
			<path d="M18 27 Q22 22 27 25" stroke="#78350f" strokeWidth="2" fill="none" />
			<rect x="23" y="20" width="9" height="9" rx="1.5" fill="#16a34a" transform="rotate(-12 27 24)" />
			<rect x="26.6" y="19.6" width="1.8" height="9" fill="#facc15" transform="rotate(-12 27 24)" />
			{/* Santa */}
			<path d="M40 52 Q40 32 52 30 Q66 30 68 50 Z" fill="#dc2626" />
			<rect x="40" y="44" width="28" height="4" fill="#1c1917" />
			<rect x="51.5" y="44" width="5" height="4" rx=".8" fill="#facc15" />
			<path d="M64 38 Q76 40 82 50" stroke="#dc2626" strokeWidth="6" strokeLinecap="round" fill="none" />
			<circle cx="83" cy="52" r="3.4" fill="#1c1917" />
			<circle cx="56" cy="22" r="8" fill="#fcd9b6" />
			<path d="M47.5 22 Q48 36 56 37 Q64 36 64.5 22 Q60 27 56 26.5 Q52 27 47.5 22 Z" fill="#fafaf9" />
			<path d="M51.5 25.5 Q56 23.5 60.5 25.5" stroke="#e7e5e4" strokeWidth="2.6" strokeLinecap="round" fill="none" />
			<circle cx="58.6" cy="20" r="1" fill="#1c1917" />
			<circle cx="61.5" cy="22.8" r="1.6" fill="#f9a8a8" />
			<path d="M47 17 Q52 3 66 8 Q62 11 61 15 Z" fill="#dc2626" />
			<rect x="46" y="14.5" width="19" height="4.4" rx="2.2" fill="#fafaf9" />
			<circle cx="67" cy="8.5" r="3" fill="#fafaf9" />
			{/* sleigh */}
			<path d="M2 50 H74 Q86 50 88 38 Q92 36 92 42 Q90 64 70 64 H16 Q2 64 2 50 Z" fill="#b91c1c" />
			<path d="M8 55 H72" stroke="#facc15" strokeWidth="1.6" strokeDasharray="3 3" />
			<path d="M10 64 L8 72 M66 64 L68 72" stroke="#a16207" strokeWidth="2.4" />
			<path d="M-2 72 H80 Q96 72 98 62" stroke="#ca8a04" strokeWidth="3" strokeLinecap="round" fill="none" />
		</svg>
	);
}

const CHISPAS = [
	["19px", "-3px", "#f59e0b"],
	["11px", "-17px", "#38bdf8"],
	["-11px", "-17px", "#e11d48"],
	["-19px", "-3px", "#38bdf8"],
	["-12px", "13px", "#f59e0b"],
	["12px", "13px", "#16a34a"],
] as const;

/** Success toast icon while the decoration is on: a tree pops in and throws sparkles. */
export function ExitoNavidad() {
	return (
		<span className="navidad-exito relative -mx-[3px] inline-flex size-[22px]">
			{/* ml-0!: sonner shifts toast icons 3px left; this one is centered by its own -mx. */}
			<svg viewBox="0 0 20 20" className="ml-0! size-[22px] overflow-visible" aria-hidden>
				<path d="M10 3.5 L14.5 9 H12.8 L16.5 14 H3.5 L7.2 9 H5.5 Z" fill="#16a34a" />
				<rect x="8.8" y="14" width="2.4" height="3" rx=".5" fill="#92400e" />
				<circle cx="8" cy="11.6" r="1" fill="#e11d48" />
				<circle cx="12.4" cy="12.2" r="1" fill="#facc15" />
				<circle cx="10.6" cy="7.9" r=".9" fill="#e11d48" />
				<path
					className="navidad-estrella"
					d="M10 .2 L10.59 1.79 L12.28 1.86 L10.95 2.91 L11.41 4.54 L10 3.6 L8.59 4.54 L9.05 2.91 L7.72 1.86 L9.41 1.79Z"
					fill="#facc15"
				/>
			</svg>
			{CHISPAS.map(([dx, dy, color]) => (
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
