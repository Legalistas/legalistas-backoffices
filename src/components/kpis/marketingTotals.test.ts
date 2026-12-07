import { describe, expect, test } from "bun:test";
import { porcentaje, promedio, sumar, ultimo } from "./marketingTotals";

describe("totales de la tabla de Marketing", () => {
	test("seguidores: el último mes cargado, no la suma", () => {
		expect(ultimo([1000, null, 1200, null])).toBe(1200);
		expect(ultimo([null, null])).toBeNull();
	});

	test("promedio: solo los meses cargados", () => {
		expect(promedio([10, null, 20, null])).toBe(15);
		expect(promedio([12.4, 12.5, 12.5], 1)).toBe(12.5);
		expect(promedio([null])).toBeNull();
	});

	test("sumar: null solo si ninguna fila tiene dato ese mes", () => {
		expect(sumar([1, null, null], [2, 3, null])).toEqual([3, 3, null]);
	});

	test("porcentaje: mes a mes y el total recalculado con los totales", () => {
		const r = porcentaje([5, 10, null], [10, 40, 0]);
		expect(r.monthlyValues).toEqual([50, 25, null]);
		// (5 + 10) / (10 + 40), no el promedio de 50 % y 25 %.
		expect(r.accumulated).toBe(30);
		expect(porcentaje([null], [null]).accumulated).toBeNull();
	});
});
