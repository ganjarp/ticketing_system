import { AdminLoginClient } from "@/src/components/AdminLoginClient";
import { isSupabaseConfigured } from "@/src/lib/supabase/config";

export default function AdminLoginPage() {
  return <AdminLoginClient configured={isSupabaseConfigured()} />;
}
