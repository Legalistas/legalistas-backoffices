"use client";

import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import type React from "react";
import { useEffect } from "react";
import { Toaster } from "sonner";
import NuevoShell from "@/components/nuevo/NuevoShell";
import { NotificationProvider } from "@/components/notification-provider";

/** Rediseño del backoffice, en una ruta aparte (/nuevo). No toca /admin. */
export default function NuevoLayout({ children }: { children: React.ReactNode }) {
	const { data: session, status } = useSession();
	const router = useRouter();

	useEffect(() => {
		if (status === "unauthenticated") router.push("/signin");
	}, [status, router]);

	if (!session) return null;

	return (
		// Mismo proveedor de notificaciones que /admin (en vivo + sonidos); acá solo se usa, no se modifica.
		<NotificationProvider>
			<NuevoShell>{children}</NuevoShell>
			<Toaster className="nuevo-toaster" position="top-right" offset={{ top: 76 }} gap={12} />
		</NotificationProvider>
	);
}
