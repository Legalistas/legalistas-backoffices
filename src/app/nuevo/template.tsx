import type React from "react";
import Transicion from "@/components/nuevo/Transicion";

export default function Template({ children }: { children: React.ReactNode }) {
	return <Transicion>{children}</Transicion>;
}
