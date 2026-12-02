"use client";

import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface NotificationFiltersProps {
	filterType: string;
	setFilterType: (value: string) => void;
	sortType: string;
	setSortType: (value: string) => void;
	searchQuery: string;
	setSearchQuery: (value: string) => void;
}

/** Toolbar on top of the inbox: search, read state, order. */
export default function NotificationFilters({
	filterType,
	setFilterType,
	sortType,
	setSortType,
	searchQuery,
	setSearchQuery,
}: NotificationFiltersProps) {
	return (
		<div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
			<div className="relative min-w-48 flex-1">
				<Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
				<Input
					placeholder="Buscar notificaciones..."
					aria-label="Buscar notificaciones"
					defaultValue={searchQuery}
					onChange={(e) => setSearchQuery(e.target.value)}
					className="pl-9"
				/>
			</div>
			<Tabs value={filterType} onValueChange={setFilterType}>
				<TabsList>
					<TabsTrigger value="all">Todas</TabsTrigger>
					<TabsTrigger value="unread">No leídas</TabsTrigger>
					<TabsTrigger value="read">Leídas</TabsTrigger>
				</TabsList>
			</Tabs>
			<Select value={sortType} onValueChange={setSortType}>
				<SelectTrigger className="w-40" aria-label="Orden">
					<SelectValue />
				</SelectTrigger>
				<SelectContent>
					<SelectItem value="newest">Más recientes</SelectItem>
					<SelectItem value="oldest">Más antiguas</SelectItem>
				</SelectContent>
			</Select>
		</div>
	);
}
