// Totals of the Marketing table ("Total anual" column of the spec v2): not
// every row adds up. A month without a figure is null, not 0, so it does not
// pull averages down or count as the last month loaded.

export type Serie = (number | null)[];

const cargados = (vs: Serie) => vs.filter((v): v is number => v !== null);

export const total = (vs: Serie) => cargados(vs).reduce((t, v) => t + v, 0);

/** Followers: the last month loaded. */
export const ultimo = (vs: Serie) => cargados(vs).at(-1) ?? null;

/** Average of the months loaded, rounded to `decimales`. */
export const promedio = (vs: Serie, decimales = 2) => {
	const c = cargados(vs);
	if (!c.length) return null;
	const f = 10 ** decimales;
	return Math.round((total(c) / c.length) * f) / f;
};

/** Month by month sum of several rows; null only where none has a figure. */
export const sumar = (...series: Serie[]): Serie =>
	series[0].map((_, i) =>
		series.some((s) => s[i] !== null)
			? series.reduce((t, s) => t + (s[i] ?? 0), 0)
			: null,
	);

/** a / b as a percentage each month, and the total recalculated with the totals. */
export const porcentaje = (a: Serie, b: Serie) => ({
	monthlyValues: a.map((v, i) => (b[i] ? ((v ?? 0) / (b[i] as number)) * 100 : null)),
	accumulated: total(b) ? (total(a) / total(b)) * 100 : null,
});
