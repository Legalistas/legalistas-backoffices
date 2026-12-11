"use client";

import { ArrowLeftRight, Loader2, TrendingDown, TrendingUp } from "lucide-react";
import { useSession } from "next-auth/react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { type ClosingOption, ClosingsCombobox } from "@/components/shared/ClosingsCombobox";
import { Textarea } from "@/components/ui/textarea";
import { CLOSINGS_ENDPOINT } from "@/constant/api-endpoints";
import { CAJA_PRIVADA_USER_IDS } from "@/constant/caja";
import { cn } from "@/lib/utils";
import type {
	Caja,
	CajaMoneda,
	CajaMovimiento,
	CajaMovimientoTipo,
	CajaRubro,
	CajasResponse,
	ConceptoCobro,
} from "@/types/caja";
import {
	AMBITO_LABEL,
	ambitoCaja,
	cajaFetch,
	cajasOperables,
	esCambio,
	formatARS,
	formatUSD,
	hoyISO,
	leerNumero,
	MONEDA_LABEL,
	otroAmbito,
} from "./api";
import CotizacionSelect, { A_MANO, aTexto } from "./CotizacionSelect";
import { useCotizaciones, useRubros } from "./useCajas";

const SIN_SUBRUBRO = "none";
const CASA_INICIAL = "bolsa"; // MEP
// Rubro que se propone cuando la plata entra en la caja privada desde la Contable.
const RUBRO_INGRESO_DESDE_LEGALISTAS = "ingreso desde legalistas";

// Income rubros that can collect a case's closing; same names as the backend's CONCEPTO_RUBRO.
const CONCEPTO_DEL_RUBRO: Record<string, ConceptoCobro> = { honorarios: "fee", pcl: "pcl" };

/** A row of GET /closings, only what the case picker uses. */
interface CierreApi {
	id: number;
	date: string;
	feeStatus: string;
	pclStatus: string | null;
	hpRemaining: number;
	pclRemaining: number;
	hpFalta: number;
	pclFalta: number;
	case: { number: string | null; title: string | null } | null;
}

/** `falta`: missing from Legalistas' share; `queda`: missing from the total (the max). */
type CierreOpcion = ClosingOption & { falta: number; queda: number };

interface MovimientoDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	token: string | undefined;
	/** Cajas donde se puede cargar (ver `cajasOperables`). */
	cajas: { caja: Caja; label: string }[];
	defaultCajaId?: number | null;
	/** Si viene, el diálogo edita ese movimiento en vez de cargar uno nuevo. */
	movimiento?: CajaMovimiento | null;
	onSaved: () => void;
}

export default function MovimientoDialog({
	open,
	onOpenChange,
	token,
	cajas,
	defaultCajaId,
	movimiento,
	onSaved,
}: MovimientoDialogProps) {
	const editando = movimiento ?? null;
	const esTransferencia = !!editando?.transferenciaId;
	// Pase entre la Caja Contable y la privada: egreso de un lado, ingreso del
	// otro, cada uno con su rubro. Editándolo solo cambian rubro y descripción.
	const esPase = !!editando?.paseId;
	const ambito = ambitoCaja();
	const otro = otroAmbito(ambito);
	const { data: session } = useSession();
	const puedePasar = !editando && CAJA_PRIVADA_USER_IDS.includes(Number(session?.user?.id));
	// Compra o venta de dólares: cada punta tiene su monto, no se corrige acá.
	const cambioDeMoneda = !!editando && esCambio(editando);
	const { rubros, loading: loadingRubros } = useRubros(token, open && !esTransferencia);
	const [cajaId, setCajaId] = useState("");
	const [tipo, setTipo] = useState<CajaMovimientoTipo>("INGRESO");
	const [monto, setMonto] = useState("");
	const [moneda, setMoneda] = useState<CajaMoneda>("ARS");
	// Pesos por dólar del día (solo en dólares): con esto el movimiento entra en
	// pesos a los resultados del mes.
	const [cotizacion, setCotizacion] = useState("");
	// Con qué dólar se toma (MEP, blue…) o A_MANO si se escribió el valor.
	const [casa, setCasa] = useState(CASA_INICIAL);
	const [fecha, setFecha] = useState(hoyISO());
	const [rubroId, setRubroId] = useState("");
	const [subRubroId, setSubRubroId] = useState(SIN_SUBRUBRO);
	const [descripcion, setDescripcion] = useState("");
	// Case (closing) a Honorarios/PCL income collects; "" = none.
	const [closingId, setClosingId] = useState("");
	const [cierres, setCierres] = useState<CierreOpcion[] | null>(null);
	const [cierresError, setCierresError] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);
	const [pase, setPase] = useState(false);
	const [cajasOtras, setCajasOtras] = useState<{ caja: Caja; label: string }[] | null>(null);
	const [rubrosOtros, setRubrosOtros] = useState<CajaRubro[]>([]);
	const [paseError, setPaseError] = useState<string | null>(null);
	const [cajaOtraId, setCajaOtraId] = useState("");
	const [rubroOtroId, setRubroOtroId] = useState("");
	const [subRubroOtroId, setSubRubroOtroId] = useState(SIN_SUBRUBRO);

	useEffect(() => {
		if (!open) return;
		setPase(false);
		setCajaOtraId("");
		setRubroOtroId("");
		setSubRubroOtroId(SIN_SUBRUBRO);
		if (editando) {
			setCajaId(String(editando.cajaId));
			setTipo(editando.tipo);
			setMonto(String(editando.monto).replace(".", ","));
			setMoneda(editando.moneda);
			setCotizacion(editando.cotizacion ? String(editando.cotizacion).replace(".", ",") : "");
			setCasa(editando.cotizacion ? A_MANO : CASA_INICIAL);
			setFecha(editando.fecha);
			setRubroId(editando.rubroId ? String(editando.rubroId) : "");
			setSubRubroId(editando.subRubroId ? String(editando.subRubroId) : SIN_SUBRUBRO);
			setDescripcion(editando.descripcion ?? "");
			return;
		}
		const inicial = cajas.find((c) => c.caja.id === defaultCajaId) ?? cajas[0];
		setCajaId(inicial ? String(inicial.caja.id) : "");
		setTipo("INGRESO");
		setMonto("");
		setMoneda("ARS");
		setCotizacion("");
		setCasa(CASA_INICIAL);
		setFecha(hoyISO());
		setRubroId("");
		setSubRubroId(SIN_SUBRUBRO);
		setDescripcion("");
	}, [open, defaultCajaId, cajas, editando]);

	// En dólares: se propone el MEP del día; se puede elegir otro dólar o
	// escribir el valor a mano.
	const pideCotizacion = moneda === "USD" && !esTransferencia && !esPase;
	const cotizaciones = useCotizaciones(token, open && pideCotizacion);
	// biome-ignore lint/correctness/useExhaustiveDependencies: solo al llegar las cotizaciones o pasar a dólares
	useEffect(() => {
		if (!open || !pideCotizacion || cotizacion || casa === A_MANO) return;
		const elegida = cotizaciones.find((c) => c.casa === casa) ?? cotizaciones[0];
		if (!elegida) return;
		setCasa(elegida.casa);
		setCotizacion(aTexto(elegida.venta));
	}, [open, pideCotizacion, cotizaciones]);

	const usarCasa = (nueva: string) => {
		setCasa(nueva);
		const elegida = cotizaciones.find((c) => c.casa === nueva);
		if (elegida) setCotizacion(aTexto(elegida.venta));
	};

	// Editando: la caja del movimiento puede no estar en la lista (inactiva).
	const opcionesCaja = useMemo(() => {
		const lista = cajas.map(({ caja, label }) => ({
			id: caja.id,
			label,
			saldo: caja.saldo as number | null,
			saldoUsd: caja.saldoUsd,
		}));
		if (editando && !lista.some((o) => o.id === editando.cajaId)) {
			lista.push({ id: editando.cajaId, label: editando.caja.nombre, saldo: null, saldoUsd: 0 });
		}
		return lista;
	}, [cajas, editando]);

	const rubrosDelTipo = useMemo(() => {
		const lista = rubros.filter((r) => r.tipo === "AMBOS" || r.tipo === tipo);
		// Editando: el rubro o sub-rubro del movimiento puede estar desactivado
		// (la API lista solo activos). Se ofrece igual para poder conservarlo.
		if (!editando?.rubro || editando.tipo !== tipo || rubros.length === 0) return lista;
		const { rubro: r, subRubro: s } = editando;
		const conSub = (subs: CajaRubro[] = []): CajaRubro[] =>
			s && !subs.some((x) => x.id === s.id)
				? [
						...subs,
						{ id: s.id, nombre: `${s.nombre} (inactivo)`, tipo, parentId: r.id, activo: false, orden: 0 },
					]
				: subs;
		if (lista.some((x) => x.id === r.id)) {
			return lista.map((x) => (x.id === r.id ? { ...x, subRubros: conSub(x.subRubros) } : x));
		}
		return [
			...lista,
			{
				id: r.id,
				nombre: `${r.nombre} (inactivo)`,
				tipo,
				parentId: null,
				activo: false,
				orden: 0,
				subRubros: conSub(),
			},
		];
	}, [rubros, tipo, editando]);
	const rubro = rubrosDelTipo.find((r) => String(r.id) === rubroId);
	const cajaSel = opcionesCaja.find((c) => String(c.id) === cajaId);

	// Pase: cajas y rubros de la otra caja (Contable ↔ privada).
	const otroTipo: CajaMovimientoTipo = tipo === "INGRESO" ? "EGRESO" : "INGRESO";
	useEffect(() => {
		if (!open || !pase || !token || cajasOtras) return;
		setPaseError(null);
		Promise.all([
			cajaFetch<{ data: CajasResponse }>("/cajas", token, { ambito: otro }),
			cajaFetch<{ data: CajaRubro[] }>("/rubros", token, { ambito: otro }),
		])
			.then(([cajasRes, rubrosRes]) => {
				const lista = cajasOperables(cajasRes.data.cajas.filter((c) => c.activa));
				setCajasOtras(lista);
				setRubrosOtros(rubrosRes.data);
				setCajaOtraId((actual) => actual || (lista[0] ? String(lista[0].caja.id) : ""));
			})
			.catch((e: Error) =>
				setPaseError(`No se pudo abrir la ${AMBITO_LABEL[otro]}: ${e.message}`),
			);
	}, [open, pase, token, cajasOtras, otro]);
	const rubrosOtrosDelTipo = useMemo(
		() => rubrosOtros.filter((r) => r.tipo === "AMBOS" || r.tipo === otroTipo),
		[rubrosOtros, otroTipo],
	);
	// Plata que entra en la privada: se propone "Ingreso desde Legalistas".
	useEffect(() => {
		setSubRubroOtroId(SIN_SUBRUBRO);
		const sugerido =
			otro === "PRIVADA" && otroTipo === "INGRESO"
				? rubrosOtrosDelTipo.find(
						(r) => r.nombre.trim().toLowerCase() === RUBRO_INGRESO_DESDE_LEGALISTAS,
					)
				: undefined;
		setRubroOtroId(sugerido ? String(sugerido.id) : "");
	}, [otro, otroTipo, rubrosOtrosDelTipo]);
	const rubroOtro = rubrosOtrosDelTipo.find((r) => String(r.id) === rubroOtroId);

	// New Honorarios or PCL income: it can be the cobro of a case's closing, as
	// in the old cash box. Editing keeps the movement as it is.
	const concepto =
		!editando && !pase && tipo === "INGRESO" && rubro
			? CONCEPTO_DEL_RUBRO[rubro.nombre.trim().toLowerCase()]
			: undefined;
	useEffect(() => {
		setClosingId("");
		if (!open || !concepto || !token) return;
		setCierres(null);
		setCierresError(null);
		const controller = new AbortController();
		fetch(`${CLOSINGS_ENDPOINT}?allYears=true&paymentPending=true&limit=1000`, {
			headers: { Authorization: `Bearer ${token}` },
			signal: controller.signal,
		})
			.then(async (res) => {
				if (!res.ok) {
					throw new Error(
						res.status === 403
							? "Tu usuario no tiene acceso a los cierres."
							: "No se pudieron cargar las causas.",
					);
				}
				const { data } = (await res.json()) as { data: CierreApi[] };
				const fee = concepto === "fee";
				setCierres(
					data
						.filter((c) =>
							fee
								? c.feeStatus !== "CHARGED" && c.hpRemaining > 0
								: c.pclStatus != null && c.pclStatus !== "CHARGED" && c.pclRemaining > 0,
						)
						.map((c) => ({
							id: c.id,
							number: c.case?.number,
							title: c.case?.title,
							date: c.date,
							falta: fee ? c.hpFalta : c.pclFalta,
							queda: fee ? c.hpRemaining : c.pclRemaining,
						})),
				);
			})
			.catch((e: Error) => {
				if (e.name !== "AbortError") setCierresError(e.message);
			});
		return () => controller.abort();
	}, [open, concepto, token]);
	const cierreSel = cierres?.find((c) => String(c.id) === closingId);

	const cambiarTipo = (t: CajaMovimientoTipo) => {
		setTipo(t);
		setRubroId("");
		setSubRubroId(SIN_SUBRUBRO);
	};

	const guardar = async () => {
		const montoNum = leerNumero(monto);
		if (esTransferencia ? !fecha || !(montoNum > 0) : !cajaId || !rubroId || !fecha || !(montoNum > 0)) {
			toast.error(esTransferencia ? "Completá monto y fecha" : "Completá caja, monto, fecha y rubro");
			return;
		}
		if (pase && (!cajaOtraId || !rubroOtroId)) {
			toast.error(`Elegí la caja y el rubro de la ${AMBITO_LABEL[otro]}`);
			return;
		}
		const cobro = !!closingId && !!concepto;
		if (cobro && moneda === "USD") {
			toast.error("El cobro de una causa se carga en pesos");
			return;
		}
		const cotizacionNum = leerNumero(cotizacion);
		if (pideCotizacion && !(cotizacionNum > 0)) {
			toast.error("Cargá a cuánto estaba el dólar");
			return;
		}
		const datos = cambioDeMoneda
			? { fecha, descripcion }
			: esTransferencia
				? { monto: montoNum, fecha, descripcion }
				: {
						cajaId: Number(cajaId),
						tipo,
						monto: montoNum,
						// La moneda se elige al cargar; después no se cambia.
						...(editando ? {} : { moneda }),
						...(pideCotizacion ? { cotizacion: cotizacionNum } : {}),
						fecha,
						rubroId: Number(rubroId),
						subRubroId: subRubroId === SIN_SUBRUBRO ? null : Number(subRubroId),
						descripcion,
					};
		setSaving(true);
		try {
			if (cobro) {
				// Same cobro as the Gestor de Cierres: the closing is marked Parcial/Cobrado.
				const res = await cajaFetch<{ message: string }>(`/cierres/${closingId}/cobros`, token, {
					method: "POST",
					json: {
						concepto,
						cajaId: Number(cajaId),
						monto: montoNum,
						fecha,
						descripcion: descripcion.trim() || undefined,
					},
				});
				toast.success(res.message);
			} else if (pase) {
				const res = await cajaFetch<{ message: string }>("/pases", token, {
					method: "POST",
					json: {
						...datos,
						cajaOtraId: Number(cajaOtraId),
						rubroOtroId: Number(rubroOtroId),
						subRubroOtroId: subRubroOtroId === SIN_SUBRUBRO ? null : Number(subRubroOtroId),
					},
				});
				toast.success(res.message);
			} else if (editando) {
				await cajaFetch(`/movimientos/${editando.id}`, token, { method: "PUT", json: datos });
				toast.success(
					cambioDeMoneda
						? "Operación actualizada"
						: esTransferencia
							? "Transferencia actualizada"
							: esPase
								? "Pase actualizado"
								: "Movimiento actualizado",
				);
			} else {
				await cajaFetch("/movimientos", token, { method: "POST", json: datos });
				toast.success(`${tipo === "INGRESO" ? "Ingreso" : "Egreso"} registrado`);
			}
			onOpenChange(false);
			onSaved();
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			setSaving(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>
						{cambioDeMoneda
							? "Editar compra o venta de dólares"
							: esTransferencia
								? "Editar transferencia"
								: esPase
									? "Editar pase"
									: editando
									? "Editar movimiento"
									: "Registrar movimiento"}
					</DialogTitle>
					<DialogDescription>
						{cambioDeMoneda
							? "Se pueden corregir la fecha y la descripción. Para cambiar los montos, anulala y cargala de nuevo."
							: esTransferencia
								? `${editando?.tipo === "EGRESO" ? "De" : "Hacia"} ${editando?.caja.nombre}, ${editando?.tipo === "EGRESO" ? "a" : "desde"} ${editando?.cajaContraparte?.nombre ?? "otra caja"}. El monto y la fecha cambian en las dos cajas.`
								: esPase
									? `Pase ${editando?.tipo === "EGRESO" ? "a la" : "desde la"} ${editando?.cajaPase ? `${AMBITO_LABEL[editando.cajaPase.ambito]} · ${editando.cajaPase.nombre}` : `${AMBITO_LABEL[otro]}`}. Acá se corrigen el rubro y la descripción; para cambiar el monto o la fecha, anulalo (se anula en las dos cajas) y cargalo de nuevo.`
									: "Ingreso o egreso de una caja, en pesos o en dólares."}
					</DialogDescription>
				</DialogHeader>

				<div className="space-y-4">
					{!esTransferencia && (
						<>
							<div className="grid grid-cols-2 gap-2">
								{(["INGRESO", "EGRESO"] as const).map((t) => (
									<Button
										key={t}
										type="button"
										variant="outline"
										disabled={esPase}
										onClick={() => cambiarTipo(t)}
										className={cn(
											tipo === t &&
												(t === "INGRESO"
													? "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40"
													: "border-red-500 bg-red-50 text-red-700 dark:bg-red-950/40"),
										)}
									>
										{t === "INGRESO" ? (
											<TrendingUp className="mr-2 h-4 w-4" />
										) : (
											<TrendingDown className="mr-2 h-4 w-4" />
										)}
										{t === "INGRESO" ? "Ingreso" : "Egreso"}
									</Button>
								))}
							</div>

							<div className="space-y-2">
								<Label>Caja</Label>
								<Select
									value={cajaId}
									onValueChange={setCajaId}
									disabled={esPase || opcionesCaja.length <= 1}
								>
									<SelectTrigger className="w-full">
										<SelectValue placeholder="Seleccionar caja" />
									</SelectTrigger>
									<SelectContent>
										{opcionesCaja.map(({ id, label }) => (
											<SelectItem key={id} value={String(id)}>
												{label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
								{cajaSel?.saldo != null && (
									<p className="text-xs text-muted-foreground">
										Saldo actual: <span className="tabular-nums">{formatARS(cajaSel.saldo)}</span>
										{(!!cajaSel.saldoUsd || moneda === "USD") && (
											<>
												{" · "}
												<span className="tabular-nums">{formatUSD(cajaSel.saldoUsd ?? 0)}</span>
											</>
										)}
									</p>
								)}
							</div>

							<div className="space-y-2">
								<Label>Moneda</Label>
								<div className="grid grid-cols-2 gap-2">
									{(["ARS", "USD"] as const).map((m) => (
										<Button
											key={m}
											type="button"
											variant={moneda === m ? "default" : "outline"}
											aria-pressed={moneda === m}
											disabled={!!editando}
											onClick={() => setMoneda(m)}
										>
											{MONEDA_LABEL[m]}
										</Button>
									))}
								</div>
								{editando && (
									<p className="text-xs text-muted-foreground">
										La moneda no se cambia: si está mal, anulá el movimiento y cargalo de nuevo.
									</p>
								)}
							</div>
						</>
					)}

					<div className="grid grid-cols-2 gap-3">
						<div className="space-y-2">
							<Label htmlFor="caja-monto">{moneda === "USD" ? "Monto en dólares" : "Monto"}</Label>
							<Input
								id="caja-monto"
								inputMode="decimal"
								placeholder="0,00"
								value={monto}
								disabled={cambioDeMoneda || esPase}
								onChange={(e) => setMonto(e.target.value.replace(/[^\d.,]/g, ""))}
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="caja-fecha">Fecha</Label>
							<Input
								id="caja-fecha"
								type="date"
								value={fecha}
								disabled={esPase}
								onChange={(e) => setFecha(e.target.value)}
							/>
						</div>
					</div>

					{pideCotizacion && (
						<div className="space-y-2">
							<div className="grid grid-cols-2 gap-3">
								<div className="space-y-2">
									<Label>Cotización</Label>
									<CotizacionSelect
										cotizaciones={cotizaciones}
										value={casa}
										onChange={usarCasa}
										lado="venta"
									/>
								</div>
								<div className="space-y-2">
									<Label htmlFor="caja-cotizacion">Valor del dólar ese día</Label>
									<Input
										id="caja-cotizacion"
										inputMode="decimal"
										placeholder="0,00"
										value={cotizacion}
										onChange={(e) => {
											setCasa(A_MANO);
											setCotizacion(e.target.value.replace(/[^\d.,]/g, ""));
										}}
									/>
								</div>
							</div>
							<p className="text-xs text-muted-foreground">
								Con este valor el movimiento se pasa a pesos en los informes
								{leerNumero(monto) > 0 && leerNumero(cotizacion) > 0
									? `: ${formatARS(leerNumero(monto) * leerNumero(cotizacion))}.`
									: "."}
							</p>
						</div>
					)}

					{!esTransferencia && (
						<div className="space-y-2">
							<Label>Rubro</Label>
							<Select
								value={rubroId}
								onValueChange={(v) => {
									setRubroId(v);
									setSubRubroId(SIN_SUBRUBRO);
								}}
							>
								<SelectTrigger className="w-full">
									<SelectValue placeholder={loadingRubros ? "Cargando…" : "Seleccionar rubro"} />
								</SelectTrigger>
								<SelectContent>
									{rubrosDelTipo.map((r) => (
										<SelectItem key={r.id} value={String(r.id)}>
											{r.nombre}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					)}

					{concepto && (
						<div className="space-y-2">
							<Label htmlFor="caja-causa">Causa (opcional)</Label>
							{cierresError ? (
								<p className="text-sm text-muted-foreground">{cierresError}</p>
							) : (
								<ClosingsCombobox
									id="caja-causa"
									value={closingId}
									onChange={setClosingId}
									options={cierres ?? []}
									placeholder={cierres ? "Buscar por número o carátula…" : "Cargando causas…"}
								/>
							)}
							<p className="text-xs text-muted-foreground">
								{cierreSel
									? `Falta cobrar de la parte de Legalistas: ${formatARS(cierreSel.falta)} (del total: ${formatARS(cierreSel.queda)}). El cobro queda registrado en el cierre de la causa.`
									: `Causas con ${concepto === "fee" ? "honorarios" : "PCL"} sin cobrar. Si elegís una, el cobro queda registrado en su cierre.`}
							</p>
						</div>
					)}

					{!esTransferencia && !closingId && rubro?.subRubros && rubro.subRubros.length > 0 && (
						<div className="space-y-2">
							<Label>Sub-rubro</Label>
							<Select value={subRubroId} onValueChange={setSubRubroId}>
								<SelectTrigger className="w-full">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value={SIN_SUBRUBRO}>Sin sub-rubro</SelectItem>
									{rubro.subRubros.map((s) => (
										<SelectItem key={s.id} value={String(s.id)}>
											{s.nombre}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					)}

					{puedePasar && (
						<div className="space-y-3 rounded-md border p-3">
							<div className="flex items-center justify-between gap-3">
								<Label htmlFor="caja-pase" className="flex items-center gap-2">
									<ArrowLeftRight className="h-4 w-4" />
									Pase con la {AMBITO_LABEL[otro]}
								</Label>
								<Switch id="caja-pase" checked={pase} onCheckedChange={setPase} />
							</div>
							{pase && (
								<>
									<p className="text-xs text-muted-foreground">
										{tipo === "EGRESO"
											? `Sale de esta caja y entra como ingreso en la ${AMBITO_LABEL[otro]}.`
											: `Entra en esta caja y sale como egreso de la ${AMBITO_LABEL[otro]}.`}{" "}
										Cuenta como ingreso y gasto en las dos; anulando uno se anulan los dos.
									</p>
									{paseError ? (
										<p className="text-sm text-destructive">{paseError}</p>
									) : (
										<>
											<div className="space-y-2">
												<Label>Caja en la {AMBITO_LABEL[otro]}</Label>
												<Select value={cajaOtraId} onValueChange={setCajaOtraId}>
													<SelectTrigger className="w-full">
														<SelectValue placeholder={cajasOtras ? "Seleccionar caja" : "Cargando…"} />
													</SelectTrigger>
													<SelectContent>
														{(cajasOtras ?? []).map(({ caja, label }) => (
															<SelectItem key={caja.id} value={String(caja.id)}>
																{label}
															</SelectItem>
														))}
													</SelectContent>
												</Select>
											</div>
											<div className="space-y-2">
												<Label>
													Rubro del {otroTipo === "INGRESO" ? "ingreso" : "egreso"} en la{" "}
													{AMBITO_LABEL[otro]}
												</Label>
												<Select
													value={rubroOtroId}
													onValueChange={(v) => {
														setRubroOtroId(v);
														setSubRubroOtroId(SIN_SUBRUBRO);
													}}
												>
													<SelectTrigger className="w-full">
														<SelectValue placeholder={cajasOtras ? "Seleccionar rubro" : "Cargando…"} />
													</SelectTrigger>
													<SelectContent>
														{rubrosOtrosDelTipo.map((r) => (
															<SelectItem key={r.id} value={String(r.id)}>
																{r.nombre}
															</SelectItem>
														))}
													</SelectContent>
												</Select>
											</div>
											{rubroOtro?.subRubros && rubroOtro.subRubros.length > 0 && (
												<div className="space-y-2">
													<Label>Sub-rubro en la {AMBITO_LABEL[otro]}</Label>
													<Select value={subRubroOtroId} onValueChange={setSubRubroOtroId}>
														<SelectTrigger className="w-full">
															<SelectValue />
														</SelectTrigger>
														<SelectContent>
															<SelectItem value={SIN_SUBRUBRO}>Sin sub-rubro</SelectItem>
															{rubroOtro.subRubros.map((s) => (
																<SelectItem key={s.id} value={String(s.id)}>
																	{s.nombre}
																</SelectItem>
															))}
														</SelectContent>
													</Select>
												</div>
											)}
										</>
									)}
								</>
							)}
						</div>
					)}

					<div className="space-y-2">
						<Label htmlFor="caja-desc">Descripción</Label>
						<Textarea
							id="caja-desc"
							rows={3}
							placeholder="Detalle del movimiento…"
							value={descripcion}
							onChange={(e) => setDescripcion(e.target.value)}
						/>
					</div>
				</div>

				<DialogFooter>
					<Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
						Cancelar
					</Button>
					<Button onClick={guardar} disabled={saving}>
						{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
						{editando ? "Guardar cambios" : pase ? "Registrar pase" : "Registrar"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
