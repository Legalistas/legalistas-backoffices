"use client";

import {
	ChevronRight,
	ChevronsUpDown,
	LogOut,
	Settings,
	Ticket,
	UserCircle,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { signOut } from "next-auth/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarMenuSub,
	SidebarMenuSubButton,
	SidebarMenuSubItem,
	useSidebar,
} from "@/components/ui/sidebar";
import { MENU_SECTIONS } from "@/constant/menu";
import type { NavItem } from "@/types/navigation";

const SECCIONES_CERRADAS_KEY = "sidebar:secciones-cerradas";
// Desplegables de ítems con sub-ítems: { [nombre]: abierto }, recordados en este navegador.
const DESPLEGABLES_KEY = "sidebar:desplegables";

const leerDesplegables = (): Record<string, boolean> => {
	try {
		const guardados = JSON.parse(localStorage.getItem(DESPLEGABLES_KEY) ?? "{}");
		return guardados && typeof guardados === "object" && !Array.isArray(guardados) ? guardados : {};
	} catch {
		return {};
	}
};

export default function LayoutSidebar() {
	const pathname = usePathname();
	const { data: session } = useSession();
	const { state } = useSidebar();

	const userRole =
		session?.user?.role?.toLowerCase?.() ?? session?.user?.role;

	const hasAccess = useCallback(
		(roles?: string[]) => {
			if (!roles || roles.length === 0) return true;
			if (!userRole) return false;
			return roles.includes(userRole);
		},
		[userRole],
	);

	const userId = Number(session?.user?.id);
	const filteredSections = useMemo(() => {
		return MENU_SECTIONS.filter((section) => hasAccess(section.roles))
			.map((section) => ({
				...section,
				items: section.items.filter(
					(item) =>
						hasAccess(item.roles) && (!item.userIds || item.userIds.includes(userId)),
				),
			}))
			.filter((section) => section.items.length > 0);
	}, [hasAccess, userId]);

	const isActive = useCallback(
		(path: string) => path === pathname,
		[pathname],
	);

	const isCollapsed = state === "collapsed";

	// Secciones cerradas (por título), recordadas en este navegador.
	const [cerradas, setCerradas] = useState<string[]>([]);
	useEffect(() => {
		try {
			const guardadas = JSON.parse(localStorage.getItem(SECCIONES_CERRADAS_KEY) ?? "[]");
			if (Array.isArray(guardadas)) setCerradas(guardadas);
		} catch {
			// Valor roto: arrancan todas abiertas.
		}
	}, []);
	const guardarCerradas = useCallback((lista: string[]) => {
		setCerradas(lista);
		localStorage.setItem(SECCIONES_CERRADAS_KEY, JSON.stringify(lista));
	}, []);
	const alternarSeccion = (label: string, abierta: boolean) =>
		guardarCerradas(
			abierta ? cerradas.filter((l) => l !== label) : [...new Set([...cerradas, label])],
		);

	// Al navegar a una página, su sección se abre aunque estuviera cerrada
	// (después se puede volver a cerrar). Al cargar o recargar no: se respeta
	// lo guardado.
	const primeraCarga = useRef(true);
	// biome-ignore lint/correctness/useExhaustiveDependencies: solo al navegar.
	useEffect(() => {
		if (primeraCarga.current) {
			primeraCarga.current = false;
			return;
		}
		const actual = filteredSections.find((s) =>
			s.items.some(
				(i) => i.path === pathname || i.subItems?.some((sub) => sub.path === pathname),
			),
		);
		if (!actual) return;
		setCerradas((prev) => {
			if (!prev.includes(actual.label)) return prev;
			const lista = prev.filter((l) => l !== actual.label);
			localStorage.setItem(SECCIONES_CERRADAS_KEY, JSON.stringify(lista));
			return lista;
		});
	}, [pathname]);

	const userImage = session?.user?.image
		? session.user.image.startsWith("http")
			? session.user.image
			: `${process.env.NEXT_PUBLIC_BACKEND_URL}${session.user.image}`
		: null;

	return (
		<Sidebar collapsible="icon" variant="sidebar">
			<SidebarHeader className="h-14 flex items-center justify-center px-4">
				<Link
					href="/admin/dashboard"
					className="flex items-center justify-center"
				>
					{isCollapsed ? (
						<Image
							src="/images/logo/logo-icon.svg"
							alt="Legalistas"
							width={36}
							height={36}
							className="shrink-0 dark:brightness-0 dark:invert"
						/>
					) : (
						<Image
							src="/images/logo/logo-dark.svg"
							alt="Legalistas"
							width={170}
							height={48}
							loading="eager"
						/>
					)}
				</Link>
			</SidebarHeader>

			<SidebarContent className="px-2 group-data-[collapsible=icon]:items-center">
				{filteredSections.map((section) => (
					<Collapsible
						key={section.label}
						// Con el menú en íconos no hay títulos: todas las secciones a la vista.
						open={isCollapsed || !cerradas.includes(section.label)}
						onOpenChange={(abierta) => alternarSeccion(section.label, abierta)}
						className="group/seccion"
					>
						<SidebarGroup>
							<SidebarGroupLabel
								asChild
								className="uppercase text-[11px] font-semibold tracking-widest text-sidebar-foreground/40 px-3"
							>
								<CollapsibleTrigger className="w-full cursor-pointer transition-colors hover:text-sidebar-foreground/70">
									{section.label}
									<ChevronRight className="ml-auto size-3.5 transition-transform duration-200 group-data-[state=open]/seccion:rotate-90" />
								</CollapsibleTrigger>
							</SidebarGroupLabel>
							<CollapsibleContent>
								<SidebarGroupContent>
									<SidebarMenu>
										{section.items.map((nav) => (
											<NavMenuItem
												key={nav.name}
												nav={nav}
												isActive={isActive}
												hasAccess={hasAccess}
											/>
										))}
									</SidebarMenu>
								</SidebarGroupContent>
							</CollapsibleContent>
						</SidebarGroup>
					</Collapsible>
				))}
			</SidebarContent>

			<SidebarFooter>
				<SidebarMenu>
					<SidebarMenuItem>
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<SidebarMenuButton
									className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground group-data-[collapsible=icon]:justify-center! group-data-[collapsible=icon]:p-0!"
								>
									<Avatar className="size-8 rounded-lg shrink-0">
										{userImage ? (
											<AvatarImage
												src={userImage}
												alt={session?.user?.name || ""}
											/>
										) : null}
										<AvatarFallback className="rounded-lg bg-sidebar-primary text-sidebar-primary-foreground text-xs font-semibold">
											{session?.user?.name
												?.split(" ")
												.map((n) => n[0])
												.join("")
												.slice(0, 2)
												.toUpperCase() || "U"}
										</AvatarFallback>
									</Avatar>
									<div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
										<span className="truncate font-semibold text-sidebar-foreground">
											{session?.user?.name || "Usuario"}
										</span>
										<span className="truncate text-xs text-sidebar-foreground/60">
											{session?.user?.email || ""}
										</span>
									</div>
									<ChevronsUpDown className="ml-auto size-4 text-sidebar-foreground/40 group-data-[collapsible=icon]:hidden" />
								</SidebarMenuButton>
							</DropdownMenuTrigger>
							<DropdownMenuContent
								className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
								side="top"
								align="end"
								sideOffset={4}
							>
								<DropdownMenuLabel className="p-0 font-normal">
									<div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
										<Avatar className="size-8 rounded-lg">
											{userImage ? (
												<AvatarImage
													src={userImage}
													alt={session?.user?.name || ""}
												/>
											) : null}
											<AvatarFallback className="rounded-lg">
												{session?.user?.name
													?.split(" ")
													.map((n) => n[0])
													.join("")
													.slice(0, 2)
													.toUpperCase() || "U"}
											</AvatarFallback>
										</Avatar>
										<div className="grid flex-1 text-left text-sm leading-tight">
											<span className="truncate font-semibold">
												{session?.user?.name || "Usuario"}
											</span>
											<span className="truncate text-xs text-muted-foreground">
												{session?.user?.email || ""}
											</span>
										</div>
									</div>
								</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuItem asChild>
									<Link href="/admin/perfil" className="cursor-pointer">
										<UserCircle className="mr-2 size-4" />
										Mi perfil
									</Link>
								</DropdownMenuItem>
								<DropdownMenuItem asChild>
									<Link href="/admin/profile" className="cursor-pointer">
										<Settings className="mr-2 size-4" />
										Configuraci&oacute;n
									</Link>
								</DropdownMenuItem>
								<DropdownMenuItem>
									<Ticket className="mr-2 size-4" />
									Soporte t&eacute;cnico
								</DropdownMenuItem>
								<DropdownMenuSeparator />
								<DropdownMenuItem
									className="text-destructive focus:text-destructive cursor-pointer"
									onClick={() => signOut({ callbackUrl: "/signin" })}
								>
									<LogOut className="mr-2 size-4" />
									Cerrar sesi&oacute;n
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarFooter>
		</Sidebar>
	);
}

function NavMenuItem({
	nav,
	isActive,
	hasAccess,
}: {
	nav: NavItem;
	isActive: (path: string) => boolean;
	hasAccess: (roles?: string[]) => boolean;
}) {
	const Icon = nav.icon as React.ComponentType<{ className?: string }>;
	const hasSubItems = !!nav.subItems;
	const isSubActive = !!nav.subItems?.some((sub) => hasAccess(sub.roles) && isActive(sub.path));

	// Abierto o cerrado según lo último que eligió el usuario; si nunca lo
	// tocó, abierto cuando la página actual es uno de sus sub-ítems.
	const [abierto, setAbierto] = useState(isSubActive);
	// biome-ignore lint/correctness/useExhaustiveDependencies: solo al montar.
	useEffect(() => {
		if (!hasSubItems) return;
		const guardado = leerDesplegables()[nav.name];
		if (typeof guardado === "boolean") setAbierto(guardado);
	}, []);
	const alternar = (valor: boolean) => {
		setAbierto(valor);
		localStorage.setItem(
			DESPLEGABLES_KEY,
			JSON.stringify({ ...leerDesplegables(), [nav.name]: valor }),
		);
	};

	if (!hasSubItems) {
		return (
			<SidebarMenuItem>
				<SidebarMenuButton
					asChild
					isActive={isActive(nav.path || "")}
					tooltip={nav.name}
					className="cursor-pointer"
				>
					<Link href={nav.path || "#"} className="cursor-pointer">
						<Icon className="size-4" />
						<span>{nav.name}</span>
					</Link>
				</SidebarMenuButton>
			</SidebarMenuItem>
		);
	}

	const visibleSubItems = nav.subItems!.filter((sub) =>
		hasAccess(sub.roles),
	);
	if (visibleSubItems.length === 0) return null;

	return (
		<Collapsible asChild open={abierto} onOpenChange={alternar} className="group/collapsible">
			<SidebarMenuItem>
				<CollapsibleTrigger asChild>
					<SidebarMenuButton tooltip={nav.name} isActive={isSubActive} className="cursor-pointer">
						<Icon className="size-4" />
						<span>{nav.name}</span>
						<ChevronRight className="ml-auto size-4 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
					</SidebarMenuButton>
				</CollapsibleTrigger>
				<CollapsibleContent>
					<SidebarMenuSub>
						{visibleSubItems.map((subItem) => (
							<SidebarMenuSubItem key={subItem.name}>
								<SidebarMenuSubButton
									asChild
									isActive={isActive(subItem.path)}
									className="cursor-pointer"
								>
									<Link href={subItem.path} className="cursor-pointer">
										<span>{subItem.name}</span>
										{subItem.new && (
											<span className="ml-auto rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-medium text-white">
												new
											</span>
										)}
										{subItem.pro && (
											<span className="ml-auto rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-medium text-white">
												pro
											</span>
										)}
									</Link>
								</SidebarMenuSubButton>
							</SidebarMenuSubItem>
						))}
					</SidebarMenuSub>
				</CollapsibleContent>
			</SidebarMenuItem>
		</Collapsible>
	);
}
