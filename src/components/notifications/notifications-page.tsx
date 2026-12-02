"use client";

import { AlertTriangle, CheckCheck, Inbox, RefreshCw } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useNotifications } from "@/components/notification-provider";
import NotificationCard from "@/components/notifications/notification-card";
import { dayGroup, getCategory, isMention } from "@/components/notifications/notification-categories";
import NotificationFilters from "@/components/notifications/notification-filters";
import NotificationStats from "@/components/notifications/notification-stats";
import { Pagination } from "@/components/shared/Pagination";
import { Button } from "@/components/ui/button";

type FilterType = "all" | "unread" | "read";
type SortType = "newest" | "oldest";

const ITEMS_PER_PAGE = 20;

export default function NotificationsPage() {
	const {
		notifications,
		loading,
		error,
		refreshNotifications,
		markNotificationAsRead,
		currentUserId,
	} = useNotifications();
	const router = useRouter();
	const searchParams = useSearchParams();

	// The category lives in the URL (?categoria=menciones) so the bell and the
	// mention toast can link straight to it.
	const category = searchParams.get("categoria") ?? "all";
	const setCategory = (value: string) => {
		const params = new URLSearchParams(searchParams.toString());
		if (value === "all") params.delete("categoria");
		else params.set("categoria", value);
		const qs = params.toString();
		router.replace(qs ? `?${qs}` : "/admin/notifications", { scroll: false });
	};

	const [filterType, setFilterType] = useState<FilterType>("all");
	const [sortType, setSortType] = useState<SortType>("newest");
	const [searchQuery, setSearchQuery] = useState("");
	const [currentPage, setCurrentPage] = useState(1);

	const query = searchQuery.toLowerCase();
	const filteredNotifications = notifications
		.filter((n) =>
			filterType === "unread" ? !n.read : filterType === "read" ? n.read : true,
		)
		.filter((n) => category === "all" || getCategory(n.type).key === category)
		.filter((n) => !query || n.message.toLowerCase().includes(query))
		.sort((a, b) => {
			const dateA = new Date(a.createdAt).getTime();
			const dateB = new Date(b.createdAt).getTime();
			return sortType === "newest" ? dateB - dateA : dateA - dateB;
		});

	const totalItems = filteredNotifications.length;
	const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);
	const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
	const currentItems = filteredNotifications.slice(
		startIndex,
		startIndex + ITEMS_PER_PAGE,
	);

	const handlePageChange = (page: number) => {
		setCurrentPage(page);
		window.scrollTo({ top: 0, behavior: "smooth" });
	};

	const handleRefresh = () => {
		if (!currentUserId) return;
		refreshNotifications();
	};

	const handleMarkAllAsRead = () => {
		for (const n of filteredNotifications) {
			if (!n.read) markNotificationAsRead(n.id);
		}
	};

	// Back to page 1 whenever the filters change.
	useEffect(() => {
		setCurrentPage(1);
	}, [filterType, category, searchQuery, sortType]);

	if (error) {
		return (
			<div className="flex flex-col items-center justify-center py-16 text-center">
				<AlertTriangle className="h-16 w-16 text-red-500 mb-4" />
				<h2 className="text-2xl font-medium text-red-500 mb-2">
					Error al cargar notificaciones
				</h2>
				<p className="text-muted-foreground mb-6">{error}</p>
				<Button onClick={handleRefresh} disabled={!currentUserId}>
					<RefreshCw className="h-4 w-4 mr-2" />
					Intentar de nuevo
				</Button>
			</div>
		);
	}

	const unreadTotal = notifications.filter((n) => !n.read).length;
	const pendingMentions = notifications.filter(
		(n) => !n.read && isMention(n.type),
	).length;

	return (
		<div className="space-y-4">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div>
					<h1 className="text-2xl font-bold tracking-tight text-foreground">
						Notificaciones
					</h1>
					<p className="mt-0.5 text-sm text-muted-foreground">
						{unreadTotal === 0
							? "Estás al día."
							: `${unreadTotal} sin leer`}
						{pendingMentions > 0 && (
							<span className="font-medium text-rose-600 dark:text-rose-400">
								{" "}
								· {pendingMentions}{" "}
								{pendingMentions === 1 ? "mención pendiente" : "menciones pendientes"}
							</span>
						)}
					</p>
				</div>
				<div className="flex items-center gap-2">
					<Button
						onClick={handleRefresh}
						disabled={loading || !currentUserId}
						variant="outline"
						size="sm"
					>
						<RefreshCw className={loading ? "animate-spin" : ""} aria-hidden />
						Actualizar
					</Button>
					<Button
						onClick={handleMarkAllAsRead}
						variant="outline"
						size="sm"
						disabled={loading}
					>
						<CheckCheck aria-hidden />
						Marcar todas como leídas
					</Button>
				</div>
			</div>

			<NotificationStats
				notifications={notifications}
				category={category}
				onCategoryChange={setCategory}
			/>

			<div className="overflow-hidden rounded-xl border border-border bg-card">
				<NotificationFilters
					filterType={filterType}
					setFilterType={(value: string) => setFilterType(value as FilterType)}
					sortType={sortType}
					setSortType={(value: string) => setSortType(value as SortType)}
					searchQuery={searchQuery}
					setSearchQuery={setSearchQuery}
				/>

				{/* Only the first load shows the spinner; the 30s poll keeps the list in place. */}
				{loading && notifications.length === 0 ? (
					<div className="flex flex-col items-center justify-center py-16">
						<div className="mb-4 h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
						<p className="text-sm text-muted-foreground">Cargando notificaciones...</p>
					</div>
				) : currentItems.length === 0 ? (
					<div className="flex flex-col items-center justify-center px-4 py-16 text-center">
						<span className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted">
							<Inbox className="size-6 text-muted-foreground" aria-hidden />
						</span>
						<p className="font-medium text-foreground">No hay notificaciones</p>
						<p className="mt-0.5 text-sm text-muted-foreground">
							No se encontraron notificaciones con los filtros seleccionados.
						</p>
					</div>
				) : (
					<div>
						{currentItems.map((notification, i) => {
							const group = dayGroup(notification.createdAt);
							const newGroup =
								i === 0 || dayGroup(currentItems[i - 1].createdAt) !== group;
							return (
								<div key={notification.id}>
									{newGroup && (
										<p className="border-b border-border bg-muted/50 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
											{group}
										</p>
									)}
									<div className="border-b border-border last:border-b-0">
										<NotificationCard notification={notification} />
									</div>
								</div>
							);
						})}
					</div>
				)}
			</div>

			{totalPages > 1 && (
				<Pagination
					currentPage={currentPage}
					totalPages={totalPages}
					totalItems={totalItems}
					itemsPerPage={ITEMS_PER_PAGE}
					onPageChange={handlePageChange}
				/>
			)}
		</div>
	);
}
