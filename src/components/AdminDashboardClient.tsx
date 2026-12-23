"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Clock,
  FilterX,
  Inbox,
  Loader2,
  LogOut,
  MapPin,
  RefreshCw,
  Save,
  Search,
  Tag,
  Ticket as TicketIcon,
  Trash2,
  User,
  Wrench,
  X,
} from "lucide-react";
import {
  DEPARTMENTS,
  PRIORITIES,
  STATUSES,
  formatDateTime,
} from "@/src/lib/constants";
import { createClient } from "@/src/lib/supabase/client";
import type { Ticket, TicketStatus } from "@/src/types/ticket";
import { PriorityBadge, StatusBadge } from "./Badges";
import { RelativeTime } from "./RelativeTime";

type RealtimeState = "connecting" | "live" | "offline";

interface ToastMessage {
  id: number;
  title: string;
  description: string;
  tone: "info" | "success" | "error";
}

export function AdminDashboardClient({
  initialTickets,
  userEmail,
}: {
  initialTickets: Ticket[];
  userEmail: string;
}) {
  const router = useRouter();
  const [tickets, setTickets] = useState<Ticket[]>(initialTickets);
  const [realtimeState, setRealtimeState] =
    useState<RealtimeState>("connecting");
  const [refreshing, setRefreshing] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [priorityFilter, setPriorityFilter] = useState<string>("ALL");
  const [departmentFilter, setDepartmentFilter] = useState<string>("ALL");

  // Modal state
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [editStatus, setEditStatus] = useState<TicketStatus>("Open");
  const [editAssignedTo, setEditAssignedTo] = useState("");
  const [editItNotes, setEditItNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Toast notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (title: string, description: string, tone: ToastMessage["tone"] = "info") => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev.slice(-2), { id, title, description, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4500);
    },
    []
  );

  // Supabase Realtime Subscription
  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel("public-tickets-admin-dashboard")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "tickets",
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const incoming = payload.new as Ticket;
            setTickets((prev) => {
              if (prev.some((t) => t.id === incoming.id)) return prev;
              return [incoming, ...prev];
            });
            pushToast(
              `Tiket Baru: ${incoming.ticket_code}`,
              `${incoming.department} — ${incoming.title}`,
              "info"
            );
          } else if (payload.eventType === "UPDATE") {
            const updated = payload.new as Ticket;
            setTickets((prev) =>
              prev.map((t) => (t.id === updated.id ? updated : t))
            );
          } else if (payload.eventType === "DELETE") {
            const deletedId = (payload.old as { id?: string }).id;
            if (deletedId) {
              setTickets((prev) => prev.filter((t) => t.id !== deletedId));
              setSelectedTicket((prev) =>
                prev?.id === deletedId ? null : prev
              );
            }
          }
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setRealtimeState("live");
        } else if (
          status === "CHANNEL_ERROR" ||
          status === "TIMED_OUT" ||
          status === "CLOSED"
        ) {
          setRealtimeState("offline");
        } else {
          setRealtimeState("connecting");
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [pushToast]);

  // Manual Refresh
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("tickets")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setTickets((data as Ticket[]) ?? []);
      pushToast("Data Diperbarui", "Daftar tiket berhasil disinkronkan.", "success");
    } catch (err) {
      pushToast(
        "Gagal Memuat Ulang",
        err instanceof Error ? err.message : "Terjadi kesalahan koneksi.",
        "error"
      );
    } finally {
      setRefreshing(false);
    }
  };

  // Sign out
  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.replace("/admin/login");
      router.refresh();
    } catch {
      setLoggingOut(false);
    }
  };

  // Modal helpers
  const openTicketModal = (ticket: Ticket) => {
    setSelectedTicket(ticket);
    setEditStatus(ticket.status);
    setEditAssignedTo(ticket.assigned_to ?? "");
    setEditItNotes(ticket.it_notes ?? "");
    setConfirmDelete(false);
    setModalError(null);
  };

  const closeTicketModal = () => {
    if (saving || deleting) return;
    setSelectedTicket(null);
    setConfirmDelete(false);
    setModalError(null);
  };

  // Save update
  const handleSaveTicket = async () => {
    if (!selectedTicket) return;
    setSaving(true);
    setModalError(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("tickets")
        .update({
          status: editStatus,
          assigned_to: editAssignedTo.trim() || null,
          it_notes: editItNotes.trim() || null,
        })
        .eq("id", selectedTicket.id)
        .select("*")
        .single();

      if (error) throw error;
      const updated = data as Ticket;
      setTickets((prev) =>
        prev.map((t) => (t.id === updated.id ? updated : t))
      );
      setSelectedTicket(null);
      pushToast(
        "Tiket Diperbarui",
        `${updated.ticket_code} diubah ke status ${updated.status}.`,
        "success"
      );
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : "Gagal menyimpan perubahan tiket."
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete ticket
  const handleDeleteTicket = async () => {
    if (!selectedTicket) return;
    setDeleting(true);
    setModalError(null);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("tickets")
        .delete()
        .eq("id", selectedTicket.id);

      if (error) throw error;
      const removedCode = selectedTicket.ticket_code;
      setTickets((prev) => prev.filter((t) => t.id !== selectedTicket.id));
      setSelectedTicket(null);
      setConfirmDelete(false);
      pushToast(
        "Tiket Dihapus",
        `Tiket ${removedCode} telah dihapus dari sistem.`,
        "success"
      );
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : "Gagal menghapus tiket."
      );
    } finally {
      setDeleting(false);
    }
  };

  // Close modal with Escape key
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && selectedTicket && !saving && !deleting) {
        setSelectedTicket(null);
        setConfirmDelete(false);
        setModalError(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedTicket, saving, deleting]);

  // Statistics
  const stats = useMemo(() => {
    return {
      total: tickets.length,
      open: tickets.filter((t) => t.status === "Open").length,
      inProgress: tickets.filter((t) => t.status === "In Progress").length,
      resolved: tickets.filter((t) => t.status === "Resolved").length,
    };
  }, [tickets]);

  // Filtered tickets
  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((ticket) => {
      if (statusFilter !== "ALL" && ticket.status !== statusFilter) {
        return false;
      }
      if (priorityFilter !== "ALL" && ticket.priority !== priorityFilter) {
        return false;
      }
      if (departmentFilter !== "ALL" && ticket.department !== departmentFilter) {
        return false;
      }
      if (q) {
        const hay = [
          ticket.ticket_code,
          ticket.reporter_name,
          ticket.title,
          ticket.location,
          ticket.assigned_to ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tickets, searchQuery, statusFilter, priorityFilter, departmentFilter]);

  const hasActiveFilter =
    searchQuery.trim() !== "" ||
    statusFilter !== "ALL" ||
    priorityFilter !== "ALL" ||
    departmentFilter !== "ALL";

  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("ALL");
    setPriorityFilter("ALL");
    setDepartmentFilter("ALL");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-navy-950 via-navy-900 to-navy-800 px-5 sm:px-7 py-5 text-white shadow-sm enterprise-grid-bg">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              Dashboard IT Helpdesk
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${
                realtimeState === "live"
                  ? "bg-emerald-500/20 text-emerald-200 ring-emerald-400/40"
                  : realtimeState === "connecting"
                    ? "bg-amber-500/20 text-amber-200 ring-amber-400/40"
                    : "bg-rose-500/20 text-rose-200 ring-rose-400/40"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  realtimeState === "live"
                    ? "bg-emerald-400 animate-pulse"
                    : realtimeState === "connecting"
                      ? "bg-amber-400"
                      : "bg-rose-400"
                }`}
              />
              {realtimeState === "live"
                ? "Realtime Live"
                : realtimeState === "connecting"
                  ? "Menghubungkan..."
                  : "Realtime Offline"}
            </span>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-slate-300">
            Login sebagai:{" "}
            <span className="font-medium text-white">{userEmail}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white ring-1 ring-white/20 hover:bg-white/20 disabled:opacity-60 transition-colors"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-500/20 px-3.5 py-2 text-xs sm:text-sm font-semibold text-rose-100 ring-1 ring-rose-300/30 hover:bg-rose-500/30 disabled:opacity-60 transition-colors"
          >
            {loggingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogOut className="h-4 w-4" />
            )}
            <span>Keluar</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            label: "Total Tiket",
            value: stats.total,
            filterValue: "ALL",
            icon: TicketIcon,
            accent: "bg-navy-900/10 text-navy-900",
            ring: "border-navy-900 ring-2 ring-navy-900/15",
          },
          {
            label: "Open",
            value: stats.open,
            filterValue: "Open",
            icon: Inbox,
            accent: "bg-blue-50 text-blue-600",
            ring: "border-blue-500 ring-2 ring-blue-500/15",
          },
          {
            label: "In Progress",
            value: stats.inProgress,
            filterValue: "In Progress",
            icon: Wrench,
            accent: "bg-amber-50 text-amber-600",
            ring: "border-amber-500 ring-2 ring-amber-500/15",
          },
          {
            label: "Resolved",
            value: stats.resolved,
            filterValue: "Resolved",
            icon: CheckCircle2,
            accent: "bg-emerald-50 text-emerald-600",
            ring: "border-emerald-500 ring-2 ring-emerald-500/15",
          },
        ].map((card) => {
          const Icon = card.icon;
          const active = statusFilter === card.filterValue;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() =>
                setStatusFilter(
                  active && card.filterValue !== "ALL"
                    ? "ALL"
                    : card.filterValue
                )
              }
              className={`flex items-center justify-between rounded-2xl border bg-white p-4 sm:p-5 text-left shadow-sm transition-all hover:shadow ${
                active ? card.ring : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div>
                <p className="text-xs sm:text-sm font-medium text-slate-500">
                  {card.label}
                </p>
                <p className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  {card.value}
                </p>
              </div>
              <div
                className={`flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl ${card.accent}`}
              >
                <Icon className="h-5 w-5" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="relative lg:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Cari kode tiket, nama pelapor, judul..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
            />
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label="Filter Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
            >
              <option value="ALL">Semua Status</option>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label="Filter Prioritas"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
            >
              <option value="ALL">Semua Prioritas</option>
              {PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <select
              aria-label="Filter Departemen"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
            >
              <option value="ALL">Semua Departemen</option>
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-1 flex items-center justify-end">
            <button
              type="button"
              disabled={!hasActiveFilter}
              onClick={resetFilters}
              title="Reset Filter"
              className="w-full lg:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <FilterX className="h-4 w-4" />
              <span className="lg:hidden">Reset Filter</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
          <span>
            Menampilkan{" "}
            <strong className="text-slate-800">{filteredTickets.length}</strong>{" "}
            dari <strong className="text-slate-800">{tickets.length}</strong>{" "}
            tiket
          </span>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-navy-800 hover:underline"
            >
              Hapus semua filter
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {filteredTickets.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <Inbox className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900">
            {tickets.length === 0
              ? "Belum Ada Tiket Masuk"
              : "Tidak Ada Tiket yang Cocok"}
          </h3>
          <p className="mt-1 text-sm text-slate-500 max-w-sm mx-auto">
            {tickets.length === 0
              ? "Tiket baru dari staf hotel akan muncul di sini secara otomatis tanpa perlu refresh."
              : "Coba ubah kata kunci pencarian atau filter status, prioritas, dan departemen."}
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800 transition-colors"
            >
              <FilterX className="h-3.5 w-3.5" />
              Reset Filter
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden md:block rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Kode</th>
                    <th className="px-5 py-3.5">Kendala &amp; Lokasi</th>
                    <th className="px-5 py-3.5">Pelapor</th>
                    <th className="px-5 py-3.5">Prioritas</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Teknisi</th>
                    <th className="px-5 py-3.5">Waktu</th>
                    <th className="px-5 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredTickets.map((ticket) => (
                    <tr
                      key={ticket.id}
                      onClick={() => openTicketModal(ticket)}
                      className="cursor-pointer hover:bg-slate-50/90 transition-colors"
                    >
                      <td className="px-5 py-4 align-top whitespace-nowrap">
                        <span className="font-mono text-xs font-bold text-navy-900 bg-navy-900/5 px-2 py-1 rounded-md">
                          {ticket.ticket_code}
                        </span>
                      </td>
                      <td className="px-5 py-4 align-top max-w-xs">
                        <p className="font-semibold text-slate-900 line-clamp-1">
                          {ticket.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">
                          {ticket.category} &bull; {ticket.location}
                        </p>
                      </td>
                      <td className="px-5 py-4 align-top whitespace-nowrap">
                        <p className="font-medium text-slate-900">
                          {ticket.reporter_name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {ticket.department}
                        </p>
                      </td>
                      <td className="px-5 py-4 align-top whitespace-nowrap">
                        <PriorityBadge priority={ticket.priority} />
                      </td>
                      <td className="px-5 py-4 align-top whitespace-nowrap">
                        <StatusBadge status={ticket.status} />
                      </td>
                      <td className="px-5 py-4 align-top whitespace-nowrap text-xs">
                        {ticket.assigned_to ? (
                          <span className="font-medium text-slate-800">
                            {ticket.assigned_to}
                          </span>
                        ) : (
                          <span className="italic text-slate-400">
                            Belum ditugaskan
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 align-top whitespace-nowrap text-xs text-slate-500">
                        <RelativeTime isoDate={ticket.created_at} />
                      </td>
                      <td className="px-5 py-4 align-top text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openTicketModal(ticket);
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-navy-900 hover:text-white hover:border-navy-900 transition-colors"
                        >
                          Kelola
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List View */}
          <div className="md:hidden space-y-3">
            {filteredTickets.map((ticket) => (
              <div
                key={ticket.id}
                onClick={() => openTicketModal(ticket)}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm active:bg-slate-50 transition-colors space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-navy-900 bg-navy-900/5 px-2 py-1 rounded-md">
                    {ticket.ticket_code}
                  </span>
                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    <PriorityBadge priority={ticket.priority} />
                    <StatusBadge status={ticket.status} />
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900 leading-snug">
                    {ticket.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {ticket.category} &bull; {ticket.location}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <div>
                    <span className="font-semibold text-slate-800">
                      {ticket.reporter_name}
                    </span>{" "}
                    <span className="text-slate-400">({ticket.department})</span>
                  </div>
                  <span className="text-slate-400">
                    <RelativeTime isoDate={ticket.created_at} />
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500 flex items-center gap-1.5">
                    <Wrench className="h-3.5 w-3.5 text-slate-400" />
                    {ticket.assigned_to || "Belum ditugaskan"}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openTicketModal(ticket);
                    }}
                    className="rounded-lg bg-navy-900 px-3.5 py-1.5 text-xs font-semibold text-white"
                  >
                    Detail / Update
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Detail & Edit Modal */}
      {selectedTicket && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-0 sm:p-4"
          onClick={closeTicketModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ticket-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-in-up w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200 flex flex-col"
          >
            {/* Modal Header */}
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200 bg-navy-950 px-5 sm:px-6 py-4 text-white">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-bold text-sky-300">
                    {selectedTicket.ticket_code}
                  </span>
                  <PriorityBadge priority={selectedTicket.priority} />
                </div>
                <h2
                  id="ticket-modal-title"
                  className="mt-1 text-base sm:text-lg font-bold leading-snug"
                >
                  {selectedTicket.title}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Tutup detail tiket"
                onClick={closeTicketModal}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 space-y-5">
              {modalError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{modalError}</span>
                </div>
              )}

              {/* Ticket Meta */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs sm:text-sm">
                <div className="flex items-start gap-2">
                  <User className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div>
                    <span className="text-xs text-slate-500">Pelapor</span>
                    <p className="font-semibold text-slate-900">
                      {selectedTicket.reporter_name} ({selectedTicket.department}
                      )
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div>
                    <span className="text-xs text-slate-500">Lokasi</span>
                    <p className="font-semibold text-slate-900">
                      {selectedTicket.location}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Tag className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div>
                    <span className="text-xs text-slate-500">Kategori</span>
                    <p className="font-semibold text-slate-900">
                      {selectedTicket.category}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div>
                    <span className="text-xs text-slate-500">Dilaporkan</span>
                    <p className="font-medium text-slate-800">
                      {formatDateTime(selectedTicket.created_at)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Deskripsi Masalah
                </span>
                <p className="rounded-xl border border-slate-200 bg-white p-3.5 text-sm leading-relaxed text-slate-700 whitespace-pre-line">
                  {selectedTicket.description}
                </p>
              </div>

              {/* Editable IT Section */}
              <div className="border-t border-slate-200 pt-5 space-y-4">
                <h3 className="text-sm font-bold text-navy-950">
                  Tindak Lanjut Tim IT
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="modal-status"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Status Tiket
                    </label>
                    <select
                      id="modal-status"
                      value={editStatus}
                      onChange={(e) =>
                        setEditStatus(e.target.value as TicketStatus)
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
                    >
                      {STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="modal-assigned"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Assigned To (Nama Teknisi)
                    </label>
                    <input
                      id="modal-assigned"
                      type="text"
                      placeholder="Contoh: Budi Santoso"
                      value={editAssignedTo}
                      onChange={(e) => setEditAssignedTo(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="modal-notes"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    IT Notes (Catatan Penanganan — terlihat di halaman tracking)
                  </label>
                  <textarea
                    id="modal-notes"
                    rows={3}
                    placeholder="Tulis progres pengecekan, tindakan perbaikan, atau estimasi selesai..."
                    value={editItNotes}
                    onChange={(e) => setEditItNotes(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20 resize-y"
                  />
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="sticky bottom-0 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 sm:px-6 py-4">
              {confirmDelete ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-rose-700">
                    Yakin hapus tiket ini?
                  </span>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleDeleteTicket}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                  >
                    {deleting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    Ya, Hapus
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hapus Tiket</span>
                </button>
              )}

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={closeTicketModal}
                  disabled={saving || deleting}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60 transition-colors"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={handleSaveTicket}
                  disabled={saving || deleting}
                  className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60 transition-colors shadow-sm"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      <span>Simpan Perubahan</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Realtime & Feedback Toasts */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`animate-fade-in-up pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg text-sm ${
                toast.tone === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                  : toast.tone === "error"
                    ? "border-rose-200 bg-rose-50 text-rose-950"
                    : "border-sky-200 bg-white text-slate-900"
              }`}
            >
              {toast.tone === "success" ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : toast.tone === "error" ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              ) : (
                <Bell className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-bold text-xs">{toast.title}</p>
                <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">
                  {toast.description}
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup notifikasi"
                onClick={() =>
                  setToasts((prev) => prev.filter((item) => item.id !== toast.id))
                }
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
