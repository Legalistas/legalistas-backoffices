// The funnel's last filters (month or date range, stage, etc.), kept for the tab so
// "Volver" from an opportunity lands on them instead of the current month (Ventas, 04/12/2026).
export const EMBUDO_FILTROS = "crm-embudo-filtros";

export const urlDelEmbudo = () => {
	const q = typeof window === "undefined" ? "" : (sessionStorage.getItem(EMBUDO_FILTROS) ?? "");
	return q ? `/admin/crm?${q}` : "/admin/crm";
};
