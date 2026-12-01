-- Migrasi 008: Tambah public_token acak pada tabel bookings untuk mencegah IDOR
ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS public_token VARCHAR(64);

UPDATE bookings
SET public_token = md5(random()::text || clock_timestamp()::text || id::text) || substr(md5(random()::text || id::text), 1, 16)
WHERE public_token IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS ux_bookings_public_token
  ON bookings (public_token)
  WHERE public_token IS NOT NULL;

