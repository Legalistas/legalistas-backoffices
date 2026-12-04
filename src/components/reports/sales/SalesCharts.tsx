"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import type { ChartDataItem } from "./types";

const Chart = dynamic(() => import("react-apexcharts"), { ssr: false });

// ─── Shared helpers ──────────────────────────────

const CHART_COLORS = { blue: "#3b82f6" };

const GRID_STYLE = { borderColor: "#334155", strokeDashArray: 3 };
const AXIS_LABEL = { colors: "#94a3b8", fontSize: "12px" };

function EmptyChart({ message = "No hay datos disponibles" }) {
	return (
		<div className="flex h-full items-center justify-center text-muted-foreground">
			<p>{message}</p>
		</div>
	);
}

interface BarChartCardProps {
	title: string;
	description: string;
	data: ChartDataItem[];
	color?: string;
	yAxisTitle?: string;
}

export function BarChartCard({
	title,
	description,
	data,
	color = CHART_COLORS.blue,
	yAxisTitle = "Oportunidades",
}: BarChartCardProps) {
	const options = useMemo(
		() => ({
			chart: {
				type: "bar" as const,
				height: 300,
				toolbar: { show: false },
				background: "transparent",
			},
			plotOptions: { bar: { horizontal: false, columnWidth: "50%", borderRadius: 5 } },
			dataLabels: { enabled: false },
			xaxis: {
				categories: data.map((d) => d.name),
				labels: { style: AXIS_LABEL },
			},
			yaxis: {
				title: { text: yAxisTitle, style: { color: "#94a3b8" } },
				labels: { style: AXIS_LABEL },
			},
			fill: { opacity: 1 },
			tooltip: { theme: "dark", y: { formatter: (v: number) => `${v} oportunidades` } },
			legend: { show: false },
			colors: [color],
			grid: GRID_STYLE,
		}),
		[data, color, yAxisTitle],
	);

	const series = useMemo(
		() => [{ name: yAxisTitle, data: data.map((d) => d.value) }],
		[data, yAxisTitle],
	);

	return (
		<Card>
			<CardHeader>
				<CardTitle>{title}</CardTitle>
				<CardDescription>{description}</CardDescription>
			</CardHeader>
			<CardContent>
				<div className="h-[300px]">
					{data.length > 0 ? (
						<Chart options={options} series={series} type="bar" height={300} />
					) : (
						<EmptyChart />
					)}
				</div>
			</CardContent>
		</Card>
	);
}
