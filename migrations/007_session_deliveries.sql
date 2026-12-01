-- Migrasi 007: Tabel riwayat pengiriman link/pesan per sesi sortir
CREATE TABLE IF NOT EXISTS session_deliveries (
  id              SERIAL PRIMARY KEY,
  session_id      INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  template_type   VARCHAR(20) NOT NULL CHECK (template_type IN ('DELIVERY', 'EDIT', 'SELESAI')),
  template_key    VARCHAR(60) NOT NULL,
  recipient_phone VARCHAR(50),
  message_preview TEXT NOT NULL,
  status          VARCHAR(20) NOT NULL CHECK (status IN ('terkirim', 'gagal')),
  error_message   TEXT,
  sent_by         INTEGER NULL,
  sent_at         TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_session_deliveries_session
  ON session_deliveries (session_id, sent_at DESC);

