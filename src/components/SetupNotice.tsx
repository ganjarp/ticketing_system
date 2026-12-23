import { AlertTriangle, Database, Terminal } from "lucide-react";

export function SetupNotice({ context = "aplikasi" }: { context?: string }) {
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 sm:p-6 text-amber-950 shadow-sm">
      <div className="flex items-start gap-3.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="space-y-3 text-sm">
          <div>
            <h2 className="text-base font-bold text-amber-950">
              Koneksi Supabase Belum Dikonfigurasi
            </h2>
            <p className="mt-1 text-amber-900/90 leading-relaxed">
              Untuk mengaktifkan {context}, silakan hubungkan proyek Supabase
              Anda dengan dua langkah singkat berikut:
            </p>
          </div>
          <ol className="space-y-2 text-amber-950">
            <li className="flex items-start gap-2.5">
              <Database className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>
                Buka Supabase Dashboard &rarr; <strong>SQL Editor</strong>, lalu
                jalankan isi file{" "}
                <code className="rounded bg-amber-200/70 px-1.5 py-0.5 font-mono text-xs">
                  supabase/schema.sql
                </code>
                .
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Terminal className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>
                Isi{" "}
                <code className="rounded bg-amber-200/70 px-1.5 py-0.5 font-mono text-xs">
                  NEXT_PUBLIC_SUPABASE_URL
                </code>{" "}
                dan{" "}
                <code className="rounded bg-amber-200/70 px-1.5 py-0.5 font-mono text-xs">
                  NEXT_PUBLIC_SUPABASE_ANON_KEY
                </code>{" "}
                pada file{" "}
                <code className="rounded bg-amber-200/70 px-1.5 py-0.5 font-mono text-xs">
                  .env.local
                </code>
                , lalu restart server dev.
              </span>
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
}
