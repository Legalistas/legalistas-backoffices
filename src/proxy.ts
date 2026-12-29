import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { EN_MANTENIMIENTO } from "@/lib/mantenimiento";

export function proxy(request: NextRequest) {
	// Mantenimiento manual: no consulta al backend.
	// Los archivos (logo, manifest, service worker) pasan: la pantalla los necesita.
	if (
		EN_MANTENIMIENTO &&
		!/\.\w+$/.test(request.nextUrl.pathname)
	) {
		return NextResponse.rewrite(new URL("/mantenimiento", request.url), {
			status: 503,
		});
	}
	return NextResponse.next();
}

export const config = {
	matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
