"use client";
import { AtSign, Bell, RefreshCcw, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDistanceToNow } from "@/utils/format";
import { useNotifications } from "../notification-provider";
import { getCategory, isMention } from "@/components/notifications/notification-categories";
import {
	MENTIONS_SUMMARY_TOAST_ID,
	mentionToastId,
} from "@/components/notifications/notification-toast";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dropdown } from "@/components/shared/Dropdown";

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

export default function NotificationDropdown() {
	const router = useRouter();
	const {
		unreadCount,
		refreshNotifications,
		notifications,
		loading,
		markNotificationAsRead,
		isRinging,
	} = useNotifications();
	const [isOpen, setIsOpen] = useState(false);
	const unreadMentions = notifications.filter(
		(n) => !n.read && isMention(n.type),
	).length;
	// Rose dot on the bell while a mention is pending; orange for the rest.
	const dot = unreadMentions > 0 ? "bg-rose-500" : "bg-orange-400";

	function toggleDropdown() {
		if (!isOpen) {
			// Opening the bell shows the mentions: their floating notices would only cover it.
			toast.dismiss(MENTIONS_SUMMARY_TOAST_ID);
			for (const n of notifications) {
				if (!n.read && isMention(n.type)) toast.dismiss(mentionToastId(n.id));
			}
		}
		setIsOpen(!isOpen);
	}

	function closeDropdown() {
		setIsOpen(false);
	}

	const handleClick = () => {
		toggleDropdown();
	};

	const handleNotificationClick = (notification: Notification) => {
		closeDropdown();
		if (!notification.read) {
			markNotificationAsRead(notification.id);
		}
		if (notification.link) {
			router.push(notification.link);
		} else {
			router.push("/admin/notifications");
		}
	};

	return (
		<div className="relative">
			<button
				className="relative dropdown-toggle flex items-center justify-center size-10 rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
				onClick={handleClick}
				aria-label={unreadCount > 0 ? `Notificaciones (${unreadCount} sin leer)` : "Notificaciones"}
			>
				{unreadCount > 0 && (
					<span
						className={`absolute right-0 top-0.5 z-10 h-2 w-2 rounded-full ${dot} flex`}
					>
						<span className={`absolute inline-flex w-full h-full ${dot} rounded-full opacity-75 animate-ping`}></span>
					</span>
				)}
				<Bell
					className={`w-5 h-5 origin-top ${
						isRinging
							? "animate-bell-ring"
							: unreadCount > 0
								? "animate-bell-idle"
								: ""
					}`}
				/>
			</button>
			<Dropdown
				isOpen={isOpen}
				onClose={closeDropdown}
				className="absolute -right-[240px] mt-[17px] z-9999 flex w-[320px] flex-col rounded-xl border border-border bg-card p-0 shadow-lg lg:right-0"
			>
				<div className="flex items-center justify-between px-4 py-3 border-b border-border">
					<h5 className="text-sm font-semibold text-foreground">
						Notificaciones{" "}
						{unreadCount > 0 && (
							<span className="text-xs font-normal text-muted-foreground">
								({unreadCount})
							</span>
						)}
					</h5>
					{unreadMentions > 0 && (
						<Link
							href="/admin/notifications?categoria=menciones"
							onClick={closeDropdown}
							className="ml-auto mr-2 inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-xs font-medium text-rose-800 hover:bg-rose-200 dark:bg-rose-950/60 dark:text-rose-300"
						>
							<AtSign className="h-3 w-3" aria-hidden />
							{unreadMentions} {unreadMentions === 1 ? "mención" : "menciones"}
						</Link>
					)}
					<div className="flex gap-1">
						<button
							className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
							onClick={() => refreshNotifications()}
							aria-label="Actualizar"
						>
							<RefreshCcw className="w-4 h-4" />
						</button>
						<button
							onClick={toggleDropdown}
							aria-label="Cerrar"
							className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
						>
							<X className="w-4 h-4" />
						</button>
					</div>
				</div>
				<ul className="flex flex-col max-h-[300px] overflow-y-auto">
					{/* Only the first load shows the spinner; background polls keep the list in place. */}
					{loading && notifications.length === 0 ? (
						<div className="flex justify-center py-6 text-sm text-muted-foreground">
							Cargando...
						</div>
					) : notifications.length === 0 ? (
						<div className="flex flex-col items-center justify-center py-6 text-center px-4">
							<Bell className="h-8 w-8 text-muted-foreground mb-2" />
							<p className="text-sm font-medium text-foreground">Sin notificaciones</p>
							<p className="text-xs text-muted-foreground">
								Aparecerán aquí cuando las recibas.
							</p>
						</div>
					) : (
						notifications.map((notification: Notification) => {
							const category = getCategory(notification.type);
							const Icon = category.icon;
							const unread = !notification.read;
							const highlight =
								unread && notification.type === "cierre_reclamo"
									? "bg-red-50 hover:bg-red-100 dark:bg-red-950/30 dark:hover:bg-red-950/50"
									: unread && isMention(notification.type)
										? "bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 dark:hover:bg-rose-950/50"
										: "hover:bg-muted";
							return (
								<li key={String(notification.id)}>
									<button
										type="button"
										onClick={() => handleNotificationClick(notification)}
										className={`w-full flex items-start gap-2.5 px-4 py-2.5 text-left border-b border-border last:border-b-0 transition-colors ${highlight}`}
									>
										<span
											className={`shrink-0 flex items-center justify-center w-8 h-8 rounded-full mt-0.5 ${category.soft}`}
											title={category.label}
										>
											<Icon className="h-4 w-4" aria-hidden />
										</span>
										<span className="flex-1 min-w-0">
											<span className={`block text-[10px] font-semibold uppercase tracking-wide ${category.text}`}>
												{category.label}
											</span>
											<p
												className={`text-xs leading-snug text-foreground text-left line-clamp-2 ${unread ? "font-medium" : ""}`}
											>
												{notification.message}
											</p>
											<span className="text-[11px] text-muted-foreground mt-0.5 block text-left">
												{formatDistanceToNow(
													new Date(notification.createdAt).getTime(),
												)}
											</span>
										</span>
										{unread && (
											<span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
										)}
									</button>
								</li>
							);
						})
					)}
				</ul>
				<div className="border-t border-border p-2">
					{notifications.length === 0 ? (
						<Button
							variant="default"
							size="sm"
							className="w-full"
							onClick={() => refreshNotifications()}
						>
							Actualizar
						</Button>
					) : (
						<Link
							href="/admin/notifications"
							className="block py-1.5 text-xs font-medium text-center text-primary hover:underline"
							onClick={closeDropdown}
						>
							Ver todas las notificaciones
						</Link>
					)}
				</div>
			</Dropdown>
		</div>
	);
}
