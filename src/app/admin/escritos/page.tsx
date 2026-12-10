import { Suspense } from "react";
import EscritosPage from "@/components/escritos/EscritosPage";

// useSearchParams (?tab=plantillas) necesita Suspense.
export default function Page() {
	return (
		<Suspense>
			<EscritosPage />
		</Suspense>
	);
}
