"use client";

import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import type React from "react";
import { useEffect } from "react";
import { Toaster } from "sonner";
import AnniversaryGreeting from "@/components/celebrations/AnniversaryGreeting";
import BirthdayGreeting from "@/components/celebrations/BirthdayGreeting";
import { AnioNuevo, ExitoAnioNuevo } from "@/components/celebrations/anio-nuevo";
import { SincronizarCelebraciones } from "@/components/celebrations/global";
import { SaludoFiestas } from "@/components/celebrations/saludo-fiestas";
import {
	AdornoNavidad,
	ExitoNavidad,
	useAnioNuevo,
	useEncuentro,
	useGrinch,
	useNavidad,
} from "@/components/celebrations/navidad";
import Header from "@/components/layout/Header";
import LayoutSidebar from "@/components/layout/Sidebar";
import { NotificationProvider } from "@/components/notification-provider";
import { SidebarInset, SidebarProvider, useSidebar } from "@/components/ui/sidebar";
import { useSessionTracker } from "@/hooks/useSessionTracker";
import { useSignOutOnRevokedSession } from "@/hooks/useSignOutOnRevokedSession";
import { cn } from "@/lib/utils";

// Necesita estar dentro de <SidebarProvider> para leer el estado — por eso
// no puede ser el propio AdminLayout el que llame a useSidebar().
function AdminContent({ children }: { children: React.ReactNode }) {
	const { state } = useSidebar();
	return (
		<div className="flex-1 overflow-auto min-w-0">
			<div
				className={cn(
					state === "collapsed"
						? "w-full px-4"
						: "w-full p-6",
				)}
			>
				{children}
			</div>
		</div>
	);
}

export default function AdminLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const { data: session, status } = useSession();
	const router = useRouter();
	const navidad = useNavidad();
	const encuentro = useEncuentro();
	const grinch = useGrinch();
	const anioNuevo = useAnioNuevo();

	useSessionTracker();
	useSignOutOnRevokedSession();

	useEffect(() => {
		if (status === "unauthenticated") {
			router.push("/signin");
		}
	}, [status, router]);

	if (!session) return null;

	const userId = Number(session.user.id);
	if (!userId) return null;

	// Chat (ChatProvider + FloatingChatBubble) y control de asistencia
	// (AttendanceProvider + AttendanceChecker + timer del header) quitados del
	// panel. Los componentes y el backend siguen existiendo.
	return (
		<NotificationProvider>
			<SidebarProvider>
				<LayoutSidebar />
				<SidebarInset>
					<Header />
					<AnniversaryGreeting />
					<BirthdayGreeting />
					<AdminContent>{children}</AdminContent>
				</SidebarInset>
			</SidebarProvider>
			<SincronizarCelebraciones />
			<SaludoFiestas />
			{navidad.visible && <AdornoNavidad encuentro={encuentro.activo} grinch={grinch.activo} />}
			{/* Mounted whenever it is on, so "Ver ahora" and "para todos" work any day; on its own only in season. */}
			{anioNuevo.activo && <AnioNuevo automatico={anioNuevo.visible} />}
			{/* Top toasts (mentions, priority notices) start below the h-14 header so they don't cover the bell. */}
			<Toaster
				offset={{ top: 68 }}
				mobileOffset={{ top: 64 }}
				icons={
					navidad.visible
						? { success: <ExitoNavidad /> }
						: anioNuevo.visible
							? { success: <ExitoAnioNuevo /> }
							: undefined
				}
			/>
		</NotificationProvider>
	);
}
