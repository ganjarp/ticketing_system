-- =============================================================================
-- IT Helpdesk & Ticketing System (Hotel Enterprise) - Supabase Schema
-- Jalankan seluruh script ini di Supabase Dashboard -> SQL Editor
-- =============================================================================

-- 1. Sequence untuk penomoran tiket otomatis (IT-YYYY-001, IT-YYYY-002, ...)
CREATE SEQUENCE IF NOT EXISTS public.ticket_code_seq
  START WITH 1
  INCREMENT BY 1
  NO MINVALUE
  NO MAXVALUE
  CACHE 1;

-- 2. Tabel utama: public.tickets
CREATE TABLE IF NOT EXISTS public.tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_code text UNIQUE NOT NULL,
  reporter_name text NOT NULL,
  department text NOT NULL,
  location text NOT NULL,
  category text NOT NULL,
  priority text NOT NULL DEFAULT 'Medium'
    CHECK (priority IN ('Low', 'Medium', 'High', 'Critical')),
  title text NOT NULL,
  description text NOT NULL,
  status text NOT NULL DEFAULT 'Open'
    CHECK (status IN ('Open', 'In Progress', 'Resolved', 'Closed')),
  assigned_to text,
  it_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Index untuk mempercepat pencarian dan filter di dashboard & halaman tracking
-- (Kolom ticket_code sudah otomatis memiliki unique B-tree index dari constraint UNIQUE)
CREATE INDEX IF NOT EXISTS idx_tickets_status ON public.tickets (status);
CREATE INDEX IF NOT EXISTS idx_tickets_priority ON public.tickets (priority);
CREATE INDEX IF NOT EXISTS idx_tickets_department ON public.tickets (department);
CREATE INDEX IF NOT EXISTS idx_tickets_created_at ON public.tickets (created_at DESC);

-- 3. Fungsi & Trigger pembuatan ticket_code otomatis (format: IT-2026-001)
CREATE OR REPLACE FUNCTION public.generate_ticket_code()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  next_num bigint;
  ticket_year text;
BEGIN
  IF NEW.ticket_code IS NULL OR btrim(NEW.ticket_code) = '' THEN
    next_num := nextval('public.ticket_code_seq');
    ticket_year := to_char(COALESCE(NEW.created_at, now()), 'YYYY');
    NEW.ticket_code := 'IT-' || ticket_year || '-' ||
      CASE
        WHEN next_num < 1000 THEN lpad(next_num::text, 3, '0')
        ELSE next_num::text
      END;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_set_ticket_code ON public.tickets;
CREATE TRIGGER trg_set_ticket_code
  BEFORE INSERT ON public.tickets
  FOR EACH ROW
  EXECUTE FUNCTION public.generate_ticket_code();

-- 4. Fungsi & Trigger pembaruan updated_at otomatis
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_set_updated_at ON public.tickets;
CREATE TRIGGER trg_set_updated_at
  BEFORE UPDATE ON public.tickets
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 5. Hak akses dasar & Row Level Security (RLS)
GRANT USAGE, SELECT ON SEQUENCE public.ticket_code_seq TO anon, authenticated;
GRANT SELECT, INSERT ON public.tickets TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tickets TO authenticated;

ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;

-- Hapus policy lama jika dijalankan ulang
DROP POLICY IF EXISTS "Public can insert tickets" ON public.tickets;
DROP POLICY IF EXISTS "Public can view tickets for tracking" ON public.tickets;
DROP POLICY IF EXISTS "Authenticated admins can select all tickets" ON public.tickets;
DROP POLICY IF EXISTS "Authenticated admins can update tickets" ON public.tickets;
DROP POLICY IF EXISTS "Authenticated admins can delete tickets" ON public.tickets;

-- Policy publik (anon): boleh membuat tiket baru (status harus Open & field IT kosong)
CREATE POLICY "Public can insert tickets"
  ON public.tickets
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    status = 'Open'
    AND assigned_to IS NULL
    AND it_notes IS NULL
  );

-- Policy publik (anon): boleh membaca tiket untuk fitur tracking status (/track)
CREATE POLICY "Public can view tickets for tracking"
  ON public.tickets
  FOR SELECT
  TO anon
  USING (true);

-- Policy admin (authenticated): akses penuh SELECT, UPDATE, DELETE
CREATE POLICY "Authenticated admins can select all tickets"
  ON public.tickets
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated admins can update tickets"
  ON public.tickets
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated admins can delete tickets"
  ON public.tickets
  FOR DELETE
  TO authenticated
  USING (true);

-- 6. Aktifkan Supabase Realtime pada tabel public.tickets
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime'
  ) AND NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'tickets'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.tickets;
  END IF;
END;
$$;

-- 7. Data Dummy (Seed) - hanya dimasukkan jika tabel masih kosong
INSERT INTO public.tickets (
  reporter_name,
  department,
  location,
  category,
  priority,
  title,
  description,
  status,
  assigned_to,
  it_notes
)
SELECT
  'Rina Wijaya',
  'Front Office',
  'Meja Resepsionis Utama - Lobby',
  'Printer',
  'High',
  'Printer registrasi tamu tidak mau mencetak struk',
  'Saat melakukan check-in tamu grup, printer Epson di counter 2 tiba-tiba offline dan lampu indikator berkedip merah. Kertas sudah dicek dan tidak ada yang nyangkut.',
  'In Progress',
  'Budi Santoso',
  'Sedang dilakukan pengecekan kabel USB dan restart spooler service di PC FO-02. Estimasi selesai 15 menit.'
WHERE NOT EXISTS (SELECT 1 FROM public.tickets);

INSERT INTO public.tickets (
  reporter_name,
  department,
  location,
  category,
  priority,
  title,
  description,
  status,
  assigned_to,
  it_notes
)
SELECT
  'Andi Pratama',
  'Housekeeping',
  'Koridor Lantai 3 / Depan Kamar 308',
  'Jaringan/WiFi',
  'Medium',
  'Sinyal WiFi tamu dan handheld HK lemah di lantai 3',
  'Beberapa kali perangkat tablet housekeeping terputus dari jaringan internal saat update status kamar di area sayap barat lantai 3. Tamu kamar 308 juga sempat mengeluhkan koneksi lambat.',
  'Open',
  NULL,
  NULL
WHERE (SELECT count(*) FROM public.tickets) < 2;

-- =============================================================================
-- Catatan Akun Admin IT:
-- Buat user admin di Supabase Dashboard -> Authentication -> Users -> Add User
-- Contoh: email = it.admin@hotel.com, centang "Auto Confirm User".
-- =============================================================================
