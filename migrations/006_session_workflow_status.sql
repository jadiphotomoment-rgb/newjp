-- Migrasi 006: Tambah kolom workflow_status pada tabel sessions
-- Memetakan status lama ('active', 'completed', 'expired') tanpa menghapus data.

ALTER TABLE sessions
  ADD COLUMN IF NOT EXISTS workflow_status VARCHAR(30) NOT NULL DEFAULT 'SIAP_SORTIR';

UPDATE sessions s
SET workflow_status = CASE
  WHEN s.status = 'expired' THEN 'NONAKTIF'
  WHEN s.status = 'active' THEN
    CASE
      WHEN EXISTS (SELECT 1 FROM selections sel WHERE sel.session_id = s.id) THEN 'SORTIR'
      ELSE 'SIAP_SORTIR'
    END
  WHEN s.edit_status = 'done' THEN 'SELESAI'
  WHEN s.edit_status = 'editing' THEN 'EDITING'
  ELSE 'MENUNGGU_EDIT'
END;

CREATE INDEX IF NOT EXISTS ix_sessions_workflow_status
  ON sessions (workflow_status);

