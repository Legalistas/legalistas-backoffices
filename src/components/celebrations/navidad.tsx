"use client";

import { useSession } from "next-auth/react";
import { type CSSProperties, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRolePermissions } from "@/hooks/useRolePermissions";
import { cn } from "@/lib/utils";
import { useConfigCelebraciones, useEventoCelebraciones } from "./global";

// Christmas decoration (04/12/2026): string of lights on top, light snow, a
// little tree on success toasts and, every 5 minutes, Krampus and Santa meeting
// in the middle of the screen (09/12/2026; Krampus vs. Santa since 11/12/2026). Shown from Dec 1 to Jan 6; each person can turn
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

/** New Year: fireworks and the "¡Feliz 2027!" sign, Dec 31 to Jan 13. */
export const enAnioNuevo = (d = new Date()) =>
	(d.getMonth() === 11 && d.getDate() === 31) || (d.getMonth() === 0 && d.getDate() <= 13);

/** Agustín (2, production id): every celebration off, always, with no switch. */
export const SIN_CELEBRACIONES_USER_IDS: readonly number[] = [2];

/** The Grinch starts off for these ids; they can still turn him on in Apariencia. 3099 = Candela Ceja (14/12/2026). */
const GRINCH_APAGADO_DE_ENTRADA: readonly number[] = [3099];

/**
 * A celebration preference (on by default, off for `apagadoDeEntrada` until they
 * switch it), saved in this browser per user.
 * `bloqueado`: the user never sees celebrations (SIN_CELEBRACIONES_USER_IDS).
 */
function usePreferencia(nombre: string, apagadoDeEntrada: readonly number[] = []) {
	const { data: session } = useSession();
	const id = Number(session?.user?.id);
	const bloqueado = SIN_CELEBRACIONES_USER_IDS.includes(id);
	const clave = `${nombre}:${session?.user?.id ?? ""}`;
	const guardado = useSyncExternalStore(
		suscribir,
		() => {
			const valor = localStorage.getItem(clave);
			return valor === null ? !apagadoDeEntrada.includes(id) : valor !== "0";
		},
		() => false,
	);
	const setEncendido = (valor: boolean) => {
		localStorage.setItem(clave, valor ? "1" : "0");
		window.dispatchEvent(new Event(EVENTO));
	};
	return { encendido: guardado && !bloqueado, bloqueado, setEncendido };
}

// `apagadoParaTodos`: Jonatan turned it off for everyone (global switch, above
// each person's own). `activo`: on for this person and not off for everyone.

/** Lights, snow and the toast tree (Dec 1 to Jan 6). */
export function useNavidad() {
	const p = usePreferencia("adorno-navidad");
	const global = useConfigCelebraciones();
	const activo = p.encendido && global.navidad;
	return { ...p, apagadoParaTodos: !global.navidad, activo, visible: activo && enTemporada() };
}

/** Krampus vs. Papá Noel, on top of the Christmas decoration. */
export function useEncuentro() {
	const p = usePreferencia("adorno-encuentro");
	const global = useConfigCelebraciones();
	return { ...p, apagadoParaTodos: !global.encuentro, activo: p.encendido && global.encuentro };
}

/** The Grinch peeking up from the bottom, on top of the Christmas decoration. */
export function useGrinch() {
	const p = usePreferencia("adorno-grinch", GRINCH_APAGADO_DE_ENTRADA);
	const global = useConfigCelebraciones();
	return { ...p, apagadoParaTodos: !global.grinch, activo: p.encendido && global.grinch };
}

/** Fireworks for the New Year (Dec 31 to Jan 13). */
export function useAnioNuevo() {
	const p = usePreferencia("adorno-anio-nuevo");
	const global = useConfigCelebraciones();
	const activo = p.encendido && global.anioNuevo;
	return { ...p, apagadoParaTodos: !global.anioNuevo, activo, visible: activo && enAnioNuevo() };
}

/** "Ver ahora" in Apariencia: plays it only on this screen. */
export type Celebracion = "encuentro" | "fuegos";
export const evento = (que: Celebracion) => `celebracion:${que}`;
export const verAhora = (que: Celebracion) => window.dispatchEvent(new Event(evento(que)));

const COLORES = ["#e11d48", "#f59e0b", "#16a34a", "#2563eb"];
// Fixed values (not random) so every render and every person sees the same snowfall.
const COPOS = Array.from({ length: 18 }, (_, i) => ({
	left: (i * 37 + 11) % 100,
	size: 10 + ((i * 5) % 9),
	duracion: 13 + ((i * 7) % 11),
	demora: -((i * 13) % 22),
	vaiven: ((i % 5) - 2) * 14,
}));

export function AdornoNavidad({ encuentro, grinch }: { encuentro: boolean; grinch: boolean }) {
	// Krampus, Santa and the Grinch are for the internal team only; representatives (external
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
					{encuentro && <Encuentro />}
					{grinch && <Grinch />}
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
	const [aparicion, setAparicion] = useState<{ n: number; x: number; frase: string } | null>(null);
	const [asustado, setAsustado] = useState(false);
	// Also when Jonatan sends him to everyone (Configuración → Apariencia).
	useEventoCelebraciones("grinch", () => {
		setAsustado(false);
		setAparicion(nuevaAparicion());
	});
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

// Krampus vs. Papá Noel (11/12/2026): Krampus enters from the left and Santa
// from the right; they meet in the middle, stop, throw coal and presents at each
// other, and then both leave to the right (Santa turns around and Krampus chases
// him). First pass shortly after entering, then every 5 minutes (and on demand,
// when Jonatan sends it to everyone). The socket event and the endpoint keep the
// "papa-noel" name so the backend needs no change. Timeline: --encuentro-dur in
// globals.css (20 s); they are stopped between 30 % and 72 % of it.
const PRIMERA_PASADA_MS = 20_000;
const CADA_MS = 5 * 60_000;
const DURACION_MS = 20_000;
const FRENAN_MS = DURACION_MS * 0.3;
const ARRANCAN_MS = DURACION_MS * 0.72;
const TIRO_MS = 1100;

type Globos = { krampus: string; noel: string };
const GLOBOS_ENTRADA: Globos = {
	krampus: "¿Quién se portó mal este año? 😈",
	noel: "¡Jo, jo, jo! ¡Feliz Navidad! 🎅",
};
// What each one says while they are stopped, by time since the start (ms).
const GUION: [number, Partial<Globos>][] = [
	[FRENAN_MS, { krampus: "¡Vos otra vez! 😠", noel: "¡Jo, jo, jo! Tomá un regalo 🎁" }],
	[FRENAN_MS + 1800, { krampus: "¡Puaj, regalos! Tomá carbón 🪨", noel: "" }],
	[FRENAN_MS + 3800, { noel: "¡Ay! ¡Más regalos para vos!", krampus: "" }],
	[FRENAN_MS + 5800, { krampus: "¡Carbón para todos! 😈", noel: "¡Feliz Navidad igual! 🎄" }],
	[ARRANCAN_MS, { krampus: "¡Volvé acá! 😈", noel: "¡Jo, jo, jo! ¡Me voy!" }],
];
// Volleys while they are stopped: who throws and when (ms since the start).
const ANDANADAS: [number, "noel" | "krampus"][] = [
	[FRENAN_MS + 600, "noel"],
	[FRENAN_MS + 2200, "krampus"],
	[FRENAN_MS + 3600, "noel"],
	[FRENAN_MS + 4800, "krampus"],
	[FRENAN_MS + 6000, "noel"],
	[FRENAN_MS + 6600, "krampus"],
];

type Tiro = {
	id: number;
	tipo: "regalo" | "carbon";
	x: number;
	y: number;
	dx: number;
	dy: number;
	alto: number;
	giro: number;
	demora: number;
	color: string;
	forma: number;
};
let idTiro = 0;

/** Where the rider sits, in screen coordinates (Krampus faces right, Santa is mirrored). */
function jinete(el: HTMLElement | null, espejado: boolean) {
	if (!el) return null;
	const r = el.getBoundingClientRect();
	return { x: espejado ? r.right - r.width * 0.2 : r.left + r.width * 0.2, y: r.top + r.height * 0.3 };
}

/** Krampus' sleigh (goats) and Santa's sleigh (reindeer): they meet, fight and leave together. */
function Encuentro() {
	const [pasada, setPasada] = useState(0);
	const [globos, setGlobos] = useState<Globos>(GLOBOS_ENTRADA);
	const [tiros, setTiros] = useState<Tiro[]>([]);
	const [caidas, setCaidas] = useState<Tiro[]>([]);
	const krampusRef = useRef<HTMLDivElement>(null);
	const noelRef = useRef<HTMLDivElement>(null);
	// Also when Jonatan sends it to everyone (Configuración → Apariencia).
	useEventoCelebraciones("papa-noel", () => setPasada((n) => n + 1));
	// "Ver ahora" in Apariencia.
	useEffect(() => {
		const ver = () => setPasada((n) => n + 1);
		window.addEventListener(evento("encuentro"), ver);
		return () => window.removeEventListener(evento("encuentro"), ver);
	}, []);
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

	// The script of each pass: bubbles and volleys on a timer.
	useEffect(() => {
		if (!pasada) return;
		setGlobos(GLOBOS_ENTRADA);
		setTiros([]);
		const timers = [
			...GUION.map(([ms, g]) => setTimeout(() => setGlobos((prev) => ({ ...prev, ...g })), ms)),
			...ANDANADAS.map(([ms, quien]) =>
				setTimeout(() => {
					const desdeNoel = quien === "noel";
					const desde = desdeNoel ? jinete(noelRef.current, true) : jinete(krampusRef.current, false);
					const hacia = desdeNoel ? jinete(krampusRef.current, false) : jinete(noelRef.current, true);
					if (!desde || !hacia) return;
					const nuevos: Tiro[] = Array.from({ length: 3 }, (_, i) => ({
						id: ++idTiro,
						tipo: desdeNoel ? "regalo" : "carbon",
						x: desde.x,
						y: desde.y,
						dx: hacia.x - desde.x + (Math.random() - 0.5) * 40,
						dy: hacia.y - desde.y + (Math.random() - 0.5) * 20,
						alto: 70 + Math.random() * 60,
						giro: (desdeNoel ? 1 : -1) * (300 + Math.random() * 400),
						demora: i * 0.15,
						color: COLORES_REGALO[(idTiro + i) % COLORES_REGALO.length],
						forma: i % FORMAS_CARBON.length,
					}));
					setTiros((t) => [...t, ...nuevos]);
				}, ms),
			),
			setTimeout(() => setPasada(0), DURACION_MS + 500),
		];
		return () => timers.forEach(clearTimeout);
	}, [pasada]);

	// Tapping one of them: Krampus drops coal, Santa drops presents.
	const soltar = (tipo: Tiro["tipo"]) => (e: React.MouseEvent) => {
		const nuevos: Tiro[] = Array.from({ length: 6 }, (_, i) => ({
			id: ++idTiro,
			tipo,
			x: e.clientX + (Math.random() - 0.5) * 60,
			y: e.clientY,
			dx: (Math.random() - 0.5) * 220,
			dy: 0,
			alto: 0,
			giro: (Math.random() - 0.5) * 720,
			demora: i * 0.08,
			color: COLORES_REGALO[i % COLORES_REGALO.length],
			forma: i % FORMAS_CARBON.length,
		}));
		setCaidas((c) => [...c, ...nuevos]);
	};
	const quitarTiro = (id: number) => setTiros((t) => t.filter((g) => g.id !== id));
	const quitarCaida = (id: number) => setCaidas((c) => c.filter((g) => g.id !== id));
	const objeto = (g: Tiro) => (g.tipo === "regalo" ? <Regalo color={g.color} /> : <Carbon forma={g.forma} />);

	const globo =
		"absolute -top-9 w-max max-w-[240px] rounded-xl border bg-white px-3 py-1.5 text-xs font-bold shadow-md transition-opacity dark:bg-zinc-900";
	return (
		<>
			{!!pasada && (
				// The key restarts the animations on every pass; they end off screen.
				<div key={pasada} className="navidad-encuentro pointer-events-none fixed inset-x-0 top-[12vh] z-[56]">
					<div ref={krampusRef} className="navidad-encuentro-krampus absolute left-0 top-0">
						<div
							className={cn(
								globo,
								"navidad-trineo-globo left-4 border-red-800/30 text-red-700 dark:text-red-300",
								!globos.krampus && "opacity-0",
							)}
						>
							{globos.krampus}
						</div>
						<button
							type="button"
							title="Tocá a Krampus… si te animás"
							aria-label="Krampus: tocá para recibir carbón"
							onClick={soltar("carbon")}
							className="navidad-trineo-vuelo pointer-events-auto block w-full cursor-pointer border-0 bg-transparent p-0"
						>
							<KrampusSvg />
						</button>
					</div>
					<div ref={noelRef} className="navidad-encuentro-noel absolute left-0 top-0">
						<div
							className={cn(
								globo,
								"navidad-trineo-globo right-4 border-emerald-800/30 text-emerald-700 dark:text-emerald-300",
								!globos.noel && "opacity-0",
							)}
						>
							{globos.noel}
						</div>
						<button
							type="button"
							title="Tocá a Papá Noel"
							aria-label="Papá Noel: tocá para recibir regalos"
							onClick={soltar("regalo")}
							className="navidad-trineo-vuelo pointer-events-auto block w-full cursor-pointer border-0 bg-transparent p-0"
						>
							<div className="navidad-encuentro-giro">
								<PapaNoelSvg />
							</div>
						</button>
					</div>
				</div>
			)}
			<div aria-hidden className="pointer-events-none fixed inset-0 z-[57] overflow-hidden">
				{/* Thrown at each other: an arc (x linear, y up and down). */}
				{tiros.map((g) => (
					<div
						key={g.id}
						className="navidad-tiro-x absolute"
						style={
							{
								left: g.x - 13,
								top: g.y - 13,
								"--dx": `${g.dx}px`,
								animationDuration: `${TIRO_MS}ms`,
								animationDelay: `${g.demora}s`,
							} as CSSProperties
						}
						onAnimationEnd={(e) => e.target === e.currentTarget && quitarTiro(g.id)}
					>
						<div
							className="navidad-tiro-y"
							style={
								{
									"--dy": `${g.dy}px`,
									"--alto": `${-g.alto}px`,
									"--giro": `${g.giro}deg`,
									animationDuration: `${TIRO_MS}ms`,
									animationDelay: `${g.demora}s`,
								} as CSSProperties
							}
						>
							{objeto(g)}
						</div>
					</div>
				))}
				{/* Dropped when tapping one of them. */}
				{caidas.map((g) => (
					<div
						key={g.id}
						className="navidad-regalo absolute"
						style={
							{
								left: g.x - 12,
								top: g.y - 12,
								"--dx": `${g.dx}px`,
								"--giro": `${g.giro}deg`,
								animationDelay: `${g.demora}s`,
							} as CSSProperties
						}
						onAnimationEnd={() => quitarCaida(g.id)}
					>
						{objeto(g)}
					</div>
				))}
			</div>
		</>
	);
}

const COLORES_REGALO = ["#dc2626", "#16a34a", "#2563eb", "#9333ea", "#f59e0b"];

const FORMAS_CARBON = [
	"M4 9 L10 3 L18 4 L22 11 L19 19 L10 21 L3 16 Z",
	"M3 12 L7 4 L15 2 L21 7 L20 16 L13 21 L5 19 Z",
	"M5 6 L13 2 L21 6 L22 14 L16 21 L7 20 L2 13 Z",
];

/** A lump of coal, for those who misbehaved. */
function Carbon({ forma }: { forma: number }) {
	return (
		<svg width="24" height="24" viewBox="0 0 24 24">
			<path d={FORMAS_CARBON[forma]} fill="#1c1917" stroke="#44403c" strokeWidth="0.8" strokeLinejoin="round" />
			<path d="M8 7 L12 5.5 L14 8" stroke="#78716c" strokeWidth="1.1" fill="none" strokeLinecap="round" />
			<circle cx="15" cy="14" r="1.1" fill="#f97316" opacity=".7" />
		</svg>
	);
}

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

function PapaNoelSvg() {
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

/** Black goat with curved horns, a goatee and a cowbell. */
function Cabra({ x, guia }: { x: number; guia?: boolean }) {
	return (
		<g transform={`translate(${x} 0)`}>
			{/* legs (galloping) */}
			<g className="navidad-patas-a" stroke="#1c1917" strokeWidth="2.4" strokeLinecap="round">
				<line x1="6" y1="52" x2="1" y2="63" />
				<line x1="25" y1="52" x2="31" y2="62" />
			</g>
			<g className="navidad-patas-b" stroke="#0c0a09" strokeWidth="2.4" strokeLinecap="round">
				<line x1="9" y1="52" x2="13" y2="63" />
				<line x1="22" y1="52" x2="18" y2="63" />
			</g>
			{/* shaggy body, tail, neck and head */}
			<ellipse cx="16" cy="47" rx="15" ry="7.5" fill="#292524" />
			<path d="M3 52 l2 3 2-3 2 3 2-3 2 3 2-3 2 3 2-3 2 3 2-3 2 3 2-3" stroke="#292524" strokeWidth="1.6" fill="none" />
			<path d="M1.5 43 l-3 -3 4 1 Z" fill="#292524" />
			<path d="M26 44 Q31 35 33 31 L38 33 Q34 40 31 47 Z" fill="#292524" />
			<ellipse cx="38.5" cy="30.5" rx="6.5" ry="4.2" fill="#292524" />
			<ellipse cx="43" cy="32" rx="2.8" ry="2.3" fill="#44403c" />
			<path d="M40 34 L41.5 40 L43.5 34.5 Z" fill="#57534e" />
			<circle cx="38.6" cy="28.8" r="1.1" fill={guia ? "#ef4444" : "#facc15"} className={guia ? "navidad-nariz" : undefined} />
			{/* curved horns and ear */}
			<path d="M35.5 26.5 Q31 19 26 21 Q30 21.5 33.5 27.5 Z" fill="#a8a29e" />
			<path d="M38 26 Q35.5 17.5 30 18 Q34 19.5 36 26.5 Z" fill="#d6d3d1" />
			<path d="M33.5 28 L28.5 29 L33 30.5 Z" fill="#1c1917" />
			{/* collar with cowbell */}
			<path d="M28.5 39 Q31 42 34 39" stroke="#7f1d1d" strokeWidth="2.2" fill="none" />
			<path d="M29.6 41 H33 L33.6 45 H29 Z" fill="#78716c" />
			<circle cx="31.3" cy="45.4" r=".8" fill="#44403c" />
		</g>
	);
}

function KrampusSvg() {
	return (
		<svg viewBox="0 0 280 90" className="w-full overflow-visible drop-shadow-[0_3px_4px_rgba(0,0,0,0.3)]">
			{/* trail of embers */}
			<g className="navidad-estela">
				<circle cx="-6" cy="70" r="2" fill="#f97316" />
				<circle cx="-20" cy="63" r="1.5" fill="#ef4444" opacity=".8" />
				<circle cx="-34" cy="72" r="1.2" fill="#f97316" opacity=".6" />
				<circle cx="-48" cy="66" r="1" fill="#ef4444" opacity=".4" />
				<circle cx="-14" cy="79" r="1.3" fill="#facc15" opacity=".7" />
				<circle cx="-40" cy="59" r=".9" fill="#facc15" opacity=".5" />
			</g>
			{/* chains instead of reins */}
			<path d="M84 56 Q130 46 150 50 Q175 44 198 49" stroke="#71717a" strokeWidth="1.8" strokeDasharray="2.4 1.2" strokeLinecap="round" fill="none" />
			<path d="M84 60 Q120 58 150 55" stroke="#71717a" strokeWidth="1.6" strokeDasharray="2.4 1.2" strokeLinecap="round" fill="none" />
			<Cabra x={146} />
			<Cabra x={196} guia />
			{/* wicker basket full of coal */}
			<path d="M8 52 L11 28 H35 L34 52 Z" fill="#a16207" />
			<path d="M10 34 H35 M9.3 40 H34.6 M8.6 46 H34.3 M16 28 L15 52 M23 28 V52 M30 28 L30.5 52" stroke="#713f12" strokeWidth="1" />
			<circle cx="15" cy="27" r="3.4" fill="#1c1917" />
			<circle cx="22" cy="25.5" r="3.8" fill="#292524" />
			<circle cx="29" cy="27" r="3.2" fill="#1c1917" />
			{/* Krampus: shaggy body */}
			<path d="M39 52 Q37 30 54 28 Q71 30 70 52 Z" fill="#292524" />
			<path d="M41 36 l-3 2 M43 44 l-4 1 M67 37 l3 2 M68 45 l3 1 M50 31 l-1 -3 M58 31 l1 -3" stroke="#1c1917" strokeWidth="1.6" strokeLinecap="round" />
			{/* arm holding the chain */}
			<path d="M64 38 Q76 40 82 50" stroke="#292524" strokeWidth="6" strokeLinecap="round" fill="none" />
			<path d="M81 49 l4 5 M83 48 l5 4 M80 51 l2 5" stroke="#0c0a09" strokeWidth="1.6" strokeLinecap="round" />
			{/* arm raising a bundle of birch switches */}
			<path d="M45 38 Q38 30 37 20" stroke="#292524" strokeWidth="5.5" strokeLinecap="round" fill="none" />
			<g stroke="#78350f" strokeWidth="1.2" strokeLinecap="round">
				<path d="M37 21 L31 -2" />
				<path d="M37 21 L35 -4" />
				<path d="M37 21 L39 -3" />
				<path d="M37 21 L28 2" />
				<path d="M37 21 L42 1" />
			</g>
			<rect x="34.5" y="17" width="5" height="3" rx="1" fill="#b91c1c" />
			{/* horns */}
			<path d="M50 14 Q41 6 44 -7 Q46 3 53.5 11 Z" fill="#d6d3d1" stroke="#78716c" strokeWidth=".7" />
			<path d="M62 14 Q71 6 68 -7 Q66 3 58.5 11 Z" fill="#d6d3d1" stroke="#78716c" strokeWidth=".7" />
			<path d="M45.5 0 L48 1 M46 5 L49 5.5 M66.5 0 L64 1 M66 5 L63 5.5" stroke="#a8a29e" strokeWidth=".8" />
			{/* head with pointed ears */}
			<path d="M47 17 L40 13 L46.5 21 Z" fill="#3f2a1f" />
			<path d="M65 17 L72 13 L65.5 21 Z" fill="#3f2a1f" />
			<ellipse cx="56" cy="20" rx="9" ry="9.5" fill="#3f2a1f" />
			{/* angry brows and glowing eyes */}
			<path d="M49.5 15 L54.5 17.5 M62.5 15 L57.5 17.5" stroke="#0c0a09" strokeWidth="1.6" strokeLinecap="round" />
			<circle cx="52.5" cy="19" r="1.9" fill="#facc15" />
			<circle cx="59.5" cy="19" r="1.9" fill="#facc15" />
			<rect x="52.1" y="17.6" width=".8" height="2.8" rx=".4" fill="#0c0a09" />
			<rect x="59.1" y="17.6" width=".8" height="2.8" rx=".4" fill="#0c0a09" />
			{/* grin with fangs and the long tongue */}
			<path d="M50.5 24 Q56 29.5 61.5 24 Q56 26 50.5 24 Z" fill="#0c0a09" />
			<path d="M52 24.6 L53 26.6 L53.8 24.9 Z M60 24.6 L59 26.6 L58.2 24.9 Z" fill="#fafaf9" />
			<path d="M55 26 Q53 33 57 37 Q60 40 58.5 43 Q62.5 40 60 35 Q58 31 58 26 Z" fill="#dc2626" />
			<path d="M57 28 Q57.4 33 59 36" stroke="#991b1b" strokeWidth=".7" fill="none" />
			{/* goatee */}
			<path d="M51 27.5 L53.5 33 L55 28.5 Z M61 27.5 L58.8 33 L57.6 28.8 Z" fill="#1c1917" />
			{/* black sleigh with red trim */}
			<path d="M2 50 H74 Q86 50 88 38 Q92 36 92 42 Q90 64 70 64 H16 Q2 64 2 50 Z" fill="#1c1917" />
			<path d="M8 55 H72" stroke="#b91c1c" strokeWidth="1.6" strokeDasharray="3 3" />
			<path d="M10 64 L8 72 M66 64 L68 72" stroke="#52525b" strokeWidth="2.4" />
			<path d="M-2 72 H80 Q96 72 98 62" stroke="#71717a" strokeWidth="3" strokeLinecap="round" fill="none" />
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
