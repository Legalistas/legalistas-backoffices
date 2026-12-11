import {
  ArrowRightLeft,
  Bot,
  Bell,
  CalendarDays,
  FileText,
  FlaskConical,
  FolderCog,
  HardDrive,
  Handshake,
  Landmark,
  LayoutDashboard,
  ListChecks,
  Lock,
  Megaphone,
  MessageCircle,
  MessageSquare,
  Pencil,
  PieChart,
  Receipt,
  Scale,
  Send,
  Smartphone,
  SquareKanban,
  Trophy,
  User,
  Users2,
  Vault,
  Wallet,
  Wrench,
} from "lucide-react";
import { CAJA_ADMIN_ROLES, CAJA_PRIVADA_USER_IDS } from "@/constant/caja";
import { RRHH_REPORTE_ROLES, TEAM_ACCESS_ROLES } from "@/constant/rrhh";
import { ESCRITOS_ROLES } from "@/constant/escritos";
import { Role } from "@/constant/user";
import type { MenuSection, NavItem } from "@/types/navigation";

// ── Roles activos ──────────────────────────────────────────────────

const {
  ADMINISTRATOR,
  DIRECTOR_GENERAL_CEO,
  DIRECTORA_AREA_LEGAL,
  DIRECTOR_AREA_IT,
  DIRECTORA_AREA_VENTAS,
  REPRESENTANTE_VENTAS,
  DIRECTORA_AREA_CONTABLE,
  DIRECTORA_AREA_MARKETING,
  GESTOR_CONTENIDOS,
  DISENADOR_GRAFICO,
  ASISTENTE_LEGAL,
  ABOGADO_REPRESENTANTE,
  GERENTE_GENERAL_COO,
  COORDINADOR_LEGAL,
} = Role;

/** Estos 3 ven TODO el menú. Se inyectan automáticamente en cada grupo. */
export const SUPERADMIN = [
  ADMINISTRATOR,
  DIRECTOR_GENERAL_CEO,
  DIRECTOR_AREA_IT,
  DIRECTORA_AREA_CONTABLE,
];

// ── Grupos de acceso ───────────────────────────────────────────────
// Solo listá los roles específicos del área. SUPERADMIN se agrega solo.

const LEGAL = [
  ...SUPERADMIN,
  ASISTENTE_LEGAL,
  ABOGADO_REPRESENTANTE,
  DIRECTORA_AREA_CONTABLE,
  DIRECTORA_AREA_VENTAS,
  DIRECTORA_AREA_LEGAL,
];
const LEGAL_INTERNO = [...SUPERADMIN, ASISTENTE_LEGAL, DIRECTORA_AREA_LEGAL];
export const VENTAS = [...SUPERADMIN, DIRECTORA_AREA_VENTAS, REPRESENTANTE_VENTAS];
const CONTABLE = [...SUPERADMIN, DIRECTORA_AREA_CONTABLE];
const MARKETING = [
  ...SUPERADMIN,
  DIRECTORA_AREA_MARKETING,
  GESTOR_CONTENIDOS,
  DISENADOR_GRAFICO,
];
/**
 * Representatives' liquidation: each representative sees hers; the legal
 * director, the CEO and management (incl. accounting) all. Mirror of
 * ROLES_LIQUIDACION in the backend (closings/acceso.ts).
 */
export const LIQUIDACION = [...SUPERADMIN, DIRECTORA_AREA_LEGAL, ABOGADO_REPRESENTANTE];
/** Sistemas only (WhatsApp outbox). Mirror of SALIDA_ROLES in the backend (whatsapp/salida.routes.ts). */
export const SISTEMAS = [ADMINISTRATOR, DIRECTOR_AREA_IT];
/** WhatsApp inbox: Sales, in-house Legal and Marketing. Mirror of WHATSAPP_ROLES in the backend. */
export const WHATSAPP = [...VENTAS, ...LEGAL_INTERNO, ...MARKETING];
/**
 * WhatsApp agendas and campaigns (mass sending), each area its own (11/12/2026).
 * Mirror of CAMPANAS_ROLES in the backend.
 */
export const CAMPANAS_VENTAS = [...SUPERADMIN, DIRECTORA_AREA_VENTAS, DIRECTORA_AREA_MARKETING];
export const CAMPANAS_LEGALES = [...SUPERADMIN, DIRECTORA_AREA_LEGAL, ASISTENTE_LEGAL];
export const CAMPANAS = [...new Set([...CAMPANAS_VENTAS, ...CAMPANAS_LEGALES])];

// Pruebas del bot de WhatsApp (/admin/test/bot): todo el equipo menos los
// abogados representantes (Jona, 16/11/2026), igual que /potenciales/simular en
// el backend. El interruptor solo lo ven quienes editan la configuración
// "potenciales" (dirección y la directora de Ventas).
const ROLES_EXTERNOS: string[] = [
  Role.CUSTOMER,
  Role.DEMANDADO,
  Role.INTERVINIENTE_JUICIO,
  Role.ABOGADO_CONTRAPARTE,
  Role.RECONOCIENTE,
  Role.OFICIADO,
];
export const PRUEBAS_BOT = Object.values(Role).filter(
  (r) => !ROLES_EXTERNOS.includes(r) && r !== ABOGADO_REPRESENTANTE,
);

// Contenido de la app de clientes. Cada sección tiene sus roles en el backend
// (modules/configuracion): Legales edita Recursos; Legales y Ventas, Urgencias y Preguntas.
export const CONTENIDO_APP = [
  ...SUPERADMIN,
  GERENTE_GENERAL_COO,
  DIRECTORA_AREA_LEGAL,
  COORDINADOR_LEGAL,
  DIRECTORA_AREA_VENTAS,
];

// Equipo y Reporte RR.HH.: solo dirección (admin, CEO, Sistemas y director
// contable). Espejo de RRHH_REPORTE_ROLES del backend.
const RRHH_REPORTS_ACCESS = RRHH_REPORTE_ROLES;

// ── Menú agrupado por área funcional ───────────────────────────────
// El orden de las secciones y de los items dentro de cada sección es el orden
// en que aparecen en el sidebar. Items con `roles` se filtran por usuario;
// una sección queda oculta si todos sus items lo están.

export const MENU_SECTIONS: MenuSection[] = [
  {
    label: "Operación",
    type: "menu",
    items: [
      {
        icon: LayoutDashboard,
        name: "Panel Principal",
        path: "/admin/dashboard",
        roles: [...LEGAL, ...VENTAS],
      },
      {
        icon: CalendarDays,
        name: "Calendario",
        path: "/admin/calendar",
        roles: [...LEGAL, ...VENTAS, ...MARKETING],
      },
      {
        icon: Bell,
        name: "Monitor de Gestión",
        path: "/admin/crm-monitor",
      },

    ],
  },
  {
    label: "Comercial",
    type: "menu",
    items: [
      {
        icon: SquareKanban,
        name: "Embudo",
        path: "/admin/crm",
        roles: [...LEGAL, ...VENTAS, ...MARKETING],
      },
      {
        icon: MessageSquare,
        name: "Contacto Web",
        path: "/admin/web-contact",
        roles: [...LEGAL, ...VENTAS, ...MARKETING],
      },
      {
        icon: MessageCircle,
        name: "WhatsApp",
        path: "/admin/whatsapp",
        roles: WHATSAPP,
      },
      {
        icon: Megaphone,
        name: "Agendas y campañas",
        path: "/admin/whatsapp/agendas",
        roles: CAMPANAS,
      },
      {
        // Consultas nuevas: el bot de WhatsApp y "Nuevo accidente" de la app (sprint 4.3).
        icon: Bot,
        name: "Potenciales",
        path: "/admin/potenciales",
        roles: VENTAS,
      },
      {
        // Interruptor del bot y chat de prueba (sin WhatsApp ni CRM).
        icon: FlaskConical,
        name: "Pruebas del bot",
        path: "/admin/test/bot",
        roles: PRUEBAS_BOT,
      },
      {
        icon: Users2,
        name: "Clientes",
        path: "/admin/customers",
        roles: [...LEGAL_INTERNO, ...VENTAS, DIRECTORA_AREA_MARKETING],
      },
    ],
  },
  {
    label: "Coordinación",
    type: "menu",
    items: [
      {
        icon: LayoutDashboard,
        name: "KPIs",
        path: "/admin/kpis",
        roles: [...LEGAL_INTERNO, ...VENTAS, ...CONTABLE, ...MARKETING],
      },
      {
        // No roles: everyone sees it; the backend only returns each person's boards.
        icon: ListChecks,
        name: "Tareas",
        path: "/admin/workspace",
      },
    ],
  },
  {
    label: "Legal",
    type: "menu",
    items: [
      {
        icon: Scale,
        name: "Casos",
        path: "/admin/legal-cases",
        roles: LEGAL,
      },
      {
        icon: FileText,
        name: "Plantillas de escritos",
        path: "/admin/escritos/plantillas",
        roles: LEGAL_INTERNO,
      },
      {
        icon: FileText,
        name: "Escritos",
        path: "/admin/escritos",
        roles: ESCRITOS_ROLES,
      },
      {
        icon: Wrench,
        name: "Calculadoras",
        roles: LEGAL,
        subItems: [
          {
            name: "RIPTE",
            path: "/admin/calculator/ripte",
            roles: LEGAL_INTERNO,
          },
          { name: "LRT", path: "/admin/calculator/accidents-work" },
          {
            name: "Acc. de Tránsito",
            path: "/admin/calculator/accidents-transit",
            roles: SUPERADMIN,
          },
          {
            name: "Despidos",
            path: "/admin/calculator/dismissal",
            roles: SUPERADMIN,
          },
        ],
      },
      {
        icon: ArrowRightLeft,
        name: "Negociaciones",
        path: "/admin/negotiation",
        roles: LEGAL,
      },
      {
        icon: Handshake,
        name: "Gestor de Cierres",
        path: "/admin/closing-manager",
        roles: LEGAL,
      },
      {
        icon: Receipt,
        name: "Liquidación representantes",
        path: "/admin/closing-manager/liquidaciones",
        roles: LIQUIDACION,
      },
      {
        icon: MessageCircle,
        name: "Consultas",
        path: "/admin/consultations",
        roles: [...LEGAL, ...LEGAL_INTERNO],
      },
    ],
  },
  {
    label: "Finanzas",
    type: "menu",
    items: [
      // "Mi Caja" (/admin/my-cashbox) y "Caja Principal" (/admin/cashbox)
      // quedaron fuera del menú por ahora (05/10/2026): las pantallas y sus
      // datos siguen, solo no se enlazan.
      {
        icon: Receipt,
        name: "Gastos e Ingresos",
        path: "/admin/accounting",
        roles: CONTABLE,
      },
      {
        icon: Vault,
        name: "Caja Contable",
        path: "/admin/caja",
        roles: CAJA_ADMIN_ROLES,
      },
      {
        // Finanzas personales de Agustín: solo él, Jonatan y Santiago (no por rol).
        icon: Lock,
        name: "Caja Agustín privada",
        path: "/admin/caja-privada",
        userIds: CAJA_PRIVADA_USER_IDS,
      },
      {
        // Aportes of Agustín's and Julieta's closings, by Caja Forense / Caja de Abogados.
        icon: Landmark,
        name: "Aportes",
        path: "/admin/aportes",
        roles: CAJA_ADMIN_ROLES,
      },
    ],
  },
  {
    label: "Equipo",
    type: "menu",
    items: [
      // Fuera del menú desde el 05/10/2026 (las pantallas siguen, sin
      // enlace): "Reclutamiento" (/admin/rrhh/recruitment) y "Abogados SRT"
      // (/admin/lawyers). "Representantes" volvió el 13/11/2026 con el ranking de cierres.
      {
        icon: Trophy,
        name: "Representantes",
        path: "/admin/representantes",
        // Mirror of REPRESENTANTES_ROLES in the backend (rrhh/access.ts).
        roles: [...SUPERADMIN, GERENTE_GENERAL_COO, DIRECTORA_AREA_LEGAL, COORDINADOR_LEGAL, ASISTENTE_LEGAL],
      },
      {
        icon: User,
        name: "Equipo",
        path: "/admin/teams",
        roles: TEAM_ACCESS_ROLES,
      },
      {
        icon: Wallet,
        name: "Panel RR.HH.",
        path: "/admin/rrhh/panel",
        roles: RRHH_REPORTS_ACCESS,
      },
      {
        icon: PieChart,
        name: "Reportes RRHH",
        path: "/admin/rrhh/reports",
        roles: RRHH_REPORTS_ACCESS,
      },
    ],
  },
  {
    label: "Recursos",
    type: "menu",
    items: [
      {
        icon: HardDrive,
        name: "Archivos",
        path: "/admin/file-manager",
        // Cada rol ve su parte del bucket (lo resuelve el backend): abogado
        // interno, directora legal y Ventas todo `representantes/`, cada representante su carpeta.
        roles: [...SUPERADMIN, ASISTENTE_LEGAL, DIRECTORA_AREA_LEGAL, ABOGADO_REPRESENTANTE, ...VENTAS],
      },
      {
        // Recursos, Urgencias y Preguntas frecuentes de la app: se editan acá sin publicar la app.
        icon: Smartphone,
        name: "Contenido de la app",
        path: "/admin/app-contenido",
        roles: CONTENIDO_APP,
      },
      {
        // Panel de mantenimiento del árbol de carpetas: health, bootstrap
        // de representantes, backfill de casos sin carpeta y resync
        // individual. La pantalla existía pero no estaba enlazada.
        icon: FolderCog,
        name: "Carpetas MinIO",
        path: "/admin/minio",
        roles: SUPERADMIN,
      },
      {
        // Agente IA por WhatsApp: conversaciones, gestiones y números vinculados.
        // The backend checks superadmin too (agente.routes.ts).
        icon: Bot,
        name: "Agente IA",
        path: "/admin/agente",
        roles: SUPERADMIN,
      },
      {
        // Everything sent through Twilio: stuck or failed messages and resend.
        icon: Send,
        name: "Salida WhatsApp",
        path: "/admin/whatsapp/salida",
        roles: SISTEMAS,
      },
      {
        icon: Pencil,
        name: "Blog",
        path: "/admin/blog",
        roles: MARKETING,
      },
    ],
  },
];

// ── Compat: lista plana para callers que aún esperan MENU_ITEMS / NAV_ITEMS ─

export const MENU_ITEMS: NavItem[] = MENU_SECTIONS.flatMap((s) => s.items);

export const NAV_ITEMS: NavItem[] = MENU_ITEMS;
