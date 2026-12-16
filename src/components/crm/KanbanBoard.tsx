"use client";

import {
	DragDropContext,
	Draggable,
	Droppable,
	type DropResult,
} from "@hello-pangea/dnd";
import {
	Archive,
	Briefcase,
	CalendarCheck,
	CalendarClock,
	Clock,
	Download,
	FileText,
	Handshake,
	KanbanSquare,
	List,
	Mail,
	MessageSquare,
	Plus,
	Send,
	SquareKanban,
	Trophy,
	XCircle,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { CrmFilters } from "@/components/crm/CrmFilters";
import LeadCard from "@/components/crm/LeadCard";
import LeadFormDialog from "@/components/crm/LeadFormDialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
	LAWYERS_ENDPOINT,
	LEADS_ENDPOINT,
	SELLERS_ENDPOINT,
	USERS_ENDPOINT,
} from "@/constant/api-endpoints";
import { CRM_COLUMNS, type LostReasonValue } from "@/constant/crm";
import { Role } from "@/constant/user";
import { servicesType } from "@/lib/constant";
import { sendStageEmail } from "@/lib/send-stage-email";
import { moveLeadFolderOnColumnChange } from "@/lib/storage-move";
import type { Lead } from "@/types/crm";
import Can from "../auth/Can";
import { exportLeadsExcel } from "./exportLeadsExcel";
import KanbanList from "./KanbanList";
import LostReasonDialog from "./LostReasonDialog";
import { EMBUDO_FILTROS } from "./embudo";

/** Columna "Perdida" — el backend valida el motivo con este mismo id. */
const LOST_COLUMN_ID = 10;

const columnConfig: Record<string, { bg: string; color: string; borderColor: string; icon: typeof FileText }> = {
	"1": { bg: "bg-sky-50", color: "text-sky-700", borderColor: "border-sky-200", icon: MessageSquare },
	"2": { bg: "bg-amber-50", color: "text-amber-700", borderColor: "border-amber-200", icon: CalendarClock },
	"3": { bg: "bg-orange-50", color: "text-orange-700", borderColor: "border-orange-200", icon: CalendarCheck },
	"4": { bg: "bg-blue-50", color: "text-blue-700", borderColor: "border-blue-200", icon: Briefcase },
	"12": { bg: "bg-rose-50", color: "text-rose-700", borderColor: "border-rose-200", icon: Mail },
	"5": { bg: "bg-purple-50", color: "text-purple-700", borderColor: "border-purple-200", icon: Clock },
	"13": { bg: "bg-teal-50", color: "text-teal-700", borderColor: "border-teal-200", icon: Send },
	"6": { bg: "bg-indigo-50", color: "text-indigo-700", borderColor: "border-indigo-200", icon: Handshake },
	"8": { bg: "bg-cyan-50", color: "text-cyan-700", borderColor: "border-cyan-200", icon: FileText },
	"9": { bg: "bg-green-50", color: "text-green-700", borderColor: "border-green-200", icon: Trophy },
	"10": { bg: "bg-red-50", color: "text-red-700", borderColor: "border-red-200", icon: XCircle },
	"11": { bg: "bg-gray-50", color: "text-gray-600", borderColor: "border-gray-200", icon: Archive },
};

const defaultColumnConfig = { bg: "bg-gray-50", color: "text-gray-600", borderColor: "border-gray-200", icon: KanbanSquare };

type LawyerType = {
	id: string;
	value: string;
	label: string;
};

function getColumnIdFromStatus(status: string): number {
	switch (status) {
		case "IN_PROGRESS": return 1;
		case "WON": return 2;
		case "LOST": return 3;
		default: return 1;
	}
}

function getServiceLabel(serviceId: number) {
	const service = servicesType.find((s) => s.value === serviceId);
	return service ? service.label : "Servicio desconocido";
}

// Representantes internas que ciertas personas pueden ver al apretar "Ver todas",
// además de sus propios leads (userId -> internalLawyerId que puede ver).
// Julieta Zeballos (5) ve a Ana Suppo (5820) y Victoria Costamagna (5821).
const REPS_VISIBLES: Record<number, number[]> = {
	5: [5820, 5821],
};

export default function KanbanBoard() {
	const { data: session } = useSession();
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const [leads, setLeads] = useState<Lead[]>([]);
	const [isFormOpen, setIsFormOpen] = useState(false);
	const [currentLead, setCurrentLead] = useState<Lead | null>(null);
	// Lead arrastrado a "Perdida" esperando que se elija el motivo.
	const [pendingLoss, setPendingLoss] = useState<Lead | null>(null);
	const scrollContainerRef = useRef<HTMLDivElement>(null);
	const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

	// Filter states — inicializados desde la URL para que se mantengan
	// activos al navegar hacia atrás/adelante (o volver de un detalle de lead).
	const [searchQuery, setSearchQuery] = useState(searchParams.get("q") ?? "");
	const [selectedService, setSelectedService] = useState<number | undefined>(
		searchParams.get("service") ? Number(searchParams.get("service")) : undefined,
	);
	const [selectedResponsibleLawyer, setSelectedResponsibleLawyer] = useState<string[]>(
		searchParams.get("respLawyer")?.split(",").filter(Boolean) ?? [],
	);
	const [selectedInternalLawyer, setSelectedInternalLawyer] = useState<string[]>(
		searchParams.get("intLawyer")?.split(",").filter(Boolean) ?? [],
	);
	const [dateFrom, setDateFrom] = useState(searchParams.get("from") ?? "");
	const [dateTo, setDateTo] = useState(searchParams.get("to") ?? "");
	// Nuevos filtros: etapa del embudo, canal de ingreso, provincia.
	const [selectedStage, setSelectedStage] = useState(searchParams.get("stage") ?? "");
	const [selectedChannel, setSelectedChannel] = useState(searchParams.get("channel") ?? "");
	const [selectedProvince, setSelectedProvince] = useState(searchParams.get("province") ?? "");
	// Orden de las tarjetas.
	const [sortBy, setSortBy] = useState(searchParams.get("sort") ?? "recent");

	// Monthly filter states - default to current month
	const [monthFilter, setMonthFilter] = useState(
		searchParams.get("month") ?? String(new Date().getMonth() + 1).padStart(2, "0"),
	);
	const [yearFilter, setYearFilter] = useState(
		searchParams.get("year") ?? String(new Date().getFullYear()),
	);

	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	// Lawyer options for filters
	const [_sellerTypes, setSellerTypes] = useState<LawyerType[]>([]);
	const [lawyerInternalTypes, setLawyerInternalTypes] = useState<LawyerType[]>([]);
	const [responsibleLawyerTypes, setResponsibleLawyerTypes] = useState<LawyerType[]>([]);
	const [_referentTypes, setReferentTypes] = useState<LawyerType[]>([]);

	const [view, setView] = useState<"kanban" | "list">("kanban");
	const [showAllLeads, setShowAllLeads] = useState(false);
	const [hideFinalColumns, setHideFinalColumns] = useState(true);

	// Check if current user has seller roles that can see all leads
	const canViewAllLeads = useMemo(() => {
		if (!session?.user?.role) return false;

		const sellerRoles = [
			Role.DIRECTORA_AREA_VENTAS,
			Role.DIRECTOR_GENERAL_CEO,
			Role.GERENTE_GENERAL_COO,
			Role.COORDINADOR_VENTAS,
			Role.GERENTE_VENTAS,
			Role.EJECUTIVO_VENTAS,
			Role.REPRESENTANTE_VENTAS,
			Role.ANALISTA_VENTAS,
			Role.ASISTENTE_LEGAL,
			Role.COORDINADOR_LEGAL,
			Role.DIRECTOR_AREA_IT,
			Role.DIRECTORA_AREA_MARKETING,
			Role.DIRECTORA_AREA_CONTABLE,
		];

		return sellerRoles.some((role) => role === session.user.role);
	}, [session?.user?.role]);

	// Representantes internas extra que este usuario puede ver al "Ver todas".
	const repsExtra = REPS_VISIBLES[Number(session?.user?.id)];

	const canBypassDocumentationValidation = useMemo(() => {
		if (!session?.user?.role) return false;
		const sellerRoles = [
			Role.DIRECTORA_AREA_VENTAS,
			Role.COORDINADOR_VENTAS,
			Role.GERENTE_VENTAS,
			Role.EJECUTIVO_VENTAS,
			Role.REPRESENTANTE_VENTAS,
			Role.ANALISTA_VENTAS,
		];
		return sellerRoles.includes(session.user.role as Role);
	}, [session?.user?.role]);

	// Fetch leads from the backend with all filters as query params
	const fetchLeads = useCallback(async () => {
		setIsLoading(true);
		setError(null);

		try {
			const url = new URL(`${LEADS_ENDPOINT}`, window.location.origin);

			// Search filter
			if (searchQuery) {
				url.searchParams.append("search", searchQuery);
			}

			// Service filter
			if (selectedService !== undefined) {
				url.searchParams.append("servicesId", selectedService.toString());
			}

			// Responsible lawyer filter (multi-select)
			if (selectedResponsibleLawyer.length > 0) {
				selectedResponsibleLawyer.forEach((id) => {
					url.searchParams.append("responsibleLawyerId", id);
				});
			}

			// Internal lawyer filter (multi-select)
			if (selectedInternalLawyer.length > 0) {
				selectedInternalLawyer.forEach((id) => {
					url.searchParams.append("internalLawyerId", id);
				});
			}

			// Date range takes priority over month/year
			if (dateFrom || dateTo) {
				if (dateFrom) url.searchParams.append("fromDate", dateFrom);
				if (dateTo) url.searchParams.append("toDate", dateTo);
			} else if (monthFilter && yearFilter) {
				url.searchParams.append("month", monthFilter);
				url.searchParams.append("year", yearFilter);
			}

			// Etapa del embudo
			if (selectedStage) {
				url.searchParams.append("columnId", selectedStage);
			}

			// Canal de ingreso
			if (selectedChannel) {
				url.searchParams.append("sourceChannelId", selectedChannel);
			}

			// Provincia
			if (selectedProvince) {
				url.searchParams.append("stateId", selectedProvince);
			}

			const response = await fetch(url.toString(), {
				method: "GET",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${session?.user?.accessToken}`,
				},
			});

			if (!response.ok) {
				throw new Error(`Error: ${response.status} ${response.statusText}`);
			}

			const result = await response.json();
			const data = result.data || result;

			// Apply user-based filtering if showAllLeads is false
			let filteredData = data;
			const userId = Number(session?.user?.id);
			const propios = (item: any) =>
				item.sellerId === userId ||
				item.internalLawyerId === userId ||
				item.responsibleLawyerId === userId ||
				item.referentId === userId;
			if (repsExtra) {
				// Supervisor acotado (ej. Julieta): sus propios leads y, al "Ver
				// todas", también los de las representantes internas asignadas.
				filteredData = data.filter((item: any) =>
					propios(item) || (showAllLeads && repsExtra.includes(item.internalLawyerId)),
				);
			} else if (!showAllLeads || !canViewAllLeads) {
				filteredData = data.filter(propios);
			}

			// Map leads. Se spreadea `item` entero: rearmar el objeto campo por
			// campo perdía provincia/ciudad, lesión, fecha de accidente, ART,
			// seguro y referente — la tarjeta mostraba la dirección del cliente
			// en vez de la provincia del lead, y editar desde el kanban los
			// borraba (el formulario los cargaba vacíos y los mandaba en null).
			const mappedLeads = filteredData.map((item: any) => ({
				...item,
				id: item.id.toString(),
				name: item.user?.name || "",
				company: item.user?.userAddresses?.[0]?.city || "",
				email: item.user?.email || "",
				phone: item.user?.userProfile?.phone || "",
				columnId: item.columnId || getColumnIdFromStatus(item.status),
				services: {
					values: item.servicesId,
					label: getServiceLabel(item.servicesId),
				},
			}));

			setLeads(mappedLeads);
		} catch (error) {
			console.error("Error fetching leads:", error);
			setError(
				error instanceof Error
					? error.message
					: "Error desconocido al cargar los leads",
			);
		} finally {
			setIsLoading(false);
		}
	}, [
		session?.user?.accessToken,
		session?.user?.id,
		searchQuery,
		selectedService,
		selectedResponsibleLawyer,
		selectedInternalLawyer,
		dateFrom,
		dateTo,
		selectedStage,
		selectedChannel,
		selectedProvince,
		monthFilter,
		yearFilter,
		showAllLeads,
		canViewAllLeads,
	]);

	// Debounced fetch when filters change
	useEffect(() => {
		if (!session?.user?.accessToken) return;

		if (searchTimeoutRef.current) {
			clearTimeout(searchTimeoutRef.current);
		}

		searchTimeoutRef.current = setTimeout(() => {
			fetchLeads();
		}, 400);

		return () => {
			if (searchTimeoutRef.current) {
				clearTimeout(searchTimeoutRef.current);
			}
		};
	}, [fetchLeads, session?.user?.accessToken]);

	// Sincroniza los filtros a la URL — así se mantienen activos al navegar
	// hacia atrás/adelante o al volver de ver el detalle de un lead.
	useEffect(() => {
		const params = new URLSearchParams();
		if (searchQuery) params.set("q", searchQuery);
		if (selectedService !== undefined) params.set("service", String(selectedService));
		if (selectedResponsibleLawyer.length > 0) params.set("respLawyer", selectedResponsibleLawyer.join(","));
		if (selectedInternalLawyer.length > 0) params.set("intLawyer", selectedInternalLawyer.join(","));
		if (selectedStage) params.set("stage", selectedStage);
		if (selectedChannel) params.set("channel", selectedChannel);
		if (selectedProvince) params.set("province", selectedProvince);
		if (sortBy && sortBy !== "recent") params.set("sort", sortBy);
		if (dateFrom || dateTo) {
			if (dateFrom) params.set("from", dateFrom);
			if (dateTo) params.set("to", dateTo);
		} else {
			if (monthFilter) params.set("month", monthFilter);
			if (yearFilter) params.set("year", yearFilter);
		}
		const query = params.toString();
		sessionStorage.setItem(EMBUDO_FILTROS, query);
		router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
	}, [
		searchQuery,
		selectedService,
		selectedResponsibleLawyer,
		selectedInternalLawyer,
		dateFrom,
		dateTo,
		selectedStage,
		selectedChannel,
		selectedProvince,
		sortBy,
		monthFilter,
		yearFilter,
		pathname,
		router,
	]);

	// Fetch sellers
	useEffect(() => {
		const fetchSellers = async () => {
			try {
				// Sin limit el backend devuelve 10 (default de paginación).
				const response = await fetch(`${SELLERS_ENDPOINT}?limit=100000`, {
					method: "GET",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${session?.user?.accessToken}`,
					},
				});
				if (!response.ok) throw new Error("Error fetching sellers");
				const { data } = await response.json();

				const sellerRoles = [
					Role.DIRECTORA_AREA_VENTAS,
					Role.COORDINADOR_VENTAS,
					Role.GERENTE_VENTAS,
					Role.EJECUTIVO_VENTAS,
					Role.REPRESENTANTE_VENTAS,
					Role.ANALISTA_VENTAS,
				];

				const filteredSellers = data.filter((user: any) =>
					user.roleUser.some((ru: any) => sellerRoles.includes(ru.role.name)),
				);

				setSellerTypes(
					filteredSellers.map((user: any) => ({
						id: user.id.toString(),
						value: user.id.toString(),
						label: user.name,
					})),
				);
			} catch (error) {
				console.error("Error fetching sellers:", error);
				setSellerTypes([]);
			}
		};

		if (session?.user?.accessToken) fetchSellers();
	}, [session?.user?.accessToken]);

	// Fetch lawyers
	useEffect(() => {
		const fetchLawyers = async () => {
			try {
				const response = await fetch(`${LAWYERS_ENDPOINT}?limit=100000`, {
					method: "GET",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${session?.user?.accessToken}`,
					},
				});
				if (!response.ok) throw new Error("Error fetching lawyers");
				const { data } = await response.json();

				const responsibleLawyerRoles = [
					Role.DIRECTOR_GENERAL_CEO,
					Role.GERENTE_GENERAL_COO,
					Role.DIRECTORA_AREA_LEGAL,
					Role.COORDINADOR_LEGAL,
					Role.ABOGADO_REPRESENTANTE,
				];

				const filteredInternalLawyers = data.filter((user: any) =>
					user.roleUser.some(
						(ru: any) =>
							ru.role.name === Role.ASISTENTE_LEGAL ||
							ru.role.name === Role.GERENTE_GENERAL_COO ||
							ru.role.name === Role.DIRECTORA_AREA_LEGAL,
					),
				);

				setLawyerInternalTypes(
					filteredInternalLawyers.map((user: any) => ({
						id: user.id.toString(),
						value: user.id.toString(),
						label: user.name,
					})),
				);

				const filteredResponsibleLawyers = data.filter((user: any) =>
					user.roleUser.some((ru: any) =>
						responsibleLawyerRoles.includes(ru.role.name),
					),
				);

				setResponsibleLawyerTypes(
					filteredResponsibleLawyers.map((user: any) => ({
						id: user.id.toString(),
						value: user.id.toString(),
						label: user.name,
					})),
				);
			} catch (error) {
				console.error("Error fetching lawyers:", error);
			}
		};

		if (session?.user?.accessToken) fetchLawyers();
	}, [session?.user?.accessToken]);

	// Fetch referents
	useEffect(() => {
		const fetchReferents = async () => {
			try {
				const response = await fetch(`${USERS_ENDPOINT}?limit=100000`, {
					method: "GET",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${session?.user?.accessToken}`,
					},
				});
				if (!response.ok) throw new Error("Error fetching referents");
				const { data } = await response.json();

				const filteredReferents = data.filter((user: any) =>
					user.roleUser.some((ru: any) => ru.role.name === Role.REFERENTES),
				);

				setReferentTypes(
					filteredReferents.map((user: any) => ({
						id: user.id.toString(),
						value: user.id.toString(),
						label: user.name,
					})),
				);
			} catch (error) {
				console.error("Error fetching referents:", error);
			}
		};

		if (session?.user?.accessToken) fetchReferents();
	}, [session?.user?.accessToken]);

	const handleDragEnd = async (result: DropResult) => {
		const { destination, source, draggableId } = result;

		if (!destination) return;
		if (
			destination.droppableId === source.droppableId &&
			destination.index === source.index
		) return;

		const leadBeingDragged = leads.find(
			(lead) => lead.id.toString() === draggableId,
		);
		if (!leadBeingDragged) return;

		if (
			destination.droppableId === "9" &&
			!leadBeingDragged.documentationComplete &&
			!canBypassDocumentationValidation
		) {
			toast.error(
				"Esta oportunidad no puede marcarse como ganada porque falta documentación requerida.",
			);
			return;
		}

		// Perdida: el motivo es obligatorio, así que no se mueve nada hasta
		// que la vendedora lo elija. La tarjeta queda en su columna original
		// (no hacemos update optimista) y el commit lo dispara el modal.
		if (destination.droppableId === String(LOST_COLUMN_ID)) {
			setPendingLoss(leadBeingDragged);
			return;
		}

		let newStatus: "WON" | "LOST" | "IN_PROGRESS" = leadBeingDragged.status;
		if (destination.droppableId === "9") {
			newStatus = "WON";
		} else if (
			["1", "2", "3", "4", "5", "6", "8", "12", "13"].includes(destination.droppableId)
		) {
			newStatus = "IN_PROGRESS";
		}

		await commitColumnChange(
			leadBeingDragged,
			Number.parseInt(destination.droppableId, 10),
			newStatus,
		);
	};

	/**
	 * Mueve el lead de columna: update optimista, PATCH y efectos laterales
	 * (mail de etapa, carpeta MinIO, caso creado al ganar). Si el backend
	 * rechaza, revierte.
	 */
	const commitColumnChange = async (
		leadBeingDragged: Lead,
		newColumnId: number,
		newStatus: "WON" | "LOST" | "IN_PROGRESS",
		lostReason?: LostReasonValue,
		lostReasonNotes?: string,
	): Promise<boolean> => {
		const draggableId = leadBeingDragged.id.toString();
		const previousLeads = leads;
		setLeads(
			leads.map((lead) =>
				lead.id.toString() === draggableId
					? { ...lead, status: newStatus, columnId: newColumnId }
					: lead,
			),
		);

		try {
			const res = await fetch(`${LEADS_ENDPOINT}/${draggableId}/column`, {
				method: "PATCH",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${session?.user?.accessToken}`,
				},
				body: JSON.stringify({
					columnId: newColumnId,
					status: newStatus,
					userId: session?.user?.id,
					...(lostReason && { lostReason, lostReasonNotes }),
				}),
			});
			const payload = await res.json().catch(() => null);

			if (!res.ok) {
				setLeads(previousLeads);
				toast.error(
					payload?.message || payload?.error || "No se pudo mover la oportunidad",
				);
				return false;
			}

			// Enviar email de notificación (no bloquea el flujo)
			sendStageEmail({
				email: leadBeingDragged.email || leadBeingDragged.user?.email,
				leadName: leadBeingDragged.name || leadBeingDragged.user?.name,
				leadId: Number(leadBeingDragged.id),
				columnId: newColumnId,
				phoneNumber: leadBeingDragged.phone || leadBeingDragged.user?.userProfile?.phone,
				accessToken: session?.user?.accessToken,
			});

			// Mover la carpeta del lead en MinIO al nuevo prefix de etapa
			// (o a casos/documentacion/ si se marcó como Ganado).
			moveLeadFolderOnColumnChange({
				folderName: leadBeingDragged.folderName,
				fromColumnId: leadBeingDragged.columnId,
				toColumnId: newColumnId,
			});

			// Caso creado automáticamente al pasar a Ganado (backend hook).
			const createdCase = payload?.createdCase as
				| { id: number; title: string | null; wasCreated: boolean }
				| null
				| undefined;
			const skipReason = payload?.caseCreationSkipReason as string | null | undefined;

			if (createdCase?.wasCreated) {
				toast.success(`Caso #${createdCase.id} creado desde el CRM`, {
					action: {
						label: "Ver caso",
						onClick: () => router.push(`/admin/legal-cases/${createdCase.id}`),
					},
				});
			} else if (skipReason) {
				toast.warning(`Lead marcado como Ganado, pero el caso no se creó: ${skipReason}`);
			} else {
				toast.success("Etapa actualizada correctamente");
			}
			return true;
		} catch (error) {
			console.error("Error actualizando lead en backend:", error);
			setLeads(previousLeads);
			toast.error("Error de conexión al mover la oportunidad");
			return false;
		}
	};

	const handleConfirmLoss = async (
		reason: LostReasonValue,
		notes: string,
	) => {
		if (!pendingLoss) return;
		const ok = await commitColumnChange(
			pendingLoss,
			LOST_COLUMN_ID,
			"LOST",
			reason,
			notes,
		);
		// Si falló se deja el modal abierto para reintentar sin volver a
		// arrastrar la tarjeta.
		if (ok) setPendingLoss(null);
	};

	const handleAddLead = () => {
		setCurrentLead(null);
		setIsFormOpen(true);
	};

	const handleEditLead = (lead: Lead) => {
		setCurrentLead(lead);
		setIsFormOpen(true);
	};

	const handleDeleteLead = async (id: string) => {
		try {
			const response = await fetch(`${LEADS_ENDPOINT}/${id}`, {
				method: "DELETE",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${session?.user?.accessToken}`,
				},
			});
			if (!response.ok) throw new Error(`Error: ${response.status}`);
			await fetchLeads();
			toast.success("Lead eliminado correctamente");
		} catch (error) {
			console.error("Error deleting lead:", error);
			toast.error("Error al eliminar el lead");
		}
	};

	const handleClearFilters = () => {
		setSearchQuery("");
		setSelectedService(undefined);
		setSelectedResponsibleLawyer([]);
		setSelectedInternalLawyer([]);
		setDateFrom("");
		setDateTo("");
		setSelectedStage("");
		setSelectedChannel("");
		setSelectedProvince("");
		setMonthFilter(String(new Date().getMonth() + 1).padStart(2, "0"));
		setYearFilter(String(new Date().getFullYear()));
	};

	const handleChangeView = () => {
		setView(view === "kanban" ? "list" : "kanban");
	};

	const hasActiveFilters = Boolean(
		searchQuery ||
		selectedService !== undefined ||
		(selectedResponsibleLawyer && selectedResponsibleLawyer.length > 0) ||
		(selectedInternalLawyer && selectedInternalLawyer.length > 0) ||
		dateFrom ||
		dateTo ||
		selectedStage ||
		selectedChannel ||
		selectedProvince,
	);

	// Orden de las tarjetas — aplica a ambas vistas (kanban y lista).
	const sortedLeads = useMemo(() => {
		const getName = (lead: Lead) => (lead.user?.name || lead.name || "").toLowerCase();
		const getTime = (lead: Lead) => new Date(lead.createdAt).getTime();
		const sorted = [...leads];
		switch (sortBy) {
			case "oldest":
				return sorted.sort((a, b) => getTime(a) - getTime(b));
			case "name_asc":
				return sorted.sort((a, b) => getName(a).localeCompare(getName(b), "es"));
			case "name_desc":
				return sorted.sort((a, b) => getName(b).localeCompare(getName(a), "es"));
			default:
				return sorted.sort((a, b) => getTime(b) - getTime(a));
		}
	}, [leads, sortBy]);

	return (
		<div className="flex flex-col h-full">
			<div className="flex justify-between items-center mb-6">
				<h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
					<SquareKanban className="size-6" />
					Embudo
				</h2>
				<div className="flex items-center gap-4">
					{(canViewAllLeads || repsExtra) && (
						<div className="flex items-center gap-2">
							<Switch
								id="show-all-leads"
								checked={showAllLeads}
								onCheckedChange={(checked) => setShowAllLeads(checked === true)}
							/>
							<Label htmlFor="show-all-leads" className="text-sm cursor-pointer">
								Ver todas las oportunidades
							</Label>
						</div>
					)}
					<Can inverse>
						<div className="flex items-center gap-2">
							<Switch
								id="hide-final-columns"
								checked={hideFinalColumns}
								onCheckedChange={(checked) => setHideFinalColumns(checked === true)}
							/>
							<Label htmlFor="hide-final-columns" className="text-sm cursor-pointer">
								Ocultar columnas finales
							</Label>
						</div>
						<Button onClick={handleAddLead}>
							<Plus className="size-4 mr-1.5" />
							Nuevo Lead
						</Button>
					</Can>

					{/* Export */}
					<Button
						variant="outline"
						size="sm"
						className="gap-1.5"
						onClick={() => exportLeadsExcel(leads)}
						disabled={leads.length === 0}
					>
						<Download className="size-4" />
						Exportar
					</Button>

					{/* View toggle */}
					<Button
						variant="outline"
						size="icon"
						className="size-10"
						onClick={handleChangeView}
						aria-label="Toggle view"
					>
						{view === "kanban" ? (
							<List className="size-5" />
						) : (
							<KanbanSquare className="size-5" />
						)}
					</Button>
				</div>
			</div>

			{/* Filters */}
			<div className="mb-6">
				<CrmFilters
					searchTerm={searchQuery}
					setSearchTerm={setSearchQuery}
					selectedService={selectedService}
					setSelectedService={setSelectedService}
					selectedResponsibleLawyer={selectedResponsibleLawyer}
					setSelectedResponsibleLawyer={setSelectedResponsibleLawyer}
					selectedInternalLawyer={selectedInternalLawyer}
					setSelectedInternalLawyer={setSelectedInternalLawyer}
					dateFrom={dateFrom}
					setDateFrom={setDateFrom}
					dateTo={dateTo}
					setDateTo={setDateTo}
					monthFilter={monthFilter}
					setMonthFilter={setMonthFilter}
					yearFilter={yearFilter}
					setYearFilter={setYearFilter}
					selectedStage={selectedStage}
					setSelectedStage={setSelectedStage}
					selectedChannel={selectedChannel}
					setSelectedChannel={setSelectedChannel}
					selectedProvince={selectedProvince}
					setSelectedProvince={setSelectedProvince}
					sortBy={sortBy}
					setSortBy={setSortBy}
					hasActiveFilters={hasActiveFilters}
					handleClearFilters={handleClearFilters}
					responsibleLawyerTypes={responsibleLawyerTypes}
					lawyerInternalTypes={lawyerInternalTypes}
				/>
			</div>

			{isLoading && <KanbanSkeleton />}
			{error && (
				<div className="text-red-500 dark:text-red-400 text-center py-4 text-sm">Error: {error}</div>
			)}

			{view === "kanban" ? (
				<DragDropContext onDragEnd={handleDragEnd}>
					<div className="relative flex-1">
						<div
							ref={scrollContainerRef}
							className="flex gap-4 pb-4 overflow-x-auto h-[calc(100vh-280px)] [&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar-track]:bg-gray-100 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-gray-400"
						>
							{CRM_COLUMNS.filter((column) => {
								const columnIdNum = Number.parseInt(column.id, 10);
								if (
									hideFinalColumns &&
									(columnIdNum === 9 || columnIdNum === 10 || columnIdNum === 11)
								) {
									return false;
								}
								return true;
							}).map((column) => {
								const columnLeads = sortedLeads.filter((lead) => {
									const columnIdNum = Number.parseInt(column.id, 10);

									if (
										hideFinalColumns &&
										(columnIdNum === 9 || columnIdNum === 10 || columnIdNum === 11)
									) return false;

									if ((columnIdNum >= 1 && columnIdNum <= 8) || columnIdNum === 12 || columnIdNum === 13) {
										return lead.status === "IN_PROGRESS" && lead.columnId === columnIdNum;
									} else if (columnIdNum === 9) {
										return lead.status === "WON";
									} else if (columnIdNum === 10) {
										return lead.status === "LOST";
									} else if (columnIdNum === 11) {
										return lead.columnId === columnIdNum;
									}
									return false;
								});

								const colConfig = columnConfig[column.id] ?? defaultColumnConfig;
								const ColIcon = colConfig.icon;

								return (
									<div
										key={column.id}
										className="bg-white dark:bg-gray-800/30 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 h-full w-72 shrink-0 flex flex-col"
									>
										<div className={`p-3 border-b rounded-t-lg ${colConfig.bg} ${colConfig.borderColor} dark:bg-gray-800/50 dark:border-gray-700`}>
											<div className="flex justify-between items-center">
												<div className="flex items-center gap-2">
													<ColIcon className={`h-4 w-4 ${colConfig.color}`} />
													<h3 className={`font-semibold text-sm ${colConfig.color}`}>
														{column.title}
													</h3>
												</div>
												<span className={`bg-white/70 dark:bg-black/20 ${colConfig.color} rounded-full px-2.5 py-0.5 text-xs font-semibold`}>
													{columnLeads.length}
												</span>
											</div>
										</div>
										<Droppable droppableId={column.id}>
											{(provided, snapshot) => (
												<div
													{...provided.droppableProps}
													ref={provided.innerRef}
													className={`flex-1 overflow-y-auto p-3 space-y-2 transition-colors [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-gray-400 dark:[&::-webkit-scrollbar-thumb]:bg-gray-600 ${snapshot.isDraggingOver
														? "bg-gray-50 dark:bg-gray-700/20"
														: ""
														}`}
												>
													{columnLeads.map((lead, index) => (
														<Draggable
															key={lead.id.toString()}
															draggableId={lead.id.toString()}
															index={index}
														>
															{(provided) => (
																<div
																	ref={provided.innerRef}
																	{...provided.draggableProps}
																	{...provided.dragHandleProps}
																>
																	<LeadCard
																		lead={lead}
																		onEdit={() => handleEditLead(lead)}
																		onDelete={() =>
																			handleDeleteLead(lead.id.toString())
																		}
																	/>
																</div>
															)}
														</Draggable>
													))}
													{provided.placeholder}

													{columnLeads.length === 0 && (
														<div className="flex flex-col items-center justify-center py-8 text-gray-400">
															<ColIcon className="h-8 w-8 mb-2 opacity-50" />
															<p className="text-xs">Sin leads</p>
														</div>
													)}
												</div>
											)}
										</Droppable>
									</div>
								);
							})}
						</div>
					</div>
				</DragDropContext>
			) : (
				<KanbanList
					leads={sortedLeads}
					onEditLead={handleEditLead}
					onDeleteLead={handleDeleteLead}
					hideFinalColumns={hideFinalColumns}
					onHideFinalColumnsChange={setHideFinalColumns}
				/>
			)}

			<LeadFormDialog
				open={isFormOpen}
				onOpenChange={setIsFormOpen}
				lead={currentLead}
			/>

			<LostReasonDialog
				open={pendingLoss !== null}
				leadName={pendingLoss?.name || pendingLoss?.user?.name}
				onCancel={() => setPendingLoss(null)}
				onConfirm={handleConfirmLoss}
			/>
		</div>
	);
}

// --- Skeleton para el Kanban ---

function KanbanSkeleton() {
	return (
		<div className="flex gap-4 pb-4 overflow-hidden h-[calc(100vh-280px)]">
			{Array.from({ length: 8 }).map((_, colIdx) => (
				<div
					key={colIdx}
					className="bg-white dark:bg-gray-800/30 rounded-lg border border-gray-200 dark:border-gray-700 h-full w-75 shrink-0 flex flex-col"
				>
					<div className="p-3 border-b border-gray-200 dark:border-gray-700">
						<div className="flex justify-between items-center">
							<div className="flex items-center gap-2">
								<Skeleton className="h-8 w-8 rounded-md" />
								<Skeleton className="h-4 w-20" />
							</div>
							<Skeleton className="h-5 w-7 rounded-full" />
						</div>
					</div>
					<div className="flex-1 p-3 space-y-2">
						{Array.from({ length: 2 + (colIdx % 3) }).map((_, cardIdx) => (
							<div
								key={cardIdx}
								className="rounded-lg border border-gray-200 dark:border-gray-700 p-3 space-y-2"
							>
								<div className="flex items-center gap-2">
									<Skeleton className="h-8 w-8 rounded-full shrink-0" />
									<div className="space-y-1 flex-1">
										<Skeleton className="h-4 w-3/4" />
										<Skeleton className="h-3 w-1/2" />
									</div>
								</div>
								<Skeleton className="h-5 w-24 rounded-full" />
								<div className="flex justify-between items-center">
									<Skeleton className="h-3 w-16" />
									<Skeleton className="h-6 w-6 rounded" />
								</div>
							</div>
						))}
					</div>
				</div>
			))}
		</div>
	);
}
