"use client";

import { useSession } from "next-auth/react";
import { useState } from "react";
import { Can } from "@/components/auth/Can";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AgendasPanel from "@/components/whatsapp/AgendasPanel";
import type { AreaCampanas } from "@/components/whatsapp/agendas-api";
import CampanasPanel from "@/components/whatsapp/CampanasPanel";
import { CAMPANAS, CAMPANAS_LEGALES, CAMPANAS_VENTAS } from "@/constant/menu";
import { cn } from "@/lib/utils";

/** Each area has its own contacts, agendas and campaigns (11/12/2026). */
const AREAS: { valor: AreaCampanas; texto: string; roles: string[] }[] = [
	{ valor: "ventas", texto: "Ventas", roles: CAMPANAS_VENTAS },
	{ valor: "legales", texto: "Legales", roles: CAMPANAS_LEGALES },
];

export default function AgendasWhatsappPage() {
	const { data: session } = useSession();
	const rol = session?.user?.role?.toLowerCase?.() ?? "";
	const areas = AREAS.filter((a) => a.roles.map((r) => r.toLowerCase()).includes(rol));
	const [areaElegida, setArea] = useState<AreaCampanas | null>(null);
	const area = areas.find((a) => a.valor === areaElegida)?.valor ?? areas[0]?.valor ?? "ventas";
	const [tab, setTab] = useState("agendas");
	const [campanaAbierta, setCampanaAbierta] = useState<number | null>(null);

	return (
		<Can
			role={CAMPANAS}
			fallback={
				<div className="flex min-h-[60vh] flex-col items-center justify-center gap-2 text-center">
					<p className="text-sm font-medium text-foreground">Sin acceso</p>
					<p className="max-w-md text-xs text-muted-foreground">
						Las agendas y campañas de WhatsApp son para dirección, Ventas, Marketing y Legales (directora y asistente).
					</p>
				</div>
			}
		>
			<div className="space-y-4 p-4 sm:p-6">
				<div>
					<h1 className="text-xl font-semibold text-foreground">Agendas y campañas</h1>
					<p className="text-sm text-muted-foreground">
						Armá agendas de contactos y mandales una plantilla de WhatsApp aprobada. Ventas y Legales tienen
						cada una sus contactos, agendas y campañas.
					</p>
				</div>
				{areas.length > 1 && (
					<div role="tablist" aria-label="Área" className="flex gap-1 border-b border-border">
						{areas.map((a) => (
							<button
								key={a.valor}
								type="button"
								role="tab"
								aria-selected={area === a.valor}
								onClick={() => {
									if (area === a.valor) return;
									setArea(a.valor);
									setCampanaAbierta(null);
								}}
								className={cn(
									"-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors",
									area === a.valor
										? "border-primary text-foreground"
										: "border-transparent text-muted-foreground hover:text-foreground",
								)}
							>
								{a.texto}
							</button>
						))}
					</div>
				)}
				<Tabs value={tab} onValueChange={setTab}>
					<TabsList>
						<TabsTrigger value="agendas">Agendas</TabsTrigger>
						<TabsTrigger value="campanas">Campañas</TabsTrigger>
					</TabsList>
					<TabsContent value="agendas" className="mt-4">
						<AgendasPanel
							key={area}
							area={area}
							onCampanaLanzada={(id) => {
								setCampanaAbierta(id);
								setTab("campanas");
							}}
						/>
					</TabsContent>
					<TabsContent value="campanas" className="mt-4">
						<CampanasPanel key={area} area={area} abierta={campanaAbierta} onAbrir={setCampanaAbierta} />
					</TabsContent>
				</Tabs>
			</div>
		</Can>
	);
}
