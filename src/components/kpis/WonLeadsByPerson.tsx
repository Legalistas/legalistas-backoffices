"use client";

import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import { Download, Trophy } from "lucide-react";
import { useSession } from "next-auth/react";
import { useEffect, useMemo, useState } from "react";
import { BarChartCard } from "@/components/reports/sales";
import { Pagination } from "@/components/shared/Pagination";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { API_BASE_URL } from "@/constant/api-endpoints";

// "Oportunidades ganadas por persona" + "Ventas por vendedor" (requerimiento
// de Ventas, 02/12/2026): replaces the city detail and the old sales report.
// No date filter of its own: it follows the board's period.

interface Ganada {
	id: number;
	nombre: string;
	telefono: string;
	email: string;
	vendedor: string;
	servicio: string;
	abogadoInterno: string;
	abogadoRepresentante: string;
	fecha: string | null;
	provincia: string;
}

const COLUMNAS: { key: keyof Ganada; label: string }[] = [
	{ key: "nombre", label: "Nombre" },
	{ key: "telefono", label: "Teléfono" },
	{ key: "email", label: "Mail" },
	{ key: "vendedor", label: "Vendedor" },
	{ key: "servicio", label: "Servicio" },
	{ key: "abogadoInterno", label: "Abogado interno" },
	{ key: "abogadoRepresentante", label: "Abogado representante" },
	{ key: "fecha", label: "Fecha" },
	{ key: "provincia", label: "Provincia" },
];

const FILTROS = [
	{ key: "vendedor", label: "Vendedora", todos: "Todas las vendedoras" },
	{ key: "abogadoInterno", label: "Abogado interno", todos: "Todos los internos" },
	{ key: "abogadoRepresentante", label: "Abogado representante", todos: "Todos los representantes" },
	{ key: "provincia", label: "Provincia", todos: "Todas las provincias" },
] as const;
type FiltroKey = (typeof FILTROS)[number]["key"];

const POR_PAGINA = 20;
const TODOS = "__todos__";
const SIN_DATO = "Sin asignar";

const fechaAR = (iso: string | null) =>
	iso
		? new Date(iso).toLocaleDateString("es-AR", {
				timeZone: "America/Argentina/Buenos_Aires",
			})
		: "";

/** Value used to filter and to show in the selects (empty → "Sin asignar"). */
const valorDe = (g: Ganada, key: FiltroKey) => g[key] || SIN_DATO;

export default function WonLeadsByPerson({
	year,
	month,
}: {
	year: number;
	month?: number;
}) {
	const { data: session } = useSession();
	const [ganadas, setGanadas] = useState<Ganada[] | null>(null);
	const [vendedoras, setVendedoras] = useState<string[]>([]);
	const [filtros, setFiltros] = useState<Record<FiltroKey, string>>({
		vendedor: TODOS,
		abogadoInterno: TODOS,
		abogadoRepresentante: TODOS,
		provincia: TODOS,
	});
	const [pagina, setPagina] = useState(1);

	useEffect(() => {
		const token = session?.user?.accessToken;
		if (!token) return;
		let vigente = true;
		setGanadas(null);
		const qs = month ? `year=${year}&month=${month}` : `year=${year}`;
		fetch(`${API_BASE_URL}/kpis/sales/won-leads?${qs}`, {
			headers: { Authorization: `Bearer ${token}` },
		})
			.then((res) => (res.ok ? res.json() : null))
			.then((json) => {
				if (!vigente) return;
				setGanadas(json?.data?.ganadas ?? []);
				setVendedoras(json?.data?.vendedoras ?? []);
			})
			.catch(() => vigente && setGanadas([]));
		return () => {
			vigente = false;
		};
	}, [session?.user?.accessToken, year, month]);

	const opciones = useMemo(() => {
		const out = {} as Record<FiltroKey, string[]>;
		for (const f of FILTROS) {
			out[f.key] = [...new Set((ganadas ?? []).map((g) => valorDe(g, f.key)))].sort(
				(a, b) => a.localeCompare(b, "es"),
			);
		}
		return out;
	}, [ganadas]);

	const filtradas = useMemo(
		() =>
			(ganadas ?? []).filter((g) =>
				FILTROS.every((f) => filtros[f.key] === TODOS || valorDe(g, f.key) === filtros[f.key]),
			),
		[ganadas, filtros],
	);

	// Back to the first page whenever the list or the filters change.
	useEffect(() => setPagina(1), [filtradas]);

	// The active sellers always show, even at 0; anyone else only with sales.
	const porVendedor = useMemo(() => {
		const cuenta = new Map(vendedoras.map((v) => [v, 0]));
		for (const g of ganadas ?? []) cuenta.set(g.vendedor, (cuenta.get(g.vendedor) ?? 0) + 1);
		return [...cuenta].map(([name, value]) => ({ name, value }));
	}, [ganadas, vendedoras]);

	const exportar = async () => {
		const wb = new ExcelJS.Workbook();
		const ws = wb.addWorksheet("Ganadas");
		ws.columns = COLUMNAS.map((c) => ({ header: c.label, key: c.key, width: 24 }));
		ws.getRow(1).font = { bold: true };
		for (const g of filtradas) ws.addRow({ ...g, fecha: fechaAR(g.fecha) });
		const periodo = month ? `${year}-${String(month).padStart(2, "0")}` : String(year);
		saveAs(
			new Blob([await wb.xlsx.writeBuffer()], {
				type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
			}),
			`oportunidades-ganadas-${periodo}.xlsx`,
		);
	};

	const pagina0 = (pagina - 1) * POR_PAGINA;

	return (
		<div className="space-y-6">
			<Card>
				<CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0">
					<CardTitle className="flex items-center gap-2 text-base">
						<Trophy className="h-4 w-4 text-emerald-600" aria-hidden />
						Oportunidades ganadas por persona
						{ganadas && (
							<span className="text-sm font-normal text-muted-foreground">
								({filtradas.length})
							</span>
						)}
					</CardTitle>
					<Button
						variant="outline"
						size="sm"
						onClick={exportar}
						disabled={!ganadas || filtradas.length === 0}
					>
						<Download aria-hidden />
						Exportar Excel
					</Button>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
						{FILTROS.map((f) => (
							<Select
								key={f.key}
								value={filtros[f.key]}
								onValueChange={(v) => setFiltros((prev) => ({ ...prev, [f.key]: v }))}
							>
								<SelectTrigger aria-label={f.label} className="w-full">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value={TODOS}>{f.todos}</SelectItem>
									{opciones[f.key].map((o) => (
										<SelectItem key={o} value={o}>
											{o}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						))}
					</div>

					{!ganadas ? (
						<Skeleton className="h-40" />
					) : filtradas.length === 0 ? (
						<p className="py-8 text-center text-sm text-muted-foreground">
							No hay oportunidades ganadas con estos filtros en el período.
						</p>
					) : (
						<>
							<Table>
								<TableHeader>
									<TableRow>
										{COLUMNAS.map((c) => (
											<TableHead key={c.key}>{c.label}</TableHead>
										))}
									</TableRow>
								</TableHeader>
								<TableBody>
									{filtradas.slice(pagina0, pagina0 + POR_PAGINA).map((g) => (
										<TableRow key={g.id}>
											<TableCell className="font-medium">{g.nombre}</TableCell>
											<TableCell>{g.telefono || "—"}</TableCell>
											<TableCell>{g.email || "—"}</TableCell>
											<TableCell>{g.vendedor}</TableCell>
											<TableCell>{g.servicio || "—"}</TableCell>
											<TableCell>{g.abogadoInterno || "—"}</TableCell>
											<TableCell>{g.abogadoRepresentante || "—"}</TableCell>
											<TableCell className="whitespace-nowrap">{fechaAR(g.fecha)}</TableCell>
											<TableCell>{g.provincia}</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
							{filtradas.length > POR_PAGINA && (
								<Pagination
									currentPage={pagina}
									totalPages={Math.ceil(filtradas.length / POR_PAGINA)}
									totalItems={filtradas.length}
									itemsPerPage={POR_PAGINA}
									onPageChange={setPagina}
								/>
							)}
						</>
					)}
				</CardContent>
			</Card>

			<BarChartCard
				title="Ventas por Vendedor"
				description="Oportunidades ganadas por vendedor"
				data={porVendedor}
				color="#3b82f6"
			/>
		</div>
	);
}
