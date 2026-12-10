"use client";

import { AlertTriangle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useRef,
	useState,
} from "react";
import { toast } from "sonner";
import { getCategory, getOrigin, isMention } from "@/components/notifications/notification-categories";
import {
	MENTIONS_SUMMARY_TOAST_ID,
	mentionToastId,
	showNotificationToast,
} from "@/components/notifications/notification-toast";
import {
	NOTIFICATIONS_ENDPOINT,
	NOTIFICATIONS_READ_ENDPOINT,
	USERS_ENDPOINT,
} from "@/constant/api-endpoints";

export interface Notification {
	id: number;
	message: string;
	type: string;
	link?: string | null;
	read: boolean;
	userId: number;
	createdAt: string;
	updatedAt: string;
}

export interface User {
	id: string | number; // Cambiado para aceptar tanto número como string
	name: string;
	email: string;
}

type NotificationContextType = {
	notifications: Notification[];
	users: User[];
	unreadCount: number;
	loading: boolean;
	error: string | null;
	currentUserId: string | number | null; // Cambiado para aceptar tanto número como string
	setCurrentUserId: (id: string | number | null) => void;
	refreshNotifications: () => Promise<void>;
	markNotificationAsRead: (id: string | number) => Promise<void>;
	/** true por un instante cuando llega una notificación nueva — dispara la animación de la campanita. */
	isRinging: boolean;
};

const NotificationContext = createContext<NotificationContextType | undefined>(
	undefined,
);

/** A new movement in one of our files in the SISFE: floating notice + sound, every time. */
const PJ_MOVIMIENTO = "sisfe_novedad";
/** Lets an open SISFE tab reload itself when a movement arrives. */
export const PJ_MOVIMIENTO_EVENTO = "pj-movimiento";

// Suenan: toda @ mención (caso, lead o tarea) y los avisos de Caja.
// Antes solo sonaba la mención en un lead: las de notas de caso y tareas no.
const suena = (type: string) =>
	isMention(type) || type === "caja" || type === "cierre_reclamo" || type === PJ_MOVIMIENTO;


// Prioritarias (reclamo de una PCL con el plazo de gracia vencido, solo para
// Contable): mientras no se leen quedan arriba de todo, y avisan con un cartel.
export const PRIORITY_NOTIFICATION_TYPES = new Set(["cierre_reclamo"]);
const esPrioritaria = (n: { type: string; read: boolean }) =>
	!n.read && PRIORITY_NOTIFICATION_TYPES.has(n.type);

export function NotificationProvider({ children }: { children: ReactNode }) {
	const { data: session } = useSession();
	const router = useRouter();
	const [notifications, setNotifications] = useState<Notification[]>([]);
	const [users, setUsers] = useState<User[]>([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [unreadCount, setUnreadCount] = useState(0);
	const [currentUserId, setCurrentUserId] = useState<string | number | null>(
		null,
	);
	const [isInitialized, setIsInitialized] = useState(false);
	const [isRinging, setIsRinging] = useState(false);

	// Usar useRef para mantener una referencia persistente al currentUserId
	const currentUserIdRef = useRef<string | number | null>(null);

	// IDs ya vistos entre polls — para saber cuáles notificaciones son nuevas
	// y no hacer sonar el aviso con todo lo que ya existía al cargar la página.
	const seenNotificationIdsRef = useRef<Set<number> | null>(null);
	const ringTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	// Un solo <audio> precargado: crear uno por aviso a veces no llegaba a sonar.
	const audioRef = useRef<HTMLAudioElement | null>(null);

	// Actualizar la referencia cuando cambie el estado
	useEffect(() => {
		currentUserIdRef.current = currentUserId;
	}, [currentUserId]);

	// Función modificada para establecer el currentUserId
	const handleSetCurrentUserId = (id: string | number | null) => {
		setCurrentUserId(id);
		currentUserIdRef.current = id;
	};

	const fetchUsers = useCallback(async () => {
		if (!session?.user?.accessToken) {
			console.log("No session token available, skipping fetchUsers");
			return;
		}

		try {
			const response = await fetch(`${USERS_ENDPOINT}`, {
				method: "GET",
				headers: {
					"Content-Type": "application/json",
					Accept: "application/json",
					Authorization: `Bearer ${session?.user?.accessToken}`,
				},
			});

			if (!response.ok) {
				throw new Error(`Error fetching users: ${response.status}`);
			}

			const fetchedUsers = await response.json();
			setUsers(fetchedUsers);

			if (fetchedUsers.length > 0 && !currentUserIdRef.current) {
				// Importante: Asegurarse de que el ID del usuario coincida con el tipo esperado por la API
				const firstUserId = fetchedUsers[0].id;
				handleSetCurrentUserId(firstUserId);
			}

			setIsInitialized(true);
		} catch (error) {
			console.error("Error fetching users:", error);
			setError("Error al cargar usuarios");
			setLoading(false);
		}
	}, [session?.user?.accessToken]);

	const refreshNotifications = useCallback(async () => {
		// Usar la referencia para asegurar que tenemos el valor más actualizado
		const userId = currentUserIdRef.current || currentUserId;

		if (!userId) {
			console.log(
				"No currentUserId, skipping refresh. CurrentUserId:",
				currentUserId,
				"Ref:",
				currentUserIdRef.current,
			);
			return;
		}

		if (!session?.user?.accessToken) {
			console.log("No session token available, skipping refreshNotifications");
			return;
		}

		setLoading(true);
		setError(null);

		try {
			// Construir la URL correctamente - asegurarse de que el ID sea del tipo correcto
			const endpoint = NOTIFICATIONS_ENDPOINT(Number(userId));

			const response = await fetch(endpoint, {
				method: "GET",
				headers: {
					"Content-Type": "application/json",
					Accept: "application/json",
					Authorization: `Bearer ${session?.user?.accessToken}`,
				},
			});

			if (!response.ok) {
				throw new Error(`Error fetching notifications: ${response.status}`);
			}

			const rawData = await response.json();
			// Manejar diferentes estructuras de respuesta
			let notificationsArray = rawData;

			// Si data es un objeto con una propiedad que contiene el array
			if (
				rawData &&
				typeof rawData === "object" &&
				!Array.isArray(rawData) &&
				rawData.data
			) {
				notificationsArray = rawData.data;
			}

			// Verificar si es un array
			if (!Array.isArray(notificationsArray)) {
				setNotifications([]);
				setUnreadCount(0);
			} else {
				// Asegurarse de que cada notificación tenga el formato correcto
				const formattedNotifications = notificationsArray.map(
					(notification: any) => ({
						id: notification.id,
						message: notification.message || "",
						type: notification.type || "info",
						link: notification.link ?? null,
						read: Boolean(notification.read),
						userId: notification.userId,
						createdAt: notification.createdAt || new Date().toISOString(),
						updatedAt: notification.updatedAt || new Date().toISOString(),
					}),
				);

				formattedNotifications.sort(
					(x: Notification, y: Notification) =>
						Number(esPrioritaria(y)) - Number(esPrioritaria(x)),
				);
				setNotifications(formattedNotifications);
				setUnreadCount(
					formattedNotifications.filter((n: Notification) => !n.read).length,
				);

				// Detectar notificaciones nuevas desde el último poll (no en la
				// primera carga): cualquiera hace sonar/animar la campanita;
				// el sonido además requiere que sea del tipo "con mención".
				const previouslySeen = seenNotificationIdsRef.current;
				if (previouslySeen) {
					const newUnread = formattedNotifications.filter(
						(n: Notification) => !n.read && !previouslySeen.has(n.id),
					);
					if (newUnread.length > 0) {
						setIsRinging(true);
						if (ringTimeoutRef.current) clearTimeout(ringTimeoutRef.current);
						ringTimeoutRef.current = setTimeout(() => setIsRinging(false), 1600);

						if (newUnread.some((n) => suena(n.type)) && audioRef.current) {
							audioRef.current.currentTime = 0;
							// Sin un clic previo en la página el navegador lo bloquea; el toast queda igual.
							audioRef.current.play().catch(() => {});
						}
					}
				}
				// Menciones: cartel flotante que queda hasta cerrarlo o abrirlo. Las
				// que ya estaban sin leer al cargar la página van en un solo resumen.
				const menciones = formattedNotifications.filter(
					(n: Notification) =>
						!n.read && isMention(n.type) && !previouslySeen?.has(n.id),
				);
				const mencion = getCategory("nota");
				if (previouslySeen && menciones.length > 0 && menciones.length <= 3) {
					for (const m of menciones) {
						const origen = getOrigin(m.type);
						showNotificationToast({
							id: mentionToastId(m.id),
							icon: mencion.icon,
							iconClass: mencion.soft,
							title: origen ? `Te mencionaron · ${origen}` : "Te mencionaron",
							message: m.message,
							onOpen: () => {
								markNotificationAsRead(m.id);
								router.push(m.link ?? "/admin/notifications?categoria=menciones");
							},
						});
					}
				} else if (menciones.length > 0) {
					showNotificationToast({
						id: MENTIONS_SUMMARY_TOAST_ID,
						icon: mencion.icon,
						iconClass: mencion.soft,
						title: "Menciones sin leer",
						message: `Tenés ${menciones.length === 1 ? "1 mención" : `${menciones.length} menciones`} sin leer.`,
						onOpen: () => router.push("/admin/notifications?categoria=menciones"),
						// Al cargar la página es un recordatorio; en vivo (muchas juntas) queda fijo.
						duration: previouslySeen ? Number.POSITIVE_INFINITY : 10000,
					});
				}
				// Movimientos del SISFE: un cartel por cada uno que llega en vivo
				// (no los que ya estaban al cargar la página).
				const movimientosPj = previouslySeen
					? formattedNotifications.filter(
							(n: Notification) => !n.read && n.type === PJ_MOVIMIENTO && !previouslySeen.has(n.id),
						)
					: [];
				if (movimientosPj.length > 0) {
					const pj = getCategory(PJ_MOVIMIENTO);
					for (const m of movimientosPj.slice(0, 3)) {
						showNotificationToast({
							id: `pj-${m.id}`,
							icon: pj.icon,
							iconClass: pj.soft,
							title: m.message.startsWith("SISFE · Notificación")
								? "Notificación nueva en el SISFE"
								: "Movimiento nuevo en el SISFE",
							message: m.message.replace(/^SISFE( · Notificación)? — /, ""),
							onOpen: () => {
								markNotificationAsRead(m.id);
								router.push(m.link ?? "/admin/notifications?categoria=pj");
							},
						});
					}
					if (movimientosPj.length > 3) {
						showNotificationToast({
							id: "pj-resumen",
							icon: pj.icon,
							iconClass: pj.soft,
							title: "Movimientos nuevos en el SISFE",
							message: `Y ${movimientosPj.length - 3} más en otros expedientes.`,
							onOpen: () => router.push("/admin/notifications?categoria=pj"),
						});
					}
					window.dispatchEvent(new Event(PJ_MOVIMIENTO_EVENTO));
				}
				const urgentes = formattedNotifications.filter(
					(n: Notification) => esPrioritaria(n) && !previouslySeen?.has(n.id),
				);
				if (urgentes.length > 0) {
					const una = urgentes.length === 1 ? urgentes[0] : null;
					showNotificationToast({
						id: "avisos-prioritarios",
						icon: AlertTriangle,
						iconClass: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300",
						title: "Aviso prioritario",
						message: una ? una.message : `Tenés ${urgentes.length} avisos prioritarios sin leer.`,
						position: "top-center",
						// Abrirlo desde el cartel cuenta como leído: no vuelve a saltar.
						onOpen: () => {
							if (una) markNotificationAsRead(una.id);
							router.push(una?.link ?? "/admin/notifications");
						},
					});
				}
				seenNotificationIdsRef.current = new Set(
					formattedNotifications.map((n: Notification) => n.id),
				);
			}
		} catch (error) {
			console.error("Error fetching notifications:", error);
			setError("Error al cargar notificaciones");
			setNotifications([]); // Limpiar notificaciones en caso de error
		} finally {
			setLoading(false);
		}
	}, [currentUserId, session?.user?.accessToken]);

	const markNotificationAsRead = async (id: string | number) => {
		if (!session?.user?.accessToken) return;

		try {
			const endpoint = NOTIFICATIONS_READ_ENDPOINT(Number(id));
			const response = await fetch(endpoint, {
				method: "PATCH",
				headers: {
					"Content-Type": "application/json",
					Accept: "application/json",
					Authorization: `Bearer ${session?.user?.accessToken}`,
				},
			});

			if (!response.ok) {
				throw new Error(
					`Error marking notification as read: ${response.status}`,
				);
			}

			setNotifications((prev) =>
				prev.map((notification) =>
					notification.id.toString() === id.toString()
						? { ...notification, read: true }
						: notification,
				),
			);
			setUnreadCount((prev) => Math.max(0, prev - 1));
			toast.dismiss(mentionToastId(id));
		} catch (error) {
			console.error("Error marking notification as read:", error);
		}
	};

	// Efecto para cargar usuarios cuando la sesión esté disponible
	useEffect(() => {
		if (session?.user?.accessToken) {
			fetchUsers();
		}
	}, [session, fetchUsers]);

	// Efecto para cargar notificaciones cuando cambie el usuario actual o la sesión
	useEffect(() => {
		if (currentUserId && session?.user?.accessToken && isInitialized) {
			refreshNotifications();
		}
	}, [currentUserId, session, isInitialized, refreshNotifications]);

	// Forzar una actualización inicial después de un breve retraso
	useEffect(() => {
		if (isInitialized && currentUserIdRef.current) {
			const timer = setTimeout(() => {
				refreshNotifications();
			}, 1000);
			return () => clearTimeout(timer);
		}
	}, [isInitialized, refreshNotifications]);

	// Añadir un efecto para forzar una actualización periódica
	useEffect(() => {
		if (!isInitialized) return;

		const intervalId = setInterval(() => {
			console.log("Auto-refresh interval triggered");
			if (currentUserIdRef.current && session?.user?.accessToken) {
				refreshNotifications();
			}
		}, 30000); // Actualizar cada 30 segundos

		return () => clearInterval(intervalId);
	}, [session, isInitialized, refreshNotifications]);

	// El setInterval de arriba se frena en pestañas en segundo plano/minimizadas
	// (los navegadores limitan los timers para ahorrar recursos) — al volver a
	// la pestaña, revisamos altiro en vez de esperar a que el intervalo se
	// retome solo.
	useEffect(() => {
		if (!isInitialized) return;

		const handleVisibilityChange = () => {
			if (
				document.visibilityState === "visible" &&
				currentUserIdRef.current &&
				session?.user?.accessToken
			) {
				refreshNotifications();
			}
		};

		document.addEventListener("visibilitychange", handleVisibilityChange);
		return () =>
			document.removeEventListener("visibilitychange", handleVisibilityChange);
	}, [session, isInitialized, refreshNotifications]);

	// Obtener el ID del usuario de la sesión
	useEffect(() => {
		if (session?.user?.id && !currentUserIdRef.current) {
			handleSetCurrentUserId(session.user.id);
		}
	}, [session]);

	// Reemplazar el efecto que usa session?.user?.id con uno más flexible
	// Eliminar este efecto:
	// useEffect(() => {
	//   if (!currentUserIdRef.current && users.length === 0) {
	//     console.log("No users loaded yet, setting default userId to 1")
	//     handleSetCurrentUserId(1)
	//   }
	// }, [users])

	// Y reemplazarlo con este nuevo efecto que intenta obtener el ID del usuario de la sesión:
	useEffect(() => {
		// Solo ejecutar si no hay un ID de usuario establecido
		if (!currentUserIdRef.current && session?.user) {
			// Intentar obtener el ID del usuario de diferentes ubicaciones posibles en el objeto de sesión
			const userId = session?.user?.id;

			if (userId) {
				handleSetCurrentUserId(userId);
			} else {
				// Si no podemos encontrar el ID en la sesión, registramos el objeto de sesión para depuración
				console.log("Could not find user ID in session object:", session);
			}
		}
	}, [session]);

	// Audio precargado y "desbloqueado" con el primer gesto del usuario (Safari
	// exige un gesto por elemento; Chrome, uno por página).
	useEffect(() => {
		const audio = new Audio("/notificacion.mp3");
		audio.preload = "auto";
		audioRef.current = audio;
		const unlock = () => {
			window.removeEventListener("pointerdown", unlock);
			window.removeEventListener("keydown", unlock);
			if (!audio.paused) return; // already playing a notice: it is unlocked
			audio.muted = true;
			audio
				.play()
				.then(() => {
					audio.pause();
					audio.currentTime = 0;
				})
				.catch(() => {})
				.finally(() => {
					audio.muted = false;
				});
		};
		window.addEventListener("pointerdown", unlock);
		window.addEventListener("keydown", unlock);
		return () => {
			window.removeEventListener("pointerdown", unlock);
			window.removeEventListener("keydown", unlock);
			audioRef.current = null;
		};
	}, []);

	// Limpiar el timeout de la animación si el provider se desmonta a mitad de camino.
	useEffect(() => {
		return () => {
			if (ringTimeoutRef.current) clearTimeout(ringTimeoutRef.current);
		};
	}, []);

	return (
		<NotificationContext.Provider
			value={{
				notifications,
				users,
				unreadCount,
				loading,
				error,
				currentUserId,
				setCurrentUserId: handleSetCurrentUserId,
				refreshNotifications,
				markNotificationAsRead,
				isRinging,
			}}
		>
			{children}
		</NotificationContext.Provider>
	);
}

export function useNotifications() {
	const context = useContext(NotificationContext);
	if (context === undefined) {
		throw new Error(
			"useNotifications must be used within a NotificationProvider",
		);
	}
	return context;
}
