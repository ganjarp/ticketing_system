import type {
  TicketCategory,
  TicketDepartment,
  TicketPriority,
  TicketStatus,
} from "@/src/types/ticket";

export const DEPARTMENTS: readonly TicketDepartment[] = [
  "Front Office",
  "Housekeeping",
  "F&B",
  "Engineering",
  "Sales & Marketing",
  "HRD",
  "Accounting",
  "Lainnya",
] as const;

export const CATEGORIES: readonly TicketCategory[] = [
  "Jaringan/WiFi",
  "Komputer/PC",
  "Printer",
  "Telepon/PABX",
  "Software/VHP",
  "CCTV",
  "Lainnya",
] as const;

export const PRIORITIES: readonly TicketPriority[] = [
  "Low",
  "Medium",
  "High",
  "Critical",
] as const;

export const STATUSES: readonly TicketStatus[] = [
  "Open",
  "In Progress",
  "Resolved",
  "Closed",
] as const;

export const PRIORITY_META: Record<
  TicketPriority,
  {
    label: string;
    description: string;
    badgeClass: string;
    dotClass: string;
  }
> = {
  Low: {
    label: "Low",
    description: "Tidak mendesak",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
    dotClass: "bg-slate-400",
  },
  Medium: {
    label: "Medium",
    description: "Perlu ditangani normal",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
    dotClass: "bg-sky-500",
  },
  High: {
    label: "High",
    description: "Mengganggu operasional",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    dotClass: "bg-amber-500",
  },
  Critical: {
    label: "Critical",
    description: "Darurat / layanan terhenti",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    dotClass: "bg-rose-500",
  },
};

export const STATUS_META: Record<
  TicketStatus,
  {
    label: string;
    badgeClass: string;
    dotClass: string;
    stepIndex: number;
    summary: string;
  }
> = {
  Open: {
    label: "Open",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
    dotClass: "bg-blue-500",
    stepIndex: 0,
    summary: "Laporan diterima dan menunggu antrean penanganan tim IT.",
  },
  "In Progress": {
    label: "In Progress",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    dotClass: "bg-amber-500",
    stepIndex: 1,
    summary: "Teknisi IT sedang memeriksa dan menangani kendala Anda.",
  },
  Resolved: {
    label: "Resolved",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dotClass: "bg-emerald-500",
    stepIndex: 2,
    summary: "Kendala telah selesai ditangani oleh tim IT.",
  },
  Closed: {
    label: "Closed",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-300",
    dotClass: "bg-slate-500",
    stepIndex: 3,
    summary: "Tiket telah ditutup dan diarsipkan.",
  },
};

export function formatDateTime(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

export function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Baru saja";
  if (diffMins < 60) return `${diffMins} menit lalu`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} hari lalu`;
  return formatDateTime(isoDate);
}
