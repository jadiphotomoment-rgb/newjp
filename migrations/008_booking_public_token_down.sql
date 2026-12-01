-- Rollback Migrasi 008
DROP INDEX IF EXISTS ux_bookings_public_token;
ALTER TABLE bookings DROP COLUMN IF EXISTS public_token;

