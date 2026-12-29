import { NextResponse } from "next/server";
import { API_BASE_URL } from "@/constant/api-endpoints";

export const dynamic = "force-dynamic";

// ¿Responde el backend? Se pregunta desde el servidor: si a la persona se le corta
// internet, falla esta ruta (no el backend) y no se muestra el mantenimiento.
export async function GET() {
	let ok = false;
	try {
		const res = await fetch(API_BASE_URL, {
			cache: "no-store",
			signal: AbortSignal.timeout(8000),
		});
		// Con el backend apagado el proxy igual contesta (404/502): se mira que sea la API.
		ok = res.ok && (await res.text()).startsWith("APP NAME");
	} catch {}
	return NextResponse.json(
		{ ok },
		// Muchas pestañas preguntando = una sola consulta al backend cada 10 segundos.
		{ headers: { "Cache-Control": ok ? "public, s-maxage=10" : "no-store" } },
	);
}
