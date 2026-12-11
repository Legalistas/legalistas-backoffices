"use client";

import { useSession } from "next-auth/react";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { io, type Socket } from "socket.io-client";
import { CELEBRACIONES_CONFIG_ENDPOINT } from "@/constant/api-endpoints";

// Celebrations shared by everyone (11/12/2026):
// - One Socket.IO connection to /celebraciones per tab, shared by the Grinch,
//   Krampus vs. Papá Noel, the fireworks and the global switches.
// - Global switches (only Jonatan changes them, in Configuración → Apariencia):
//   they turn an effect off for everyone, above each person's own switch.

export type ConfigCelebraciones = {
	navidad: boolean;
	encuentro: boolean;
	grinch: boolean;
	anioNuevo: boolean;
	saludo: boolean;
};

const DEFAULT: ConfigCelebraciones = {
	navidad: true,
	encuentro: true,
	grinch: true,
	anioNuevo: true,
	saludo: true,
};

// ── Shared socket ───────────────────────────────────────────────────────
let socket: Socket | null = null;
let socketToken = "";
let usos = 0;

function tomarSocket(token: string): Socket {
	if (!socket || socketToken !== token) {
		socket?.disconnect();
		socket = io(`${process.env.NEXT_PUBLIC_BACKEND_URL}/celebraciones`, {
			auth: { token },
			path: "/socket.io",
			transports: ["websocket", "polling"],
		});
		socketToken = token;
	}
	usos++;
	return socket;
}

function soltarSocket() {
	usos--;
	if (usos <= 0 && socket) {
		socket.disconnect();
		socket = null;
		socketToken = "";
		usos = 0;
	}
}

/** Listens to an event of /celebraciones (papa-noel, grinch, fuegos, config). */
export function useEventoCelebraciones(nombre: string, handler: (...args: unknown[]) => void) {
	const { data: session } = useSession();
	const token = session?.user?.accessToken;
	const ref = useRef(handler);
	ref.current = handler;
	useEffect(() => {
		if (!token) return;
		const s = tomarSocket(token);
		const h = (...args: unknown[]) => ref.current(...args);
		s.on(nombre, h);
		return () => {
			s.off(nombre, h);
			soltarSocket();
		};
	}, [token, nombre]);
}

// ── Global switches ─────────────────────────────────────────────────────
let actual: ConfigCelebraciones = DEFAULT;
const oyentes = new Set<() => void>();
const fijar = (c: Partial<ConfigCelebraciones>) => {
	actual = { ...DEFAULT, ...c };
	for (const o of oyentes) o();
};

export function useConfigCelebraciones(): ConfigCelebraciones {
	return useSyncExternalStore(
		(cb) => {
			oyentes.add(cb);
			return () => oyentes.delete(cb);
		},
		() => actual,
		() => DEFAULT,
	);
}

/** In the admin layout: loads the global switches and keeps them up to date. */
export function SincronizarCelebraciones() {
	const { data: session } = useSession();
	const token = session?.user?.accessToken;
	useEffect(() => {
		if (!token) return;
		fetch(CELEBRACIONES_CONFIG_ENDPOINT, { headers: { Authorization: `Bearer ${token}` } })
			.then((r) => (r.ok ? r.json() : null))
			.then((r) => r?.data && fijar(r.data))
			.catch(() => {
				// Without the config, everything stays as each person has it.
			});
	}, [token]);
	useEventoCelebraciones("config", (c) => fijar(c as ConfigCelebraciones));
	return null;
}

/** Jonatan changes a global switch; everyone gets it through the socket. */
export async function guardarConfigCelebraciones(
	token: string | undefined,
	cambios: Partial<ConfigCelebraciones>,
): Promise<ConfigCelebraciones> {
	const res = await fetch(CELEBRACIONES_CONFIG_ENDPOINT, {
		method: "PUT",
		headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
		body: JSON.stringify(cambios),
	});
	const body = await res.json().catch(() => ({}));
	if (!res.ok) throw new Error(body.error || "No se pudo guardar");
	fijar(body.data);
	return body.data;
}
