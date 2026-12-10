"use client";

import { motion } from "framer-motion";
import type React from "react";

/** Entrada suave de cada pantalla (se usa desde template.tsx, que se remonta al navegar). */
export default function Transicion({ children }: { children: React.ReactNode }) {
	return (
		<motion.div
			initial={{ opacity: 0, y: 12, filter: "blur(4px)" }}
			// Al terminar se quita el filtro: un filter/transform puesto encierra a los
			// paneles y modales "fixed" dentro del contenido en vez de la pantalla.
			animate={{ opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none", transform: "none" } }}
			transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
		>
			{children}
		</motion.div>
	);
}
