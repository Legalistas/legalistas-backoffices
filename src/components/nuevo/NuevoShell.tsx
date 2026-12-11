"use client";

/**
 * Shell del rediseño (ruta /nuevo). Vive aparte del backoffice actual:
 * no reutiliza ni modifica Sidebar/Header de /admin, solo lee MENU_SECTIONS
 * para mostrar los mismos accesos filtrados por rol.
 */
import { ChevronDown, LogOut, Menu, Plus, Scale, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import type React from "react";
import { isValidElement, useCallback, useEffect, useMemo, useState } from "react";
import {
	CommandDialog,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from "@/components/ui/command";
import { CampanaDemo, CampanaReal } from "@/components/nuevo/Campana";
import { AREAS, AreaProvider, areaDeRol, areaInfo, useArea } from "@/components/nuevo/areas";
import { DemoProvider, TONES, WhatsAppIcon, toDemo } from "@/components/nuevo/ui";
import "./nuevo-toasts.css";
import "./nuevo-selects.css";
import { MENU_SECTIONS } from "@/constant/menu";
import { cn } from "@/lib/utils";
import type { NavItem } from "@/types/navigation";

function NavIcon({ icon, className }: { icon: NavItem["icon"]; className?: string }) {
	if (!icon) return null;
	if (isValidElement(icon)) return icon;
	const Icon = icon as React.ComponentType<{ className?: string }>;
	return <Icon className={className} />;
}

const QUICK_ACTIONS = [
	{ label: "Nuevo caso", path: "/admin/legal-cases" },
	{ label: "Nuevo cliente", path: "/admin/customers" },
	{ label: "Nueva tarea", path: "/admin/workspace" },
	{ label: "Agendar evento", path: "/admin/calendar" },
];

function useMenu(demo = false) {
	const { data: session } = useSession();
	const { area } = useArea();
	const userRole = session?.user?.role?.toLowerCase?.() ?? session?.user?.role;
	const hasAccess = useCallback(
		(roles?: string[]) => {
			if (!roles || roles.length === 0) return true;
			// En la demo, el menú es el que vería alguien del área elegida en "Ver como".
			const rol = demo ? areaInfo(area).rolDemo : userRole;
			return !!rol && roles.includes(rol);
		},
		[userRole, demo, area],
	);
	const userId = Number(session?.user?.id);
	return useMemo(
		() =>
			MENU_SECTIONS.filter((s) => hasAccess(s.roles))
				.map((s) => ({
					...s,
					items: s.items
						// userIds: ítems solo para personas puntuales (Caja Agustín privada), también en la demo.
						.filter((i) => hasAccess(i.roles) && (!i.userIds || i.userIds.includes(userId)))
						.map((i) => ({ ...i, subItems: i.subItems?.filter((si) => hasAccess(si.roles)) })),
				}))
				.filter((s) => s.items.length > 0),
		[hasAccess, userId],
	);
}

function SidebarNav({ onNavigate, demo }: { onNavigate?: () => void; demo?: boolean }) {
	const sections = useMenu(demo);
	const pathname = usePathname();
	const [closed, setClosed] = useState<Record<string, boolean>>({});

	return (
		<nav aria-label="Menú principal" className="flex flex-col gap-5">
			{sections.map((section) => {
				const isClosed = closed[section.label];
				return (
					<div key={section.label} className="flex flex-col gap-0.5">
						<button
							type="button"
							onClick={() => setClosed((c) => ({ ...c, [section.label]: !c[section.label] }))}
							className="flex items-center justify-between rounded-md px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#7FA6B3] hover:text-white"
							aria-expanded={!isClosed}
						>
							{section.label}
							<ChevronDown className={cn("size-3.5 transition-transform", isClosed && "-rotate-90")} />
						</button>
						{!isClosed &&
							section.items.map((item) => {
								const target = toDemo(item.path ?? item.subItems?.[0]?.path ?? "#", !!demo);
								const home = target === "/diseno" || target === "/nuevo" || target === "/admin/dashboard";
								const active =
									pathname === target ||
									(!home && pathname.startsWith(`${target}/`)) ||
									item.subItems?.some((s) => toDemo(s.path, !!demo) === pathname);
								return (
									<Link
										key={item.name}
										href={target}
										onClick={onNavigate}
										className={cn(
											"group relative flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-all duration-200",
											active
												? "font-semibold text-white"
												: "text-[#C9DDE4] hover:translate-x-0.5 hover:bg-white/10 hover:text-white",
										)}
									>
										{active && (
											<motion.span
												layoutId="nav-activo"
												className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#09A4B5] to-[#0B8F9E] shadow-lg shadow-[#09A4B5]/30"
												transition={{ type: "spring", stiffness: 380, damping: 32 }}
											/>
										)}
										{item.path === "/admin/whatsapp" ? (
											<WhatsAppIcon className="relative size-[18px] shrink-0 transition-transform duration-200 group-hover:scale-110" />
										) : (
											<NavIcon icon={item.icon} className="relative size-[18px] shrink-0 transition-transform duration-200 group-hover:scale-110" />
										)}
										<span className="relative truncate">{item.name}</span>
									</Link>
								);
							})}
					</div>
				);
			})}
		</nav>
	);
}

function CommandPalette({ open, setOpen, demo }: { open: boolean; setOpen: (v: boolean) => void; demo?: boolean }) {
	const sections = useMenu(demo);
	const router = useRouter();
	const go = (path: string) => {
		setOpen(false);
		router.push(toDemo(path, !!demo));
	};
	return (
		<CommandDialog
			open={open}
			onOpenChange={setOpen}
			title="Buscar"
			description="Buscá una pantalla o una acción"
		>
			<CommandInput placeholder="¿A dónde querés ir? Escribí casos, caja, WhatsApp…" />
			<CommandList>
				<CommandEmpty>No encontramos nada con ese nombre.</CommandEmpty>
				<CommandGroup heading="Acciones rápidas">
					{QUICK_ACTIONS.map((a) => (
						<CommandItem key={a.label} onSelect={() => go(a.path)}>
							<Plus />
							{a.label}
						</CommandItem>
					))}
				</CommandGroup>
				{sections.map((s) => (
					<CommandGroup key={s.label} heading={s.label}>
						{s.items.flatMap((item) => {
							const rows = item.path
								? [
										<CommandItem key={item.path} onSelect={() => go(item.path as string)}>
											<NavIcon icon={item.icon} />
											{item.name}
										</CommandItem>,
									]
								: [];
							for (const sub of item.subItems ?? []) {
								rows.push(
									<CommandItem key={sub.path} onSelect={() => go(sub.path)}>
										<NavIcon icon={item.icon} />
										{item.name} · {sub.name}
									</CommandItem>,
								);
							}
							return rows;
						})}
					</CommandGroup>
				))}
			</CommandList>
		</CommandDialog>
	);
}

export default function NuevoShell({ children, demo = false }: { children: React.ReactNode; demo?: boolean }) {
	const { data: session } = useSession();
	const rol = session?.user?.role?.toLowerCase?.() ?? session?.user?.role;
	return (
		<AreaProvider fija={demo ? undefined : areaDeRol(rol)}>
			<ShellInterno demo={demo}>{children}</ShellInterno>
		</AreaProvider>
	);
}

/** "Ver como": en la demo, elegir el área para ver su panel, su menú y su carpeta. */
function VerComo() {
	const { area, setArea } = useArea();
	const [open, setOpen] = useState(false);
	const info = areaInfo(area);
	return (
		<div className="relative">
			<button
				type="button"
				aria-expanded={open}
				onClick={() => setOpen((o) => !o)}
				className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300"
			>
				<span className={cn("size-2.5 rounded-full", TONES[info.tone].dot)} />
				<span className="hidden text-slate-500 md:inline">Ver como</span>
				<motion.span key={area} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
					{info.label}
				</motion.span>
				<ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
			</button>
			<AnimatePresence>
				{open && (
					<motion.ul
						initial={{ opacity: 0, scale: 0.95, y: -6 }}
						animate={{ opacity: 1, scale: 1, y: 0 }}
						exit={{ opacity: 0, scale: 0.95, y: -6 }}
						transition={{ type: "spring", stiffness: 450, damping: 30 }}
						style={{ originY: 0 }}
						className="absolute left-0 top-12 z-50 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl"
					>
						{AREAS.map((a, i) => (
							<motion.li key={a.key} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}>
								<button
									type="button"
									onClick={() => {
										setArea(a.key);
										setOpen(false);
									}}
									className={cn(
										"flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm transition",
										a.key === area ? "bg-[#E6F5F7] font-semibold text-[#065F69]" : "text-slate-700 hover:bg-slate-50",
									)}
								>
									<span className={cn("size-2.5 rounded-full", TONES[a.tone].dot)} />
									<span className="flex flex-1 flex-col leading-tight">
										{a.label}
										<span className="text-xs font-normal text-slate-500">{a.puesto}</span>
									</span>
								</button>
							</motion.li>
						))}
					</motion.ul>
				)}
			</AnimatePresence>
		</div>
	);
}

function ShellInterno({ children, demo = false }: { children: React.ReactNode; demo?: boolean }) {
	const { data: session } = useSession();
	const { area } = useArea();
	const [searchOpen, setSearchOpen] = useState(false);
	const [drawerOpen, setDrawerOpen] = useState(false);
	const [newOpen, setNewOpen] = useState(false);
	const router = useRouter();

	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
				e.preventDefault();
				setSearchOpen((o) => !o);
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, []);

	const name = demo ? "Usuario demo" : (session?.user?.name ?? "");
	const initials = name
		.split(" ")
		.filter(Boolean)
		.slice(0, 2)
		.map((p) => p[0]?.toUpperCase())
		.join("");
	const roleLabel = demo ? areaInfo(area).puesto : (session?.user?.roleDetails?.name ?? "");

	const sidebarBody = (onNavigate?: () => void) => (
		<div className="flex h-full flex-col gap-5 px-3 py-5">
			<Link href={demo ? "/diseno" : "/nuevo"} onClick={onNavigate} className="flex items-center gap-2.5 px-2">
				<span className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2CD3E3] to-[#07808E] text-white shadow-lg shadow-[#09A4B5]/30">
					<Scale className="size-5" />
				</span>
				<span className="flex flex-col leading-tight">
					<span className="text-base font-bold text-white">Legalistas</span>
					<span className="text-xs text-[#7FA6B3]">Backoffice</span>
				</span>
			</Link>
			<div className="min-h-0 flex-1 overflow-y-auto pr-1">
				<SidebarNav onNavigate={onNavigate} demo={demo} />
			</div>
			<div className="flex items-center gap-3 rounded-2xl bg-white/5 p-2.5 ring-1 ring-white/10">
				<Link
					href={toDemo("/admin/perfil", demo)}
					onClick={onNavigate}
					aria-label="Abrir mi carpeta"
					className="group flex min-w-0 flex-1 items-center gap-3 rounded-xl"
				>
					<span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-rose-400 text-sm font-bold text-[#10293A] transition group-hover:scale-110">
						{initials || "·"}
					</span>
					<span className="flex min-w-0 flex-1 flex-col leading-tight">
						<span className="truncate text-sm font-semibold text-white">{name}</span>
						<span className="truncate text-xs text-[#7FA6B3] group-hover:text-[#BDEFF4]">Mi carpeta · {roleLabel}</span>
					</span>
				</Link>
				{!demo && (
				<button
					type="button"
					aria-label="Cerrar sesión"
					onClick={() => signOut({ callbackUrl: "/signin" })}
					className="flex size-9 items-center justify-center rounded-lg text-[#7FA6B3] hover:bg-white/10 hover:text-white"
				>
					<LogOut className="size-4" />
				</button>
				)}
			</div>
		</div>
	);

	return (
		<DemoProvider value={demo}>
		<div data-nuevo="" className="flex min-h-screen bg-[#EEF3F6] bg-[radial-gradient(ellipse_at_top_right,rgba(9,164,181,0.10),transparent_55%)] font-sans text-slate-900">
			{/* Sidebar escritorio */}
			<aside className="sticky top-0 hidden h-screen w-64 shrink-0 bg-[#0E2733] lg:block">
				{sidebarBody()}
			</aside>

			{/* Drawer móvil */}
			{drawerOpen && (
				<div className="fixed inset-0 z-40 lg:hidden">
					<button
						type="button"
						aria-label="Cerrar menú"
						className="absolute inset-0 bg-slate-900/40"
						onClick={() => setDrawerOpen(false)}
					/>
					<aside className="absolute inset-y-0 left-0 w-72 bg-[#0E2733] shadow-xl">
						<button
							type="button"
							aria-label="Cerrar menú"
							onClick={() => setDrawerOpen(false)}
							className="absolute right-3 top-5 flex size-9 items-center justify-center rounded-lg text-[#7FA6B3] hover:bg-white/10 hover:text-white"
						>
							<X className="size-5" />
						</button>
						{sidebarBody(() => setDrawerOpen(false))}
					</aside>
				</div>
			)}

			<div className="flex min-w-0 flex-1 flex-col">
				{demo && (
					<div className="bg-amber-50 px-4 py-2 text-center text-sm text-amber-900 md:px-6 2xl:px-10">
						Vista previa del rediseño con datos de ejemplo. Los accesos del menú llevan al backoffice real, que pide iniciar sesión.
					</div>
				)}
				<header className="sticky top-0 z-30 flex items-center gap-3 border-b border-white/60 bg-white/70 px-4 py-3 backdrop-blur-xl md:px-6 2xl:px-10">
					<button
						type="button"
						aria-label="Abrir menú"
						onClick={() => setDrawerOpen(true)}
						className="flex size-11 items-center justify-center rounded-lg border border-slate-200 text-slate-700 lg:hidden"
					>
						<Menu className="size-5" />
					</button>
					<button
						type="button"
						onClick={() => setSearchOpen(true)}
						className="flex h-11 max-w-xl flex-1 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 text-left text-sm text-slate-500 transition-colors hover:border-slate-300 hover:bg-white"
					>
						<Search className="size-[18px]" />
						<span className="flex-1 truncate">Buscar pantallas y acciones…</span>
						<kbd className="hidden rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-xs font-semibold text-slate-600 sm:inline">
							⌘K
						</kbd>
					</button>
					{demo && <VerComo />}
					<div className="ml-auto">{demo ? <CampanaDemo /> : <CampanaReal />}</div>
					<div className="relative">
						<button
							type="button"
							onClick={() => setNewOpen((o) => !o)}
							aria-expanded={newOpen}
							className="flex h-11 items-center gap-2 rounded-xl bg-gradient-to-br from-[#09A4B5] to-[#07707C] px-4 text-sm font-semibold text-white shadow-lg shadow-[#09A4B5]/30 transition hover:-translate-y-0.5 hover:shadow-xl"
						>
							<Plus className="size-[18px]" />
							<span className="hidden sm:inline">Nuevo</span>
						</button>
						{newOpen && (
							<div className="absolute right-0 top-12 z-40 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
								{QUICK_ACTIONS.map((a) => (
									<button
										type="button"
										key={a.label}
										onClick={() => {
											setNewOpen(false);
											router.push(toDemo(a.path, demo));
										}}
										className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50"
									>
										<Plus className="size-4 text-[#07808E]" />
										{a.label}
									</button>
								))}
							</div>
						)}
					</div>
					<Link
						href="/admin/dashboard"
						className="hidden h-11 items-center rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-600 hover:bg-slate-50 md:flex"
					>
						Volver al panel actual
					</Link>
				</header>

				<main className="mx-auto w-full min-w-0 max-w-[1760px] flex-1 px-4 py-6 md:px-6 md:py-7 2xl:px-10">{children}</main>
			</div>

			<CommandPalette open={searchOpen} setOpen={setSearchOpen} demo={demo} />
		</div>
		</DemoProvider>
	);
}
