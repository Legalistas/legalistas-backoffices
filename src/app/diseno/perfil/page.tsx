"use client";

/**
 * Mi carpeta: todo lo del usuario en UNA pantalla con forma de carpeta.
 * Junta lo que hoy está en /admin/perfil (5 secciones) y /admin/profile (4):
 *   Mis datos     ← Mis datos + Datos profesionales
 *   Trabajo       ← Mi contrato + Mis recibos + Mis licencias
 *   Cuenta        ← Seguridad (contraseña + sesiones) + Conexiones
 *   Preferencias  ← Notificaciones + Apariencia
 * Datos de ejemplo; nada se guarda.
 */
import { AnimatePresence, motion } from "framer-motion";
import {
	AtSign,
	Bell,
	BriefcaseBusiness,
	Calendar,
	Camera,
	Check,
	Download,
	Eye,
	EyeOff,
	FileText,
	Gift,
	KeyRound,
	Landmark,
	Laptop,
	LogOut,
	MapPin,
	Monitor,
	Moon,
	Palmtree,
	Pencil,
	Receipt,
	Scale,
	ShieldCheck,
	Smartphone,
	Sparkles,
	Sun,
	TreePine,
	UserRound,
	X,
} from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { areaInfo, tieneDatosProfesionales, useArea } from "@/components/nuevo/areas";
import { type ColumnaTabla, TablaDatos } from "@/components/nuevo/TablaDatos";
import { Chip, CountUp, Progress, type Tone, TONES, btn, iniciales } from "@/components/nuevo/ui";
import { cn } from "@/lib/utils";

// ── Pestañas de la carpeta ─────────────────────────────────────────

type TabKey = "datos" | "trabajo" | "cuenta" | "preferencias";
const PESTANAS: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }>; tone: Tone; tab: string; strip: string }[] = [
	{ key: "datos", label: "Mis datos", icon: UserRound, tone: "blue", tab: "bg-blue-100 text-blue-900", strip: "bg-blue-500" },
	{ key: "trabajo", label: "Trabajo", icon: BriefcaseBusiness, tone: "amber", tab: "bg-amber-100 text-amber-900", strip: "bg-amber-500" },
	{ key: "cuenta", label: "Cuenta", icon: ShieldCheck, tone: "violet", tab: "bg-violet-100 text-violet-900", strip: "bg-violet-500" },
	{ key: "preferencias", label: "Preferencias", icon: Sparkles, tone: "emerald", tab: "bg-emerald-100 text-emerald-900", strip: "bg-emerald-500" },
];

// ── Piezas chicas ──────────────────────────────────────────────────

/** Ficha dentro de la carpeta (una "hoja" con título y botón Editar opcional). */
function Ficha({
	title,
	icon: Icon,
	tone,
	children,
	editable,
	editing,
	onEdit,
	onSave,
	onCancel,
	className,
}: {
	title: string;
	icon: React.ComponentType<{ className?: string }>;
	tone: Tone;
	children: React.ReactNode;
	editable?: boolean;
	editing?: boolean;
	onEdit?: () => void;
	onSave?: () => void;
	onCancel?: () => void;
	className?: string;
}) {
	return (
		<motion.section
			layout
			variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }}
			className={cn(
				"rounded-2xl border bg-white p-5 transition-shadow",
				editing ? "border-[#09A4B5] shadow-[0_0_0_4px_rgba(9,164,181,0.12)]" : "border-slate-200",
				className,
			)}
		>
			<div className="mb-4 flex flex-wrap items-center justify-between gap-2">
				<h3 className="flex items-center gap-2.5 text-[15px] font-semibold text-slate-900">
					<span className={cn("flex size-8 items-center justify-center rounded-xl", TONES[tone].soft)}>
						<Icon className="size-4" />
					</span>
					{title}
				</h3>
				{editable && (
					<AnimatePresence mode="wait" initial={false}>
						{editing ? (
							<motion.div key="g" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="flex gap-2">
								<button type="button" onClick={onCancel} className={btn.ghost}>
									<X className="size-4" /> Cancelar
								</button>
								<button type="button" onClick={onSave} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#07808E] px-4 text-sm font-semibold text-white shadow-md transition hover:bg-[#066B77]">
									<Check className="size-4" /> Guardar
								</button>
							</motion.div>
						) : (
							<motion.button key="e" type="button" onClick={onEdit} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className={btn.ghost}>
								<Pencil className="size-4" /> Editar
							</motion.button>
						)}
					</AnimatePresence>
				)}
			</div>
			{children}
		</motion.section>
	);
}

/** Campo que se lee como texto y, al editar, se vuelve input. */
function Campo({
	label,
	value,
	onChange,
	editing,
	type = "text",
	options,
	wide,
}: {
	label: string;
	value: string;
	onChange: (v: string) => void;
	editing: boolean;
	type?: string;
	options?: string[];
	wide?: boolean;
}) {
	const id = `campo-${label.replace(/\W+/g, "-").toLowerCase()}`;
	return (
		<div className={cn("flex flex-col gap-1", wide && "sm:col-span-2")}>
			<label htmlFor={id} className="text-xs font-medium text-slate-500">
				{label}
			</label>
			<AnimatePresence mode="wait" initial={false}>
				{editing ? (
					<motion.div key="in" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
						{options ? (
							<select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#09A4B5] focus:ring-4 focus:ring-[#09A4B5]/15">
								{options.map((o) => (
									<option key={o}>{o}</option>
								))}
							</select>
						) : (
							<input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#09A4B5] focus:ring-4 focus:ring-[#09A4B5]/15" />
						)}
					</motion.div>
				) : (
					<motion.p key="tx" id={id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="flex min-h-11 items-center rounded-xl bg-slate-50 px-3 text-sm font-medium text-slate-900">
						{(type === "date" && value ? value.split("-").reverse().join("/") : value) || <span className="text-slate-400">Sin cargar</span>}
					</motion.p>
				)}
			</AnimatePresence>
		</div>
	);
}

function Interruptor({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
	return (
		<button
			type="button"
			role="switch"
			aria-checked={on}
			aria-label={label}
			onClick={() => onChange(!on)}
			className={cn("relative flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors", on ? "justify-end bg-[#07808E]" : "justify-start bg-slate-300")}
		>
			<motion.span layout transition={{ type: "spring", stiffness: 600, damping: 32 }} className="size-5 rounded-full bg-white shadow-md" />
		</button>
	);
}

const guardado = (que: string) => toast.success(`${que} guardado`, { description: "Es una vista previa: no se guardó en el sistema." });

// ── Pestaña: Mis datos ─────────────────────────────────────────────

function TabDatos() {
	const { area } = useArea();
	const profesional = tieneDatosProfesionales(area);
	const inicial = {
		nombre: "Jonatan Vilella",
		email: "jonatan@ejemplo.com",
		tipoDoc: "DNI",
		doc: "35.123.456",
		tel: "3492 555-123",
		nac: "1990-05-14",
		sexo: "Masculino",
		calle: "Bv. Santa Fe",
		numero: "1250",
		cp: "2300",
		ciudad: "Rafaela",
		matricula: "1-43459",
		cuit: "20-35123456-7",
		telProf: "3492 555-000",
		oficina: "3° B",
		srt: "[DOMICILIO ELECTRÓNICO SRT]",
		colegio: "Colegio de Abogados de Rafaela",
	};
	const [d, setD] = useState(inicial);
	const [guardadoD, setGuardadoD] = useState(inicial);
	const [editando, setEditando] = useState<string | null>(null);
	const set = (k: keyof typeof d) => (v: string) => setD((x) => ({ ...x, [k]: v }));
	const props = (seccion: string, que: string) => ({
		editable: true,
		editing: editando === seccion,
		onEdit: () => setEditando(seccion),
		onCancel: () => {
			setD(guardadoD);
			setEditando(null);
		},
		onSave: () => {
			setGuardadoD(d);
			setEditando(null);
			guardado(que);
		},
	});
	const e = (s: string) => editando === s;

	return (
		<div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
			<Ficha title="Datos personales" icon={UserRound} tone="blue" {...props("personal", "Datos personales")}>
				<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
					<Campo label="Nombre completo" value={d.nombre} onChange={set("nombre")} editing={e("personal")} wide />
					<Campo label="Correo electrónico" value={d.email} onChange={set("email")} editing={e("personal")} type="email" wide />
					<Campo label="Tipo de documento" value={d.tipoDoc} onChange={set("tipoDoc")} editing={e("personal")} options={["DNI", "Pasaporte", "LC", "LE"]} />
					<Campo label="Número de documento" value={d.doc} onChange={set("doc")} editing={e("personal")} />
					<Campo label="Teléfono" value={d.tel} onChange={set("tel")} editing={e("personal")} type="tel" />
					<Campo label="Fecha de nacimiento" value={d.nac} onChange={set("nac")} editing={e("personal")} type="date" />
					<Campo label="Sexo" value={d.sexo} onChange={set("sexo")} editing={e("personal")} options={["Masculino", "Femenino", "No binario", "Prefiero no decir"]} />
				</div>
			</Ficha>
			<div className="flex flex-col gap-4">
				<Ficha title="Domicilio" icon={MapPin} tone="rose" {...props("domicilio", "Domicilio")}>
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						<Campo label="Calle" value={d.calle} onChange={set("calle")} editing={e("domicilio")} />
						<Campo label="Número" value={d.numero} onChange={set("numero")} editing={e("domicilio")} />
						<Campo label="Código postal" value={d.cp} onChange={set("cp")} editing={e("domicilio")} />
						<Campo label="Ciudad" value={d.ciudad} onChange={set("ciudad")} editing={e("domicilio")} />
					</div>
				</Ficha>
				{/* Solo Legales y Representantes. */}
				{profesional && (
				<Ficha title="Datos profesionales" icon={Scale} tone="violet" {...props("legal", "Datos profesionales")}>
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						<Campo label="Matrícula" value={d.matricula} onChange={set("matricula")} editing={e("legal")} />
						<Campo label="CUIT" value={d.cuit} onChange={set("cuit")} editing={e("legal")} />
						<Campo label="Teléfono profesional" value={d.telProf} onChange={set("telProf")} editing={e("legal")} />
						<Campo label="Piso / Oficina" value={d.oficina} onChange={set("oficina")} editing={e("legal")} />
						<Campo label="Domicilio electrónico SRT" value={d.srt} onChange={set("srt")} editing={e("legal")} wide />
						<Campo label="Jurisdicción del colegio" value={d.colegio} onChange={set("colegio")} editing={e("legal")} wide />
					</div>
				</Ficha>
				)}
			</div>
		</div>
	);
}

// ── Pestaña: Trabajo ───────────────────────────────────────────────

interface Recibo {
	periodo: string;
	orden: number;
	neto: number;
	bruto: number;
	pagado: string;
}
const RECIBOS: Recibo[] = [
	{ periodo: "Noviembre 2026", orden: 202611, neto: 1_284_500, bruto: 1_547_600, pagado: "05/12/2026" },
	{ periodo: "Octubre 2026", orden: 202610, neto: 1_284_500, bruto: 1_547_600, pagado: "05/11/2026" },
	{ periodo: "Septiembre 2026", orden: 202609, neto: 1_196_000, bruto: 1_441_000, pagado: "05/10/2026" },
	{ periodo: "Agosto 2026", orden: 202608, neto: 1_196_000, bruto: 1_441_000, pagado: "05/09/2026" },
];
const pesosRecibo = (n: number) => new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(n);
const descargarRecibo = (r: Recibo) => toast.success(`Descargando recibo de ${r.periodo}`, { description: "Vista previa: no se descarga nada." });
const COLUMNAS_RECIBOS: ColumnaTabla<Recibo>[] = [
	{
		id: "periodo",
		label: "Período",
		fija: true,
		orden: (r) => r.orden,
		className: "whitespace-nowrap",
		render: (r) => (
			<span className="flex items-center gap-2.5">
				<span className="flex size-8 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
					<Receipt className="size-4" />
				</span>
				<span className="font-medium text-slate-800">{r.periodo}</span>
				{r.orden === RECIBOS[0].orden && <Chip tone="emerald">Nuevo</Chip>}
			</span>
		),
	},
	{ id: "neto", label: "Neto", align: "right", orden: (r) => r.neto, className: "whitespace-nowrap", render: (r) => <span className="font-semibold tabular-nums text-slate-900">{pesosRecibo(r.neto)}</span> },
	{ id: "bruto", label: "Bruto", oculta: true, align: "right", orden: (r) => r.bruto, className: "whitespace-nowrap", render: (r) => <span className="tabular-nums text-slate-600">{pesosRecibo(r.bruto)}</span> },
	{ id: "pagado", label: "Pagado el", oculta: true, orden: (r) => r.orden, className: "whitespace-nowrap", render: (r) => <span className="tabular-nums text-slate-600">{r.pagado}</span> },
	{
		id: "descargar",
		label: "Descargar",
		fija: true,
		align: "right",
		className: "w-[1%]",
		render: (r) => (
			<button type="button" onClick={() => descargarRecibo(r)} aria-label={`Descargar recibo de ${r.periodo}`} className="inline-flex size-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-amber-50 hover:text-amber-700">
				<Download className="size-4" />
			</button>
		),
	},
];

function TabTrabajo() {
	const info = areaInfo(useArea().area);
	const licencias = [
		{ tipo: "Vacaciones", desde: "06/01", hasta: "17/01", estado: "Aprobada", tone: "emerald" as Tone },
		{ tipo: "Trámite personal", desde: "22/12", hasta: "22/12", estado: "Pendiente", tone: "amber" as Tone },
		{ tipo: "Enfermedad", desde: "03/09", hasta: "04/09", estado: "Tomada", tone: "slate" as Tone },
	];
	return (
		<div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
			<Ficha title="Mi contrato" icon={FileText} tone="blue" className="xl:col-span-2">
				<div className="grid grid-cols-2 gap-3 md:grid-cols-4">
					{[
						["Puesto", info.puesto],
						["Área", info.label],
						["Ingreso", "01/03/2022"],
						["Modalidad", "Tiempo completo"],
					].map(([k, v]) => (
						<div key={k} className="rounded-xl bg-slate-50 px-3 py-2.5">
							<p className="text-xs font-medium text-slate-500">{k}</p>
							<p className="text-sm font-semibold text-slate-900">{v}</p>
						</div>
					))}
				</div>
				<div className="mt-4 rounded-2xl bg-gradient-to-br from-blue-50 to-white p-4">
					<div className="mb-2 flex items-center justify-between text-sm">
						<span className="font-semibold text-slate-900">
							<CountUp value={4} /> años y 9 meses en el estudio
						</span>
						<span className="flex items-center gap-1 text-xs font-semibold text-blue-700">
							<Gift className="size-3.5" /> 5 años el 01/03
						</span>
					</div>
					<Progress value={75} tone="blue" />
				</div>
			</Ficha>

			<Ficha title="Vacaciones" icon={Palmtree} tone="emerald">
				<div className="flex items-center gap-4">
					<div className="relative size-24 shrink-0">
						<svg viewBox="0 0 36 36" className="size-24 -rotate-90" aria-hidden="true">
							<circle cx="18" cy="18" r="15.5" fill="none" stroke="#E2E8F0" strokeWidth="4" />
							<motion.circle cx="18" cy="18" r="15.5" fill="none" stroke="#10B981" strokeWidth="4" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 14 / 21 }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }} />
						</svg>
						<span className="absolute inset-0 flex flex-col items-center justify-center">
							<span className="text-2xl font-bold text-slate-900">
								<CountUp value={14} />
							</span>
							<span className="text-[11px] font-medium text-slate-500">de 21 días</span>
						</span>
					</div>
					<div className="flex flex-col gap-2 text-sm text-slate-600">
						<p>Te quedan <strong className="text-emerald-700">14 días</strong> para usar antes del 31/05.</p>
						<button type="button" onClick={() => toast.success("Pedido enviado", { description: "Vista previa: no se envió." })} className="inline-flex h-10 w-fit items-center gap-2 rounded-xl bg-emerald-600 px-3 text-sm font-semibold text-white transition hover:bg-emerald-700">
							<Palmtree className="size-4" /> Pedir días
						</button>
					</div>
				</div>
			</Ficha>

			<Ficha title="Mis recibos" icon={Receipt} tone="amber" className="xl:col-span-2">
				<TablaDatos id="perfil-recibos" columnas={COLUMNAS_RECIBOS} filas={RECIBOS} clave={(r) => r.periodo} paginar={false} />
			</Ficha>
			<Ficha title="Mis licencias" icon={Calendar} tone="amber">
				<ul className="flex flex-col gap-2">
					{licencias.map((l, i) => (
						<motion.li key={l.tipo} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.06 }} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-100 px-3 py-2.5">
							<span className={cn("size-2.5 rounded-full", TONES[l.tone].dot)} />
							<span className="flex-1 text-sm font-semibold text-slate-900">{l.tipo}</span>
							<span className="text-sm text-slate-600">
								{l.desde} → {l.hasta}
							</span>
							<Chip tone={l.tone}>{l.estado}</Chip>
						</motion.li>
					))}
				</ul>
			</Ficha>
		</div>
	);
}

// ── Pestaña: Cuenta ────────────────────────────────────────────────

function fuerza(p: string) {
	let s = 0;
	if (p.length >= 8) s++;
	if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
	if (/\d/.test(p)) s++;
	if (/[^A-Za-z0-9]/.test(p)) s++;
	return s;
}

function TabCuenta() {
	const [actual, setActual] = useState("");
	const [nueva, setNueva] = useState("");
	const [repetir, setRepetir] = useState("");
	const [ver, setVer] = useState(false);
	const f = fuerza(nueva);
	const nivel = ["Muy débil", "Débil", "Aceptable", "Buena", "Excelente"][f];
	const colores = ["bg-rose-500", "bg-rose-500", "bg-amber-500", "bg-emerald-500", "bg-emerald-600"];
	const coincide = repetir.length > 0 && repetir === nueva;
	const valida = actual.length > 0 && nueva.length >= 6 && coincide;

	const [sesiones, setSesiones] = useState([
		{ id: 1, disp: "MacBook · Chrome", lugar: "Rafaela", cuando: "Ahora", icon: Laptop, actual: true },
		{ id: 2, disp: "iPhone · Safari", lugar: "Rafaela", cuando: "Hace 2 h", icon: Smartphone, actual: false },
		{ id: 3, disp: "PC oficina · Edge", lugar: "Rafaela", cuando: "Ayer 18:40", icon: Monitor, actual: false },
	]);
	const [google, setGoogle] = useState(true);

	const inputCls = "h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#09A4B5] focus:ring-4 focus:ring-[#09A4B5]/15";

	return (
		<div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
			<Ficha title="Contraseña" icon={KeyRound} tone="violet">
				<form
					className="flex flex-col gap-3"
					onSubmit={(e) => {
						e.preventDefault();
						if (!valida) return;
						setActual("");
						setNueva("");
						setRepetir("");
						guardado("Contraseña");
					}}
				>
					<label className="flex flex-col gap-1 text-xs font-medium text-slate-500">
						Contraseña actual
						<input type={ver ? "text" : "password"} value={actual} onChange={(e) => setActual(e.target.value)} className={inputCls} autoComplete="current-password" />
					</label>
					<label className="flex flex-col gap-1 text-xs font-medium text-slate-500">
						Nueva contraseña
						<span className="relative">
							<input type={ver ? "text" : "password"} value={nueva} onChange={(e) => setNueva(e.target.value)} className={cn(inputCls, "pr-11")} autoComplete="new-password" />
							<button type="button" aria-label={ver ? "Ocultar contraseñas" : "Mostrar contraseñas"} onClick={() => setVer((v) => !v)} className="absolute right-1 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100">
								{ver ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
							</button>
						</span>
					</label>
					<AnimatePresence>
						{nueva && (
							<motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="flex items-center gap-3">
								<div className="flex flex-1 gap-1">
									{[0, 1, 2, 3].map((i) => (
										<div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
											<motion.div className={cn("h-full", colores[f])} initial={false} animate={{ width: i < f ? "100%" : "0%" }} transition={{ duration: 0.3, delay: i * 0.05 }} />
										</div>
									))}
								</div>
								<span className="w-20 text-right text-xs font-semibold text-slate-600">{nivel}</span>
							</motion.div>
						)}
					</AnimatePresence>
					<label className="flex flex-col gap-1 text-xs font-medium text-slate-500">
						Repetir nueva contraseña
						<span className="relative">
							<input type={ver ? "text" : "password"} value={repetir} onChange={(e) => setRepetir(e.target.value)} className={cn(inputCls, "pr-11")} autoComplete="new-password" />
							<AnimatePresence>
								{coincide && (
									<motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="absolute right-3 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full bg-emerald-500 text-white">
										<Check className="size-3.5" strokeWidth={3} />
									</motion.span>
								)}
							</AnimatePresence>
						</span>
					</label>
					<button type="submit" disabled={!valida} className={cn(btn.primary, "mt-1 disabled:pointer-events-none disabled:opacity-50")}>
						Cambiar contraseña
					</button>
				</form>
			</Ficha>

			<div className="flex flex-col gap-4">
				<Ficha title="Sesiones abiertas" icon={Monitor} tone="blue">
					<ul className="flex flex-col gap-2">
						<AnimatePresence initial={false}>
							{sesiones.map((s) => (
								<motion.li key={s.id} layout exit={{ opacity: 0, x: 40, height: 0 }} className="flex items-center gap-3 rounded-xl border border-slate-100 px-3 py-2.5">
									<span className="flex size-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
										<s.icon className="size-4" />
									</span>
									<span className="flex min-w-0 flex-1 flex-col">
										<span className="truncate text-sm font-semibold text-slate-900">{s.disp}</span>
										<span className="text-xs text-slate-500">
											{s.lugar} · {s.cuando}
										</span>
									</span>
									{s.actual ? (
										<Chip tone="emerald">Esta sesión</Chip>
									) : (
										<button type="button" onClick={() => setSesiones((x) => x.filter((y) => y.id !== s.id))} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50">
											<LogOut className="size-3.5" /> Cerrar
										</button>
									)}
								</motion.li>
							))}
						</AnimatePresence>
					</ul>
				</Ficha>

				<Ficha title="Cuentas vinculadas" icon={AtSign} tone="teal">
					<div className="flex flex-col gap-2">
						<div className="flex items-center gap-3 rounded-xl border border-slate-100 px-3 py-3">
							<span className="flex size-9 items-center justify-center rounded-lg bg-slate-100 text-sm font-bold text-slate-700">G</span>
							<span className="flex flex-1 flex-col">
								<span className="text-sm font-semibold text-slate-900">Google</span>
								<span className="text-xs text-slate-500">{google ? "Entrás con tu cuenta de Google y se sincroniza el calendario" : "No vinculada"}</span>
							</span>
							<Interruptor on={google} onChange={setGoogle} label="Vincular Google" />
						</div>
						<div className="flex items-center gap-3 rounded-xl border border-slate-100 px-3 py-3">
							<span className="flex size-9 items-center justify-center rounded-lg bg-[#E6F5F7] text-[#07808E]">
								<Landmark className="size-4" />
							</span>
							<span className="flex flex-1 flex-col">
								<span className="text-sm font-semibold text-slate-900">SISFE (Poder Judicial)</span>
								<span className="text-xs text-slate-500">Conectado · revisa novedades de tus expedientes</span>
							</span>
							<Chip tone="emerald">
								<motion.span className="size-1.5 rounded-full bg-emerald-500" animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.6, repeat: Number.POSITIVE_INFINITY }} />
								Activo
							</Chip>
						</div>
					</div>
				</Ficha>
			</div>
		</div>
	);
}

// ── Pestaña: Preferencias ──────────────────────────────────────────

const CANALES = ["En el sistema", "Mail", "Celular"] as const;
const AVISOS = [
	{ key: "menciones", label: "Menciones", desc: "Cuando alguien te nombra en una nota", icon: AtSign, tone: "rose" as Tone },
	{ key: "vencimientos", label: "Vencimientos", desc: "Plazos de tus casos", icon: Calendar, tone: "amber" as Tone },
	{ key: "sisfe", label: "Movimientos del SISFE", desc: "Novedades en tus expedientes", icon: Landmark, tone: "teal" as Tone },
	{ key: "tareas", label: "Tareas", desc: "Asignaciones y cambios", icon: Check, tone: "violet" as Tone },
	{ key: "caja", label: "Caja", desc: "Ingresos y egresos registrados", icon: Receipt, tone: "emerald" as Tone },
];

function TabPreferencias() {
	const [pref, setPref] = useState<Record<string, boolean>>(() => {
		const o: Record<string, boolean> = {};
		for (const a of AVISOS) for (const c of CANALES) o[`${a.key}-${c}`] = c !== "Celular" || a.key === "menciones";
		return o;
	});
	const [tema, setTema] = useState<"claro" | "oscuro" | "sistema">("claro");
	const [densidad, setDensidad] = useState<"comoda" | "compacta">("comoda");
	const [navidad, setNavidad] = useState(true);

	return (
		<div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
			<Ficha title="Avisos" icon={Bell} tone="rose" className="xl:col-span-2">
				<div className="overflow-x-auto">
					<table className="w-full min-w-[520px] text-sm">
						<thead>
							<tr className="text-left text-xs font-semibold text-slate-500">
								<th scope="col" className="pb-2">Qué te avisamos</th>
								{CANALES.map((c) => (
									<th key={c} scope="col" className="pb-2 text-center">
										{c}
									</th>
								))}
							</tr>
						</thead>
						<tbody>
							{AVISOS.map((a) => (
								<tr key={a.key} className="border-t border-slate-100">
									<th scope="row" className="py-3 text-left font-normal">
										<span className="flex items-center gap-3">
											<span className={cn("flex size-8 items-center justify-center rounded-lg", TONES[a.tone].soft)}>
												<a.icon className="size-4" />
											</span>
											<span className="flex flex-col">
												<span className="font-semibold text-slate-900">{a.label}</span>
												<span className="text-xs text-slate-500">{a.desc}</span>
											</span>
										</span>
									</th>
									{CANALES.map((c) => (
										<td key={c} className="py-3">
											<span className="flex justify-center">
												<Interruptor on={pref[`${a.key}-${c}`]} onChange={(v) => setPref((p) => ({ ...p, [`${a.key}-${c}`]: v }))} label={`${a.label} por ${c}`} />
											</span>
										</td>
									))}
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</Ficha>

			<Ficha title="Apariencia" icon={Sun} tone="amber">
				<p className="mb-2 text-xs font-medium text-slate-500">Tema</p>
				<div className="grid grid-cols-3 gap-2">
					{([
						["claro", "Claro", Sun],
						["oscuro", "Oscuro", Moon],
						["sistema", "Sistema", Monitor],
					] as const).map(([k, l, Icon]) => (
						<button key={k} type="button" aria-pressed={tema === k} onClick={() => setTema(k)} className={cn("relative flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-xs font-semibold transition", tema === k ? "border-[#09A4B5] text-[#065F69]" : "border-slate-200 text-slate-600 hover:border-slate-300")}>
							{tema === k && <motion.span layoutId="tema-sel" className="absolute inset-0 rounded-xl bg-[#E6F5F7]" transition={{ type: "spring", stiffness: 500, damping: 35 }} />}
							<Icon className="relative size-5" />
							<span className="relative">{l}</span>
						</button>
					))}
				</div>
				<p className="mb-2 mt-4 text-xs font-medium text-slate-500">Densidad</p>
				<div className="grid grid-cols-2 gap-2">
					{([
						["comoda", "Cómoda"],
						["compacta", "Compacta"],
					] as const).map(([k, l]) => (
						<button key={k} type="button" aria-pressed={densidad === k} onClick={() => setDensidad(k)} className={cn("relative h-11 rounded-xl border text-sm font-semibold transition", densidad === k ? "border-[#09A4B5] text-[#065F69]" : "border-slate-200 text-slate-600 hover:border-slate-300")}>
							{densidad === k && <motion.span layoutId="densidad-sel" className="absolute inset-0 rounded-xl bg-[#E6F5F7]" transition={{ type: "spring", stiffness: 500, damping: 35 }} />}
							<span className="relative">{l}</span>
						</button>
					))}
				</div>
				<div className="mt-4 flex items-center gap-3 rounded-xl bg-emerald-50 px-3 py-3">
					<motion.span animate={navidad ? { rotate: [0, -8, 8, 0] } : { rotate: 0 }} transition={{ duration: 1.6, repeat: navidad ? Number.POSITIVE_INFINITY : 0, repeatDelay: 1 }} className="flex size-9 items-center justify-center rounded-lg bg-emerald-600 text-white">
						<TreePine className="size-5" />
					</motion.span>
					<span className="flex flex-1 flex-col">
						<span className="text-sm font-semibold text-slate-900">Decoración navideña</span>
						<span className="text-xs text-slate-600">Papá Noel, el Grinch y compañía</span>
					</span>
					<Interruptor on={navidad} onChange={setNavidad} label="Decoración navideña" />
				</div>
			</Ficha>
		</div>
	);
}

// ── Pantalla ───────────────────────────────────────────────────────

export default function MiCarpeta() {
	const info = areaInfo(useArea().area);
	const [tab, setTab] = useState<TabKey>("datos");
	const [dir, setDir] = useState(1);
	const idx = PESTANAS.findIndex((p) => p.key === tab);
	const activa = PESTANAS[idx];
	const nombre = "Jonatan Vilella";

	const contenido = useMemo(
		() => ({ datos: <TabDatos />, trabajo: <TabTrabajo />, cuenta: <TabCuenta />, preferencias: <TabPreferencias /> }),
		[],
	);

	const cambiar = (k: TabKey) => {
		setDir(PESTANAS.findIndex((p) => p.key === k) > idx ? 1 : -1);
		setTab(k);
	};

	return (
		<div className="flex flex-col gap-6">
			{/* Carátula: como la etiqueta de una carpeta */}
			<motion.header initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center gap-5">
				<div className="group relative">
					<motion.span initial={{ scale: 0.6, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 15 }} className="flex size-24 items-center justify-center rounded-[1.75rem] bg-gradient-to-br from-amber-300 to-rose-400 text-3xl font-bold text-[#10293A] shadow-xl shadow-rose-300/40">
						{iniciales(nombre)}
					</motion.span>
					<button type="button" aria-label="Cambiar foto" onClick={() => toast.success("Elegí una foto", { description: "Vista previa: no se sube nada." })} className="absolute -bottom-1 -right-1 flex size-10 items-center justify-center rounded-2xl bg-[#07808E] text-white shadow-lg ring-4 ring-[#EEF3F6] transition hover:scale-110">
						<Camera className="size-4" />
					</button>
				</div>
				<div className="min-w-0 flex-1">
					<p className="text-sm font-semibold text-[#07707C]">Mi carpeta</p>
					<h1 className="text-3xl font-bold tracking-tight text-slate-900">{nombre}</h1>
					<div className="mt-2 flex flex-wrap gap-2">
						<Chip tone={info.tone}>{info.puesto}</Chip>
						<Chip tone="slate">{info.label}</Chip>
						<Chip tone="slate">Legajo 0042</Chip>
						<Chip tone="emerald">
							<motion.span className="size-1.5 rounded-full bg-emerald-500" animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.6, repeat: Number.POSITIVE_INFINITY }} />
							En línea
						</Chip>
					</div>
				</div>
				<div className="grid w-full grid-cols-3 gap-2 sm:w-auto">
					{[
						{ n: 4, l: "años en el estudio", t: "blue" as Tone, k: "trabajo" as TabKey },
						{ n: 14, l: "días de vacaciones", t: "emerald" as Tone, k: "trabajo" as TabKey },
						{ n: 3, l: "sesiones abiertas", t: "violet" as Tone, k: "cuenta" as TabKey },
					].map((s, i) => (
						<motion.button key={s.l} type="button" onClick={() => cambiar(s.k)} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.06 }} whileHover={{ y: -3 }} className={cn("flex flex-col items-start rounded-2xl border border-slate-200/80 bg-gradient-to-br px-4 py-3 text-left shadow-sm", TONES[s.t].card)}>
							<span className="text-2xl font-bold text-slate-900">
								<CountUp value={s.n} />
							</span>
							<span className="text-xs font-medium text-slate-600">{s.l}</span>
						</motion.button>
					))}
				</div>
			</motion.header>

			{/* La carpeta */}
			<div className="relative">
				{/* Pestañas (separadores) */}
				<div role="tablist" aria-label="Secciones de mi carpeta" className="relative z-10 flex items-end gap-1 overflow-x-auto px-3 pt-2 sm:px-6">
					{PESTANAS.map((p) => {
						const on = p.key === tab;
						return (
							<motion.button
								key={p.key}
								type="button"
								role="tab"
								aria-selected={on}
								onClick={() => cambiar(p.key)}
								animate={{ y: on ? 0 : 6 }}
								whileHover={on ? undefined : { y: 2 }}
								transition={{ type: "spring", stiffness: 500, damping: 30 }}
								className={cn(
									"relative flex h-12 shrink-0 items-center gap-2 rounded-t-2xl px-4 text-sm font-semibold sm:px-5",
									on ? "bg-white text-slate-900 shadow-[0_-4px_12px_-6px_rgba(16,41,58,0.15)]" : cn(p.tab, "opacity-90 hover:opacity-100"),
								)}
							>
								{on && <motion.span layoutId="carpeta-tira" className={cn("absolute inset-x-3 top-0 h-1 rounded-b-full", p.strip)} transition={{ type: "spring", stiffness: 500, damping: 35 }} />}
								<p.icon className="size-4" />
								{p.label}
							</motion.button>
						);
					})}
				</div>

				{/* Hojas de atrás: dan la sensación de carpeta con papeles */}
				<div aria-hidden="true" className="absolute inset-x-6 top-[30px] h-10 -rotate-[0.7deg] rounded-t-2xl bg-slate-200" />
				<div aria-hidden="true" className="absolute inset-x-3 top-[40px] h-10 rotate-[0.5deg] rounded-t-2xl border border-slate-200/70 bg-[#F8FAFB]" />

				{/* Cuerpo de la carpeta */}
				<div role="tabpanel" aria-label={activa.label} className="relative -mt-px overflow-hidden rounded-3xl rounded-tl-xl bg-white p-4 shadow-[0_1px_2px_rgba(16,41,58,0.05),0_24px_48px_-24px_rgba(16,41,58,0.25)] sm:p-6">
					<motion.div aria-hidden="true" key={`tinte-${tab}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={cn("pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b to-transparent", TONES[activa.tone].card.replace("to-white", ""))} />
					<AnimatePresence mode="wait" custom={dir} initial={false}>
						<motion.div
							key={tab}
							custom={dir}
							variants={{
								enter: (d: number) => ({ opacity: 0, x: d * 40, rotate: d * 0.4 }),
								center: { opacity: 1, x: 0, rotate: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1], staggerChildren: 0.06 } },
								exit: (d: number) => ({ opacity: 0, x: d * -30, transition: { duration: 0.18 } }),
							}}
							initial="enter"
							animate="center"
							exit="exit"
							className="relative"
						>
							<motion.div initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06 } } }}>
								{contenido[tab]}
							</motion.div>
						</motion.div>
					</AnimatePresence>
				</div>
			</div>
		</div>
	);
}
