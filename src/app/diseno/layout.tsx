"use client";

import type React from "react";
import { Toaster } from "sonner";
import NuevoShell from "@/components/nuevo/NuevoShell";

/**
 * Vista previa pública del rediseño: no pide login y no llama al backend.
 * Solo muestra datos de ejemplo (ver page.tsx). La versión con datos reales
 * está en /nuevo, que sí pide sesión.
 */
export default function DisenoLayout({ children }: { children: React.ReactNode }) {
	return (
		<>
			<NuevoShell demo>{children}</NuevoShell>
			<Toaster className="nuevo-toaster nuevo-toaster--timer" position="top-right" offset={{ top: 76 }} gap={12} />
		</>
	);
}
