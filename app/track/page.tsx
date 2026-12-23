import { Suspense } from "react";
import { Loader2, SearchCheck } from "lucide-react";
import { TrackTicketClient } from "@/src/components/TrackTicketClient";
import { isSupabaseConfigured } from "@/src/lib/supabase/config";
import { createClient } from "@/src/lib/supabase/server";
import type { Ticket } from "@/src/types/ticket";

async function TrackContent({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const params = await searchParams;
  const configured = isSupabaseConfigured();
  const initialCode =
    typeof params.code === "string" ? params.code.trim().toUpperCase() : "";

  let initialTicket: Ticket | null = null;
  let initialNotFoundCode: string | null = null;
  let initialError: string | null = null;

  if (configured && initialCode) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("tickets")
        .select("*")
        .ilike("ticket_code", initialCode)
        .maybeSingle();

      if (error) {
        initialError = error.message;
      } else if (!data) {
        initialNotFoundCode = initialCode;
      } else {
        initialTicket = data as Ticket;
      }
    } catch (err) {
      initialError =
        err instanceof Error
          ? err.message
          : "Gagal mengambil data tiket dari Supabase.";
    }
  }

  return (
    <TrackTicketClient
      key={initialCode || "empty"}
      configured={configured}
      initialCode={initialCode}
      initialTicket={initialTicket}
      initialNotFoundCode={initialNotFoundCode}
      initialError={initialError}
    />
  );
}

export default function TrackPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  return (
    <div>
      {/* Header Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 text-white enterprise-grid-bg">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10">
          <span className="inline-flex items-center gap-2 rounded-full bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-200 ring-1 ring-sky-400/30">
            <SearchCheck className="h-3.5 w-3.5" />
            Pelacakan Status Tiket
          </span>
          <h1 className="mt-4 text-2xl sm:text-3xl font-bold tracking-tight">
            Cek Progres Laporan Anda
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-300 max-w-xl">
            Masukkan kode tiket untuk melihat status terkini, teknisi yang
            menangani, serta catatan dari tim IT Hotel.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
        <Suspense
          fallback={
            <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-10 text-sm text-slate-500 shadow-sm">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-navy-900" />
              Memuat halaman pelacakan...
            </div>
          }
        >
          <TrackContent searchParams={searchParams} />
        </Suspense>
      </section>
    </div>
  );
}
