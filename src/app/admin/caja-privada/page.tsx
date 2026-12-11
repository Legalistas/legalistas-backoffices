import { Suspense } from "react";
import CajaPage from "@/components/caja/CajaPage";

// Caja Agustín privada: la misma pantalla que la Caja Contable, contra
// /caja-privada. Solo entran Agustín, Jonatan y Santiago (lo valida el backend).
export default function Page() {
	return (
		<Suspense>
			<CajaPage ambito="PRIVADA" />
		</Suspense>
	);
}
