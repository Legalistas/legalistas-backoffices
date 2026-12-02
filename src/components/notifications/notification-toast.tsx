"use client";

import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export const mentionToastId = (id: number | string) => `mencion-${id}`;
/** Id of the "N menciones sin leer" summary toast. */
export const MENTIONS_SUMMARY_TOAST_ID = "menciones";

interface NotificationToastOptions {
	id: string;
	icon: LucideIcon;
	/** Icon bubble colors (a category's `soft`). */
	iconClass: string;
	title: string;
	message: string;
	onOpen: () => void;
	duration?: number;
	position?: "top-right" | "top-center";
}

/** Floating notice with the backoffice's own card + buttons (sonner's default looked foreign). */
export const showNotificationToast = ({
	id,
	icon: Icon,
	iconClass,
	title,
	message,
	onOpen,
	duration = Number.POSITIVE_INFINITY,
	position = "top-right",
}: NotificationToastOptions) =>
	toast.custom(
		() => (
			<div className="flex w-[356px] gap-3 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-lg">
				<span
					className={`flex size-10 shrink-0 items-center justify-center rounded-full ${iconClass}`}
				>
					<Icon className="size-5" aria-hidden />
				</span>
				<div className="min-w-0 flex-1">
					<p className="text-sm font-semibold">{title}</p>
					<p className="mt-0.5 line-clamp-3 text-sm text-muted-foreground">{message}</p>
					<div className="mt-3 flex gap-2">
						<Button
							size="sm"
							onClick={() => {
								toast.dismiss(id);
								onOpen();
							}}
						>
							Ver
						</Button>
						<Button size="sm" variant="ghost" onClick={() => toast.dismiss(id)}>
							Cerrar
						</Button>
					</div>
				</div>
			</div>
		),
		{ id, duration, position },
	);
