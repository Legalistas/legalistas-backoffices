"use client";

/**
 * Áreas del rediseño: qué panel de inicio ve cada una y qué partes de la
 * carpeta del usuario le corresponden.
 *   Legales y Representantes → panel legal, con "Datos profesionales".
 *   Ventas                   → panel de ventas.
 *   Contable y RR.HH.        → la misma persona y el mismo panel.
 *   Sistemas y Marketing     → un panel compartido (el mismo para los dos).
 * En /diseno (sin login) el área se elige con "Ver como"; en /nuevo sale del rol.
 */
import { createContext, useContext, useEffect, useState } from "react";
import type React from "react";
import { Role } from "@/constant/user";
import type { Tone } from "./ui";

export type Area = "legales" | "representantes" | "ventas" | "contable" | "sistemas" | "marketing";
export type Panel = "legal" | "ventas" | "contable-rrhh" | "sistemas-marketing";

export const AREAS: { key: Area; label: string; puesto: string; tone: Tone; panel: Panel; rolDemo: string }[] = [
	{ key: "legales", label: "Legales", puesto: "Abogada interna", tone: "teal", panel: "legal", rolDemo: Role.ASISTENTE_LEGAL },
	{ key: "representantes", label: "Representantes", puesto: "Abogado representante", tone: "violet", panel: "legal", rolDemo: Role.ABOGADO_REPRESENTANTE },
	{ key: "ventas", label: "Ventas", puesto: "Directora de Ventas", tone: "blue", panel: "ventas", rolDemo: Role.DIRECTORA_AREA_VENTAS },
	{ key: "contable", label: "Contable y RR.HH.", puesto: "Directora Contable y RR.HH.", tone: "emerald", panel: "contable-rrhh", rolDemo: Role.DIRECTORA_AREA_CONTABLE },
	{ key: "sistemas", label: "Sistemas", puesto: "Director de Sistemas", tone: "slate", panel: "sistemas-marketing", rolDemo: Role.DIRECTOR_AREA_IT },
	{ key: "marketing", label: "Marketing", puesto: "Directora de Marketing", tone: "rose", panel: "sistemas-marketing", rolDemo: Role.DIRECTORA_AREA_MARKETING },
];

export const areaInfo = (a: Area) => AREAS.find((x) => x.key === a) ?? AREAS[0];

/** Solo Legales y Representantes cargan matrícula, CUIT, domicilio SRT, etc. */
export const tieneDatosProfesionales = (a: Area) => a === "legales" || a === "representantes";

const LEGALES: string[] = [Role.DIRECTORA_AREA_LEGAL, Role.COORDINADOR_LEGAL, Role.ASISTENTE_LEGAL, Role.REFERENTES];
const VENTAS: string[] = [Role.DIRECTORA_AREA_VENTAS, Role.COORDINADOR_VENTAS, Role.GERENTE_VENTAS, Role.EJECUTIVO_VENTAS, Role.REPRESENTANTE_VENTAS, Role.ANALISTA_VENTAS];
const MARKETING: string[] = [Role.DIRECTORA_AREA_MARKETING, Role.COORDINADOR_MARKETING, Role.DIRECTOR_MARKETING, Role.ESPECIALISTA_MARKETING_DIGITAL, Role.DISENADOR_GRAFICO, Role.INVESTIGADOR_MERCADO, Role.GESTOR_CONTENIDOS];
const CONTABLE: string[] = [Role.DIRECTORA_AREA_CONTABLE, Role.COORDINADOR_FINANCIERO, Role.DIRECTOR_FINANCIERO, Role.CONTADOR_SENIOR, Role.ANALISTA_FINANCIERO, Role.TESORERO, Role.AUDITOR_INTERNO];
const SISTEMAS: string[] = [Role.DIRECTOR_AREA_IT, Role.COORDINADOR_IT, Role.ADMINISTRADOR_SISTEMAS, Role.DESARROLLADOR_SOFTWARE, Role.SOPORTE_TECNICO];

/** Área a partir del rol real (para /nuevo). Dirección general cae en Legales. */
export function areaDeRol(rol?: string | null): Area {
	if (!rol) return "legales";
	if (rol === Role.ABOGADO_REPRESENTANTE) return "representantes";
	if (LEGALES.includes(rol)) return "legales";
	if (VENTAS.includes(rol)) return "ventas";
	if (MARKETING.includes(rol)) return "marketing";
	if (CONTABLE.includes(rol)) return "contable";
	if (SISTEMAS.includes(rol)) return "sistemas";
	return "legales";
}

// ── Contexto ───────────────────────────────────────────────────────

const AreaContext = createContext<{ area: Area; setArea: (a: Area) => void; listo: boolean } | null>(null);
const CLAVE = "diseno-area";

export function AreaProvider({ children, fija }: { children: React.ReactNode; fija?: Area }) {
	const [area, setAreaState] = useState<Area>(fija ?? "legales");
	// Hasta leer la URL / lo guardado no se sabe el área: así no se muestra un panel y enseguida otro.
	const [listo, setListo] = useState(!!fija);
	// En la demo se recuerda el área elegida entre recargas.
	useEffect(() => {
		if (fija) return;
		// ?area=ventas en la URL gana sobre lo guardado (sirve para compartir un link a un área).
		const enUrl = new URLSearchParams(window.location.search).get("area") as Area | null;
		const guardada = enUrl ?? (window.localStorage.getItem(CLAVE) as Area | null);
		if (guardada && AREAS.some((a) => a.key === guardada)) setAreaState(guardada);
		setListo(true);
	}, [fija]);
	const setArea = (a: Area) => {
		setAreaState(a);
		if (!fija) window.localStorage.setItem(CLAVE, a);
	};
	return <AreaContext.Provider value={{ area: fija ?? area, setArea, listo }}>{children}</AreaContext.Provider>;
}

export function useArea() {
	return useContext(AreaContext) ?? { area: "legales" as Area, setArea: () => {}, listo: true };
}
