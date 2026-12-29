// Sitio cerrado por la migración a PostgreSQL. Para reabrirlo: MANTENIMIENTO=false en Vercel + redeploy.
// En desarrollo está abierto, salvo MANTENIMIENTO=true.
export const EN_MANTENIMIENTO = process.env.MANTENIMIENTO
	? process.env.MANTENIMIENTO === "true"
	: process.env.NODE_ENV === "production";
