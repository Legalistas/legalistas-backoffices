import {
	AtSign,
	Calendar,
	Info,
	Landmark,
	ListTodo,
	type LucideIcon,
	Megaphone,
	Scale,
	SquareKanban,
	StickyNote,
	Wallet,
} from "lucide-react";

// Bell categories. `types` are the `type` values the backend writes
// (notification.create in each module); an unknown type falls into "otros".
// Class strings are literal so Tailwind picks them up.
export interface NotificationCategory {
	key: string;
	label: string;
	icon: LucideIcon;
	types: string[];
	/** Icon color. */
	text: string;
	/** Badge / icon bubble. */
	soft: string;
}

export const NOTIFICATION_CATEGORIES: NotificationCategory[] = [
	{
		key: "menciones",
		label: "Menciones",
		icon: AtSign,
		types: ["nota", "nota_crm_mencion", "workspace_mencion"],
		text: "text-rose-600 dark:text-rose-400",
		soft: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
	},
	{
		key: "notas",
		label: "Notas internas",
		icon: StickyNote,
		types: ["nota_crm", "workspace_comentario"],
		text: "text-sky-600 dark:text-sky-400",
		soft: "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300",
	},
	{
		key: "crm",
		label: "CRM",
		icon: SquareKanban,
		types: ["crm"],
		text: "text-purple-600 dark:text-purple-400",
		soft: "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300",
	},
	{
		key: "casos",
		label: "Casos",
		icon: Scale,
		types: ["case", "cases", "consulta", "LIQUIDATION"],
		text: "text-amber-600 dark:text-amber-400",
		soft: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
	},
	{
		key: "pj",
		label: "SISFE",
		icon: Landmark,
		// Movements of our files in the SISFE and the "not synced today" notice.
		types: ["sisfe_novedad", "sisfe_sin_sincronizar"],
		text: "text-orange-600 dark:text-orange-400",
		soft: "bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300",
	},
	{
		key: "eventos",
		label: "Eventos y plazos",
		icon: Calendar,
		types: ["evento", "events", "plazo", "plazo_aviso", "plazo_hoy"],
		text: "text-indigo-600 dark:text-indigo-400",
		soft: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300",
	},
	{
		key: "tareas",
		label: "Tareas",
		icon: ListTodo,
		types: ["workspace_asignacion", "workspace_equipo", "workspace_vence_hoy"],
		text: "text-teal-600 dark:text-teal-400",
		soft: "bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300",
	},
	{
		key: "caja",
		label: "Caja",
		icon: Wallet,
		types: ["caja", "cierre_reclamo"],
		text: "text-emerald-600 dark:text-emerald-400",
		soft: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
	},
	{
		key: "avisos",
		label: "Avisos",
		icon: Megaphone,
		// Sent by a teammate through the WhatsApp assistant (enviar_aviso).
		types: ["aviso"],
		text: "text-fuchsia-600 dark:text-fuchsia-400",
		soft: "bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-950/60 dark:text-fuchsia-300",
	},
	{
		key: "otros",
		label: "Otros",
		icon: Info,
		types: [],
		text: "text-slate-500 dark:text-slate-400",
		soft: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
	},
];

const OTROS = NOTIFICATION_CATEGORIES[NOTIFICATION_CATEGORIES.length - 1];

const BY_TYPE = new Map(
	NOTIFICATION_CATEGORIES.flatMap((c) => c.types.map((t) => [t, c] as const)),
);

export const getCategory = (type: string): NotificationCategory =>
	BY_TYPE.get(type) ?? OTROS;

export const isMention = (type: string) => getCategory(type).key === "menciones";

// Where a mention / note came from: the message alone doesn't always say it.
const ORIGEN: Record<string, string> = {
	nota: "Caso",
	nota_crm_mencion: "Lead",
	nota_crm: "Lead",
	workspace_mencion: "Tarea",
	workspace_comentario: "Tarea",
	cierre_reclamo: "Prioritaria",
};

export const getOrigin = (type: string): string | undefined => ORIGEN[type];

/** Inbox section for a date, by calendar day: Hoy / Ayer / Últimos 7 días / Anteriores. */
export const dayGroup = (iso: string, now = new Date()): string => {
	const startOfDay = (d: Date) =>
		new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
	// round, not floor: a DST change makes some days 23 or 25 hours long.
	const days = Math.round((startOfDay(now) - startOfDay(new Date(iso))) / 86_400_000);
	if (days <= 0) return "Hoy";
	if (days === 1) return "Ayer";
	if (days < 7) return "Últimos 7 días";
	return "Anteriores";
};
