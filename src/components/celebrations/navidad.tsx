"use client";

import { useSession } from "next-auth/react";
import { type CSSProperties, useSyncExternalStore } from "react";

// Christmas decoration (04/12/2026): string of lights on top, light snow and a
// little tree on success toasts. Shown from Dec 1 to Jan 6; each person can turn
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
		</>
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
