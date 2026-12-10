import { describe, expect, test } from "bun:test";
import { dayGroup, getCategory, isMention, NOTIFICATION_CATEGORIES } from "./notification-categories";

describe("getCategory", () => {
	test("maps the types the backend writes", () => {
		expect(getCategory("nota").key).toBe("menciones");
		expect(getCategory("nota_crm_mencion").key).toBe("menciones");
		expect(getCategory("workspace_mencion").key).toBe("menciones");
		expect(getCategory("nota_crm").key).toBe("notas");
		expect(getCategory("case").key).toBe("casos");
		expect(getCategory("evento").key).toBe("eventos");
		expect(getCategory("plazo_hoy").key).toBe("eventos");
		expect(getCategory("cierre_reclamo").key).toBe("caja");
		expect(getCategory("sisfe_novedad").key).toBe("pj");
	});

	test("unknown types fall into otros", () => {
		expect(getCategory("algo_nuevo").key).toBe("otros");
		expect(isMention("crm")).toBe(false);
	});

	test("no type belongs to two categories", () => {
		const all = NOTIFICATION_CATEGORIES.flatMap((c) => c.types);
		expect(new Set(all).size).toBe(all.length);
	});
});

describe("dayGroup", () => {
	const now = new Date(2026, 11, 2, 9, 0);
	test("groups by calendar day, not by 24h windows", () => {
		expect(dayGroup(new Date(2026, 11, 2, 0, 5).toISOString(), now)).toBe("Hoy");
		expect(dayGroup(new Date(2026, 11, 1, 23, 50).toISOString(), now)).toBe("Ayer");
		expect(dayGroup(new Date(2026, 10, 27).toISOString(), now)).toBe("Últimos 7 días");
		expect(dayGroup(new Date(2026, 10, 25).toISOString(), now)).toBe("Anteriores");
	});
});
