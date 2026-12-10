"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { areaInfo, useArea } from "@/components/nuevo/areas";
import InicioView, { type DashData } from "@/components/nuevo/InicioView";
import ContableRrhhPanel from "@/components/nuevo/paneles/ContableRrhhPanel";
import EquipoPanel from "@/components/nuevo/paneles/EquipoPanel";
import VentasPanel from "@/components/nuevo/paneles/VentasPanel";

// Datos de ejemplo: nombres y números inventados, solo para ver el diseño.
function datosDemo(): DashData {
	const hoy = new Date();
	const enDias = (n: number, h = 9, m = 0) => {
		const d = new Date(hoy);
		d.setDate(d.getDate() + n);
		d.setHours(h, m, 0, 0);
		return d.toISOString();
	};
	const caso = (id: number, title: string) => ({ id, title });

	return {
		stats: { totalCases: 48, pendingDeadlines7Days: 6, pendingTasks: 11, upcomingEvents7Days: 9 },
		myDay: {
			deadlines: [
				{ id: 1, title: "Ofrecimiento de prueba", dueDate: enDias(0), case: caso(101, "Gómez c/ Aseguradora") },
			],
			events: [
				{ id: 1, title: "Audiencia de conciliación", date: enDias(0), time: "09:30", location: "Tribunales Rafaela", case: caso(101, "Gómez c/ Aseguradora") },
				{ id: 2, title: "Comisión médica", date: enDias(0), time: "14:30", location: "CM 21", case: caso(102, "Suárez c/ ART") },
			],
			tasks: [
				{ id: 1, title: "Presentar escrito de ofrecimiento de prueba", priority: "high", dueDate: enDias(0), project: { id: 1, name: "Legales" } },
				{ id: 2, title: "Llamar a cliente por documentación faltante", priority: "medium", dueDate: enDias(0), project: { id: 1, name: "Legales" } },
				{ id: 3, title: "Revisar liquidación de representantes", priority: "medium", dueDate: enDias(0), project: { id: 2, name: "Cierres" } },
			],
			calendarEvents: [
				{ id: 1, title: "Videollamada con cliente nuevo", start: enDias(0, 11), allDay: false, meetLink: "#" },
				{ id: 2, title: "Reunión de equipo Legales", start: enDias(0, 17), allDay: false },
			],
		},
		urgentDeadlines: [
			{ id: 1, title: "Ofrecimiento de prueba", dueDate: enDias(0), case: caso(101, "Gómez c/ Aseguradora") },
			{ id: 2, title: "Contestar traslado", dueDate: enDias(1), case: caso(103, "Molina c/ Empleador") },
			{ id: 3, title: "Alegato", dueDate: enDias(3), case: caso(104, "Ferreyra c/ Aseguradora") },
			{ id: 4, title: "Presentar pericia", dueDate: enDias(5), case: caso(102, "Suárez c/ ART") },
		],
		recentCases: [
			{ id: 101, title: "Gómez, Mariela c/ Aseguradora", number: 1234, status: "Prueba", createdAt: enDias(-2), customer: { id: 1, name: "Mariela Gómez" }, responsibleLawyer: { id: 1, name: "Dra. Ríos" } },
			{ id: 102, title: "Suárez, Diego c/ ART", number: 1229, status: "Comisión médica", createdAt: enDias(-4), customer: { id: 2, name: "Diego Suárez" }, responsibleLawyer: { id: 2, name: "Dr. Paz" } },
			{ id: 103, title: "Molina, Ana c/ Empleador", number: 1221, status: "Negociación", createdAt: enDias(-6), customer: { id: 3, name: "Ana Molina" }, responsibleLawyer: { id: 1, name: "Dra. Ríos" } },
			{ id: 104, title: "Ferreyra, Luis c/ Aseguradora", number: 1210, status: "Demanda", createdAt: enDias(-9), customer: { id: 4, name: "Luis Ferreyra" }, responsibleLawyer: null },
		],
	};
}

/** Inicio de la demo: cada área ve su panel (se elige con "Ver como"). */
export default function DisenoInicio() {
	const data = useMemo(datosDemo, []);
	const [filter, setFilter] = useState<"all" | "mine">("mine");
	const { area, listo } = useArea();
	const panel = areaInfo(area).panel;
	const nombre = "Jonatan";

	if (!listo) return null;

	// Al cambiar de área el panel se vuelve a montar con su entrada (sin animación de salida, que podía trabarse).
	return (
			<motion.div
				key={panel === "sistemas-marketing" ? area : panel}
				initial={{ opacity: 0, y: 16 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
			>
				{panel === "ventas" ? (
					<VentasPanel firstName={nombre} />
				) : panel === "contable-rrhh" ? (
					<ContableRrhhPanel firstName={nombre} />
				) : panel === "sistemas-marketing" ? (
					<EquipoPanel firstName={nombre} area={area === "marketing" ? "marketing" : "sistemas"} />
				) : (
					<InicioView data={data} loading={false} firstName={nombre} filter={filter} setFilter={setFilter} onRefresh={() => {}} />
				)}
			</motion.div>
	);
}
