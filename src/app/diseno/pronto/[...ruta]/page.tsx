"use client";

import { motion } from "framer-motion";
import { ArrowLeft, Paintbrush, Sparkles } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { btn } from "@/components/nuevo/ui";

/** Pantallas del menú que todavía no tienen su versión rediseñada. */
export default function Pronto() {
	const { ruta } = useParams<{ ruta: string[] }>();
	const original = `/admin/${(ruta ?? []).join("/")}`;
	return (
		<div className="flex min-h-[70vh] items-center justify-center">
			<div className="relative flex max-w-md flex-col items-center gap-5 text-center">
				<motion.div
					className="relative flex size-28 items-center justify-center rounded-[2rem] bg-gradient-to-br from-[#2CD3E3] to-[#07707C] text-white shadow-2xl shadow-[#09A4B5]/30"
					initial={{ scale: 0.6, rotate: -15, opacity: 0 }}
					animate={{ scale: 1, rotate: 0, opacity: 1 }}
					transition={{ type: "spring", stiffness: 220, damping: 14 }}
				>
					<motion.span animate={{ rotate: [0, -12, 10, -6, 0] }} transition={{ duration: 2.4, repeat: Number.POSITIVE_INFINITY, repeatDelay: 1 }}>
						<Paintbrush className="size-12" strokeWidth={1.6} />
					</motion.span>
					<motion.span
						className="absolute -right-3 -top-3 flex size-10 items-center justify-center rounded-2xl bg-amber-400 text-amber-950 shadow-lg"
						animate={{ y: [0, -6, 0] }}
						transition={{ duration: 1.8, repeat: Number.POSITIVE_INFINITY }}
					>
						<Sparkles className="size-5" />
					</motion.span>
				</motion.div>
				<h1 className="text-2xl font-bold tracking-tight">Esta pantalla está en el taller</h1>
				<p className="text-[15px] text-slate-600">
					Todavía no tiene su versión rediseñada. Mientras tanto, la podés usar en el backoffice actual.
				</p>
				<div className="flex flex-wrap justify-center gap-2">
					<Link href="/diseno" className={btn.secondary}>
						<ArrowLeft className="size-4" /> Volver al inicio
					</Link>
					<Link href={original} className={btn.primary}>
						Abrir en el backoffice actual
					</Link>
				</div>
			</div>
		</div>
	);
}
