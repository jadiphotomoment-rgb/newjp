-- Rollback Migrasi 006
DROP INDEX IF EXISTS ix_sessions_workflow_status;
ALTER TABLE sessions DROP COLUMN IF EXISTS workflow_status;

