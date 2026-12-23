import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Headset,
  SearchCheck,
  ShieldAlert,
  Wifi,
} from "lucide-react";
import { TicketForm } from "@/src/components/TicketForm";
import { isSupabaseConfigured } from "@/src/lib/supabase/config";

export default function HomePage() {
  const configured = isSupabaseConfigured();

  return (
    <div>
      {/* Enterprise Navy Hero Header */}
      <section className="relative overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 text-white enterprise-grid-bg">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-200 ring-1 ring-sky-400/30">
              <Headset className="h-3.5 w-3.5" />
              Layanan Staf Hotel &bull; Tanpa Perlu Login
            </span>
            <h1 className="mt-4 text-2xl sm:text-4xl font-bold tracking-tight leading-tight">
              Laporkan Kendala IT Secara Cepat &amp; Terpantau
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
              Sampaikan gangguan jaringan, printer, komputer, telepon PABX, atau
              sistem VHP langsung ke tim IT Hotel. Anda akan menerima kode tiket
              unik untuk melacak progres perbaikan secara real-time.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Form Column */}
          <div className="lg:col-span-8">
            <TicketForm configured={configured} />
          </div>

          {/* Info Sidebar */}
          <aside className="lg:col-span-4 space-y-5">
            {/* Quick Tracking Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2.5 text-navy-900">
                <SearchCheck className="h-5 w-5 text-sky-600" />
                <h3 className="text-sm font-bold">Sudah Memiliki Kode Tiket?</h3>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Pantau status penanganan terkini, nama teknisi yang bertugas,
                dan catatan perbaikan dari tim IT.
              </p>
              <Link
                href="/track"
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-navy-900/20 bg-navy-900/5 px-4 py-2.5 text-sm font-semibold text-navy-900 hover:bg-navy-900/10 transition-colors"
              >
                <span>Cek Status Tiket</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {/* Priority SLA Guide */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3.5">
              <div className="flex items-center gap-2.5 text-navy-900">
                <Clock className="h-5 w-5 text-amber-600" />
                <h3 className="text-sm font-bold">Panduan Tingkat Prioritas</h3>
              </div>
              <ul className="space-y-2.5 text-xs text-slate-600">
                <li className="flex items-start gap-2.5">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-rose-500" />
                  <span>
                    <strong className="text-slate-800">Critical:</strong> Sistem
                    utama lumpuh (VHP down, internet lobby mati total, PABX
                    mati).
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-amber-500" />
                  <span>
                    <strong className="text-slate-800">High:</strong> Mengganggu
                    layanan tamu (printer check-in error, WiFi area tamu mati).
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-sky-500" />
                  <span>
                    <strong className="text-slate-800">Medium:</strong>{" "}
                    Gangguan perangkat kerja dengan alternatif sementara.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-slate-400" />
                  <span>
                    <strong className="text-slate-800">Low:</strong> Permintaan
                    non-mendesak atau pengecekan rutin.
                  </span>
                </li>
              </ul>
            </div>

            {/* Emergency Contact */}
            <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-5 space-y-2">
              <div className="flex items-center gap-2 text-rose-800">
                <ShieldAlert className="h-5 w-5" />
                <h3 className="text-sm font-bold">Darurat Operasional?</h3>
              </div>
              <p className="text-xs leading-relaxed text-rose-900/90">
                Untuk gangguan kritikal saat jam sibuk check-in / event banquet,
                segera hubungi IT On-Duty di Ext.{" "}
                <strong className="font-mono">1099</strong> setelah membuat
                tiket.
              </p>
              <div className="pt-1 flex items-center gap-2 text-[11px] font-medium text-rose-700">
                <Wifi className="h-3.5 w-3.5" />
                <span>Dukungan operasional hotel 24 jam</span>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
