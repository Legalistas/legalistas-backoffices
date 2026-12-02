"use client";

import { Bell } from "lucide-react";
import type { Notification } from "@/components/notification-provider";
import {
	getCategory,
	NOTIFICATION_CATEGORIES,
} from "@/components/notifications/notification-categories";
import { Button } from "@/components/ui/button";

interface NotificationStatsProps {
	notifications: Notification[];
	/** "all" or a category key. */
	category: string;
	onCategoryChange: (category: string) => void;
}

/** Category filter: one button per category with its unread count (same look as the other backoffice filters). */
export default function NotificationStats({
	notifications,
	category,
	onCategoryChange,
}: NotificationStatsProps) {
	const counts = new Map<string, { total: number; unread: number }>();
	for (const n of notifications) {
		const key = getCategory(n.type).key;
		const c = counts.get(key) ?? { total: 0, unread: 0 };
		c.total++;
		if (!n.read) c.unread++;
		counts.set(key, c);
	}

	const chips = [
		{
			key: "all",
			label: "Todas",
			icon: Bell,
			text: "text-muted-foreground",
			total: notifications.length,
			unread: notifications.filter((n) => !n.read).length,
		},
		// Empty categories stay hidden, except mentions: always one click away.
		...NOTIFICATION_CATEGORIES.map((c) => ({
			...c,
			...(counts.get(c.key) ?? { total: 0, unread: 0 }),
		})).filter((c) => c.total > 0 || c.key === "menciones" || c.key === category),
	];

	return (
		<div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por categoría">
			{chips.map((c) => {
				const Icon = c.icon;
				const active = category === c.key;
				return (
					<Button
						key={c.key}
						size="sm"
						variant={active ? "default" : "outline"}
						aria-pressed={active}
						onClick={() => onCategoryChange(c.key)}
					>
						<Icon className={active ? "" : c.text} aria-hidden />
						{c.label}
						{c.unread > 0 ? (
							<span
								className={`ml-0.5 rounded-full px-1.5 text-xs font-semibold tabular-nums ${
									active
										? "bg-primary-foreground/20"
										: c.key === "menciones"
											? "bg-rose-500 text-white"
											: "bg-primary text-primary-foreground"
								}`}
								title={`${c.unread} sin leer de ${c.total}`}
							>
								{c.unread}
							</span>
						) : (
							<span className={`tabular-nums ${active ? "opacity-80" : "text-muted-foreground"}`}>
								{c.total}
							</span>
						)}
					</Button>
				);
			})}
		</div>
	);
}
