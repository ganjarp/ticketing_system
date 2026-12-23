import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AlertCircle, Loader2 } from "lucide-react";
import { AdminDashboardClient } from "@/src/components/AdminDashboardClient";
import { SetupNotice } from "@/src/components/SetupNotice";
import { isSupabaseConfigured } from "@/src/lib/supabase/config";
import { createClient } from "@/src/lib/supabase/server";
import type { Ticket } from "@/src/types/ticket";

async function AdminDashboardLoader() {
  // Pastikan route /admin selalu menunggu request baru (dynamic & fresh)
  // sehingga pemanggilan auth/DB & waktu saat ini tidak dijalankan saat prerender.
  await connection();

  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <SetupNotice context="Dashboard Admin IT" />
      </div>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const { data, error } = await supabase
    .from("tickets")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-900 shadow-sm">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div>
            <h2 className="text-base font-bold">
              Gagal Memuat Data Tiket dari Supabase
            </h2>
            <p className="mt-1 text-sm text-rose-800">{error.message}</p>
            <p className="mt-2 text-xs text-rose-700">
              Pastikan script{" "}
              <code className="rounded bg-rose-200/70 px-1.5 py-0.5 font-mono">
                supabase/schema.sql
              </code>{" "}
              sudah dijalankan di SQL Editor Supabase Anda.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AdminDashboardClient
      initialTickets={(data as Ticket[]) ?? []}
      userEmail={user.email ?? "Admin IT"}
    />
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-14 text-sm text-slate-500 shadow-sm">
            <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-navy-900" />
            Memuat Dashboard IT Helpdesk...
          </div>
        </div>
      }
    >
      <AdminDashboardLoader />
    </Suspense>
  );
}
