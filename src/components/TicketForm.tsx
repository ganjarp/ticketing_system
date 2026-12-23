"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  FilePlus2,
  Loader2,
  Send,
} from "lucide-react";
import {
  CATEGORIES,
  DEPARTMENTS,
  PRIORITIES,
  PRIORITY_META,
  formatDateTime,
} from "@/src/lib/constants";
import { createClient } from "@/src/lib/supabase/client";
import type {
  TicketCategory,
  TicketDepartment,
  TicketPriority,
} from "@/src/types/ticket";
import { PriorityBadge, StatusBadge } from "./Badges";
import { SetupNotice } from "./SetupNotice";

interface CreatedTicketSummary {
  ticket_code: string;
  title: string;
  department: string;
  location: string;
  priority: TicketPriority;
  created_at: string;
}

const INITIAL_FORM = {
  reporter_name: "",
  department: "Front Office" as TicketDepartment,
  location: "",
  category: "Jaringan/WiFi" as TicketCategory,
  priority: "Medium" as TicketPriority,
  title: "",
  description: "",
};

export function TicketForm({ configured }: { configured: boolean }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdTicket, setCreatedTicket] =
    useState<CreatedTicketSummary | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!configured) {
      setError(
        "Koneksi database Supabase belum dikonfigurasi. Lengkapi file .env.local terlebih dahulu."
      );
      return;
    }

    const reporterName = form.reporter_name.trim();
    const location = form.location.trim();
    const title = form.title.trim();
    const description = form.description.trim();

    if (!reporterName || !location || !title || !description) {
      setError("Mohon lengkapi seluruh kolom bertanda bintang (*).");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { data, error: insertError } = await supabase
        .from("tickets")
        .insert({
          reporter_name: reporterName,
          department: form.department,
          location,
          category: form.category,
          priority: form.priority,
          title,
          description,
        })
        .select("ticket_code, title, department, location, priority, created_at")
        .single();

      if (insertError) {
        throw insertError;
      }

      setCreatedTicket(data as CreatedTicketSummary);
      setCopied(false);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengirim tiket. Silakan coba lagi.";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!createdTicket) return;
    try {
      await navigator.clipboard.writeText(createdTicket.ticket_code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback untuk browser lama / non-HTTPS lokal
      const textarea = document.createElement("textarea");
      textarea.value = createdTicket.ticket_code;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setCreatedTicket(null);
    setError(null);
    setCopied(false);
  };

  if (createdTicket) {
    return (
      <div className="animate-fade-in-up rounded-2xl border border-emerald-200 bg-white shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-navy-950 via-navy-900 to-navy-800 px-6 py-7 text-white text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20 ring-2 ring-emerald-400/50 text-emerald-300">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
            Tiket Berhasil Dibuat
          </h2>
          <p className="mt-1.5 text-sm text-slate-300 max-w-md mx-auto">
            Laporan Anda telah diterima tim IT Hotel. Simpan kode tiket berikut
            untuk memantau status penanganan.
          </p>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Ticket Code Highlight */}
          <div className="rounded-xl border-2 border-dashed border-sky-200 bg-sky-50/60 p-5 text-center">
            <span className="text-xs font-semibold uppercase tracking-widest text-slate-500">
              Kode Tiket Unik Anda
            </span>
            <div className="mt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <span className="font-mono text-3xl sm:text-4xl font-bold tracking-wider text-navy-950">
                {createdTicket.ticket_code}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-all ${
                  copied
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "bg-navy-900 text-white hover:bg-navy-800 shadow-sm"
                }`}
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Tersalin!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Salin Kode</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Summary Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm">
            <div>
              <span className="text-xs font-medium text-slate-500">
                Judul Laporan
              </span>
              <p className="mt-0.5 font-semibold text-slate-900">
                {createdTicket.title}
              </p>
            </div>
            <div>
              <span className="text-xs font-medium text-slate-500">
                Departemen &amp; Lokasi
              </span>
              <p className="mt-0.5 font-medium text-slate-800">
                {createdTicket.department} &bull; {createdTicket.location}
              </p>
            </div>
            <div>
              <span className="text-xs font-medium text-slate-500">
                Status &amp; Prioritas
              </span>
              <div className="mt-1 flex items-center gap-2">
                <StatusBadge status="Open" />
                <PriorityBadge priority={createdTicket.priority} />
              </div>
            </div>
            <div>
              <span className="text-xs font-medium text-slate-500">
                Waktu Laporan
              </span>
              <p className="mt-0.5 font-medium text-slate-800">
                {formatDateTime(createdTicket.created_at)}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <Link
              href={`/track?code=${encodeURIComponent(createdTicket.ticket_code)}`}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-3 text-sm font-semibold text-white hover:bg-navy-800 transition-colors shadow-sm"
            >
              <span>Lacak Status Tiket</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <FilePlus2 className="h-4 w-4" />
              <span>Buat Laporan Baru</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {!configured && <SetupNotice context="pengiriman tiket" />}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 shadow-sm space-y-6"
      >
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-lg font-bold text-slate-900">
            Formulir Laporan Gangguan IT
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Isi detail kendala selengkap mungkin agar teknisi dapat menangani
            lebih cepat.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Row 1: Reporter & Department */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          <div>
            <label
              htmlFor="reporter_name"
              className="block text-sm font-semibold text-slate-800 mb-1.5"
            >
              Nama Pelapor <span className="text-rose-500">*</span>
            </label>
            <input
              id="reporter_name"
              type="text"
              required
              placeholder="Contoh: Rina Wijaya"
              value={form.reporter_name}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, reporter_name: e.target.value }))
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20 transition"
            />
          </div>

          <div>
            <label
              htmlFor="department"
              className="block text-sm font-semibold text-slate-800 mb-1.5"
            >
              Departemen <span className="text-rose-500">*</span>
            </label>
            <select
              id="department"
              required
              value={form.department}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  department: e.target.value as TicketDepartment,
                }))
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20 transition"
            >
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 2: Location & Category */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          <div>
            <label
              htmlFor="location"
              className="block text-sm font-semibold text-slate-800 mb-1.5"
            >
              Lokasi / Nomor Kamar <span className="text-rose-500">*</span>
            </label>
            <input
              id="location"
              type="text"
              required
              placeholder="Contoh: Kamar 308 / Counter FO-2"
              value={form.location}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, location: e.target.value }))
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20 transition"
            />
          </div>

          <div>
            <label
              htmlFor="category"
              className="block text-sm font-semibold text-slate-800 mb-1.5"
            >
              Kategori Masalah <span className="text-rose-500">*</span>
            </label>
            <select
              id="category"
              required
              value={form.category}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  category: e.target.value as TicketCategory,
                }))
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20 transition"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 3: Priority Selector */}
        <div>
          <span className="block text-sm font-semibold text-slate-800 mb-2">
            Tingkat Prioritas <span className="text-rose-500">*</span>
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {PRIORITIES.map((level) => {
              const meta = PRIORITY_META[level];
              const selected = form.priority === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({ ...prev, priority: level }))
                  }
                  className={`flex flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                    selected
                      ? "border-navy-900 bg-navy-900/5 ring-2 ring-navy-900/20"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
                    <span
                      className={`h-2 w-2 rounded-full ${meta.dotClass}`}
                    />
                    {meta.label}
                  </span>
                  <span className="mt-0.5 text-[11px] leading-snug text-slate-500">
                    {meta.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 4: Title */}
        <div>
          <label
            htmlFor="title"
            className="block text-sm font-semibold text-slate-800 mb-1.5"
          >
            Judul Kendala <span className="text-rose-500">*</span>
          </label>
          <input
            id="title"
            type="text"
            required
            maxLength={140}
            placeholder="Ringkasan singkat masalah (contoh: WiFi lantai 3 terputus)"
            value={form.title}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, title: e.target.value }))
            }
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20 transition"
          />
        </div>

        {/* Row 5: Description */}
        <div>
          <label
            htmlFor="description"
            className="block text-sm font-semibold text-slate-800 mb-1.5"
          >
            Deskripsi Lengkap <span className="text-rose-500">*</span>
          </label>
          <textarea
            id="description"
            required
            rows={4}
            placeholder="Jelaskan kronologi, pesan error yang muncul, atau langkah yang sudah dicoba..."
            value={form.description}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, description: e.target.value }))
            }
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20 transition resize-y"
          />
        </div>

        {/* Submit */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <p className="text-xs text-slate-500">
            Kode tiket akan dibuat otomatis setelah laporan dikirim.
          </p>
          <button
            type="submit"
            disabled={submitting || !configured}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Mengirim Tiket...</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                <span>Kirim Laporan Tiket</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
