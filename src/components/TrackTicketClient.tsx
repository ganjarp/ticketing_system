"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  Check,
  Clock,
  FilePlus2,
  Loader2,
  MapPin,
  MessageSquareText,
  Search,
  Tag,
  User,
  Wrench,
} from "lucide-react";
import { STATUSES, STATUS_META, formatDateTime } from "@/src/lib/constants";
import { createClient } from "@/src/lib/supabase/client";
import type { Ticket } from "@/src/types/ticket";
import { PriorityBadge, StatusBadge } from "./Badges";
import { SetupNotice } from "./SetupNotice";

export function TrackTicketClient({
  configured,
  initialCode = "",
  initialTicket = null,
  initialNotFoundCode = null,
  initialError = null,
}: {
  configured: boolean;
  initialCode?: string;
  initialTicket?: Ticket | null;
  initialNotFoundCode?: string | null;
  initialError?: string | null;
}) {
  const [codeInput, setCodeInput] = useState(initialCode.toUpperCase());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [notFoundCode, setNotFoundCode] = useState<string | null>(
    initialNotFoundCode
  );
  const [ticket, setTicket] = useState<Ticket | null>(initialTicket);

  const searchTicket = async (rawCode: string) => {
    const normalized = rawCode.trim().toUpperCase();
    setError(null);
    setNotFoundCode(null);

    if (!normalized) {
      setError("Masukkan kode tiket terlebih dahulu (contoh: IT-2026-001).");
      return;
    }

    if (!configured) {
      setError(
        "Supabase belum dikonfigurasi. Lengkapi file .env.local terlebih dahulu."
      );
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: queryError } = await supabase
        .from("tickets")
        .select("*")
        .ilike("ticket_code", normalized)
        .maybeSingle();

      if (queryError) {
        throw queryError;
      }

      if (!data) {
        setTicket(null);
        setNotFoundCode(normalized);
      } else {
        setTicket(data as Ticket);
      }
    } catch (err) {
      setTicket(null);
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengambil data tiket. Silakan coba beberapa saat lagi."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void searchTicket(codeInput);
  };

  const currentStep = ticket ? (STATUS_META[ticket.status]?.stepIndex ?? 0) : -1;

  return (
    <div className="space-y-6">
      {!configured && <SetupNotice context="pelacakan status tiket" />}

      {/* Search Card */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm"
      >
        <label
          htmlFor="ticket-code-input"
          className="block text-sm font-bold text-slate-900 mb-2"
        >
          Cari Berdasarkan Kode Tiket
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              id="ticket-code-input"
              type="text"
              placeholder="Contoh: IT-2026-001"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
              className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-3 font-mono text-sm uppercase tracking-wider text-slate-900 placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !configured}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-6 py-3 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Mencari...</span>
              </>
            ) : (
              <>
                <Search className="h-4 w-4" />
                <span>Lacak Tiket</span>
              </>
            )}
          </button>
        </div>
        <p className="mt-2.5 text-xs text-slate-500">
          Kode tiket diberikan setelah Anda mengirim formulir laporan gangguan
          IT.
        </p>
      </form>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Not Found State */}
      {notFoundCode && (
        <div className="animate-fade-in-up rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <Search className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900">
            Tiket Tidak Ditemukan
          </h3>
          <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
            Kami tidak menemukan laporan dengan kode{" "}
            <span className="font-mono font-semibold text-slate-800">
              {notFoundCode}
            </span>
            . Pastikan penulisan kode sudah benar atau buat laporan baru.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 transition-colors"
          >
            <FilePlus2 className="h-4 w-4" />
            <span>Buat Tiket Baru</span>
          </Link>
        </div>
      )}

      {/* Ticket Result Card */}
      {ticket && (
        <div className="animate-fade-in-up rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-navy-950 via-navy-900 to-navy-800 px-5 sm:px-7 py-5 text-white">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-widest text-sky-300">
                  Kode Tiket
                </span>
                <h2 className="font-mono text-2xl font-bold tracking-wider">
                  {ticket.ticket_code}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={ticket.status} />
                <PriorityBadge priority={ticket.priority} />
              </div>
            </div>
            <p className="mt-3 text-base font-semibold text-white">
              {ticket.title}
            </p>
          </div>

          <div className="p-5 sm:p-7 space-y-6">
            {/* Status Stepper */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                Progres Penanganan
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {STATUSES.map((status, index) => {
                  const isCompleted = index < currentStep;
                  const isActive = index === currentStep;
                  return (
                    <div
                      key={status}
                      className={`rounded-xl border p-3 transition-colors ${
                        isActive
                          ? "border-navy-900 bg-navy-900/5"
                          : isCompleted
                            ? "border-emerald-200 bg-emerald-50/70"
                            : "border-slate-200 bg-slate-50/60"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            isCompleted
                              ? "bg-emerald-600 text-white"
                              : isActive
                                ? "bg-navy-900 text-white"
                                : "bg-slate-200 text-slate-500"
                          }`}
                        >
                          {isCompleted ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            index + 1
                          )}
                        </span>
                        <span
                          className={`text-xs font-bold ${
                            isActive || isCompleted
                              ? "text-slate-900"
                              : "text-slate-400"
                          }`}
                        >
                          {status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-xs text-slate-600">
                {STATUS_META[ticket.status]?.summary}
              </p>
            </div>

            {/* Technician & IT Notes Highlight */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <Wrench className="h-4 w-4 text-navy-700" />
                  <span>Teknisi yang Menangani</span>
                </div>
                <p className="mt-2 text-sm font-bold text-slate-900">
                  {ticket.assigned_to?.trim() || "Menunggu penugasan teknisi IT"}
                </p>
              </div>

              <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-800">
                  <MessageSquareText className="h-4 w-4 text-sky-600" />
                  <span>Catatan Tim IT</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-800 whitespace-pre-line">
                  {ticket.it_notes?.trim() ||
                    "Belum ada catatan terbaru dari tim IT."}
                </p>
              </div>
            </div>

            {/* Metadata Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 border-t border-slate-100 pt-5 text-sm">
              <div className="flex items-start gap-2.5">
                <User className="mt-0.5 h-4 w-4 text-slate-400 shrink-0" />
                <div>
                  <span className="block text-xs text-slate-500">
                    Pelapor / Departemen
                  </span>
                  <span className="font-semibold text-slate-900">
                    {ticket.reporter_name}
                  </span>
                  <span className="block text-xs text-slate-600">
                    {ticket.department}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 text-slate-400 shrink-0" />
                <div>
                  <span className="block text-xs text-slate-500">
                    Lokasi / Kamar
                  </span>
                  <span className="font-semibold text-slate-900">
                    {ticket.location}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Tag className="mt-0.5 h-4 w-4 text-slate-400 shrink-0" />
                <div>
                  <span className="block text-xs text-slate-500">Kategori</span>
                  <span className="font-semibold text-slate-900">
                    {ticket.category}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 text-slate-400 shrink-0" />
                <div>
                  <span className="block text-xs text-slate-500">
                    Waktu Dilaporkan
                  </span>
                  <span className="font-medium text-slate-800">
                    {formatDateTime(ticket.created_at)}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 text-slate-400 shrink-0" />
                <div>
                  <span className="block text-xs text-slate-500">
                    Pembaruan Terakhir
                  </span>
                  <span className="font-medium text-slate-800">
                    {formatDateTime(ticket.updated_at)}
                  </span>
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="border-t border-slate-100 pt-5">
              <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Deskripsi Laporan
              </span>
              <p className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm leading-relaxed text-slate-700 whitespace-pre-line">
                {ticket.description}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
