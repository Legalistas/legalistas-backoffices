"use client";

import { CheckCheck, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Notification } from "@/components/notification-provider";
import { useNotifications } from "@/components/notification-provider";
import { getCategory, getOrigin, isMention } from "@/components/notifications/notification-categories";
import { Button } from "@/components/ui/button";
import { formatDistanceToNow, formatLocalDateTime } from "@/utils/format";

interface NotificationCardProps {
	notification: Notification;
}

/** One inbox row: category icon, what/where, message, actions. */
export default function NotificationCard({
	notification,
}: NotificationCardProps) {
	const { markNotificationAsRead } = useNotifications();
	const [relativeDate, setRelativeDate] = useState<string>("");
	const [localDate, setLocalDate] = useState<string>("");

	useEffect(() => {
		try {
			setRelativeDate(formatDistanceToNow(notification.createdAt));
			setLocalDate(formatLocalDateTime(notification.createdAt));
		} catch (error) {
			console.error("Error formatting dates:", error);
			setRelativeDate("fecha desconocida");
			setLocalDate("fecha desconocida");
		}
	}, [notification.createdAt]);

	const handleMarkAsRead = () => {
		markNotificationAsRead(notification.id);
	};

	const unread = !notification.read;
	const priority = notification.type === "cierre_reclamo";
	const category = getCategory(notification.type);
	const Icon = category.icon;
	const origin = getOrigin(notification.type);
	// Unread mentions / priority notices stand out from the rest of the inbox.
	const rowTint = !unread
		? ""
		: priority
			? "bg-red-50/70 dark:bg-red-950/20"
			: isMention(notification.type)
				? "bg-rose-50/70 dark:bg-rose-950/20"
				: "bg-primary/[0.03]";

	return (
		<div className={`group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-muted/40 ${rowTint}`}>
			<span
				className={`relative mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full ${priority ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300" : category.soft}`}
			>
				<Icon className="size-5" aria-hidden />
				{unread && (
					<span
						className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-primary ring-2 ring-card"
						title="No leída"
					/>
				)}
			</span>

			<div className="min-w-0 flex-1">
				<div className="flex items-baseline justify-between gap-3">
					<p className={`text-xs font-semibold ${priority ? "text-red-700 dark:text-red-300" : category.text}`}>
						{category.label}
						{origin && <span className="font-normal text-muted-foreground"> · {origin}</span>}
					</p>
					<span className="shrink-0 text-xs text-muted-foreground" title={localDate}>
						{relativeDate}
					</span>
				</div>
				{notification.link ? (
					<Link
						href={notification.link}
						onClick={() => unread && handleMarkAsRead()}
						className={`mt-0.5 block text-sm whitespace-pre-wrap wrap-break-word hover:underline ${unread ? "font-medium text-foreground" : "text-muted-foreground"}`}
					>
						{notification.message}
					</Link>
				) : (
					<p
						className={`mt-0.5 text-sm whitespace-pre-wrap wrap-break-word ${unread ? "font-medium text-foreground" : "text-muted-foreground"}`}
					>
						{notification.message}
					</p>
				)}
			</div>

			<div className="flex shrink-0 items-center gap-1">
				{notification.link && (
					<Button asChild variant="ghost" size="icon-sm" title="Abrir">
						<Link
							href={notification.link}
							onClick={() => unread && handleMarkAsRead()}
							aria-label="Abrir"
						>
							<ExternalLink aria-hidden />
						</Link>
					</Button>
				)}
				{unread && (
					<Button
						variant="ghost"
						size="icon-sm"
						onClick={handleMarkAsRead}
						title="Marcar como leída"
						aria-label="Marcar como leída"
					>
						<CheckCheck aria-hidden />
					</Button>
				)}
			</div>
		</div>
	);
}
