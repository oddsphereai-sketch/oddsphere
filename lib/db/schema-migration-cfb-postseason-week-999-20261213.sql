-- Preserve the provider's literal CFP postseason week999. A single rejected
-- playoff row previously aborted the entire next-week evidence batch.
-- No stored payload, hash, lock, index, permission or other constraint changes.
BEGIN;
SET LOCAL lock_timeout = '5s';
ALTER TABLE public.cfb_forward_evidence_snapshots
  DROP CONSTRAINT cfb_forward_evidence_snapshots_week_check,
  ADD CONSTRAINT cfb_forward_evidence_snapshots_week_check
    CHECK (week BETWEEN 0 AND 20 OR week = 999) NOT VALID;
ALTER TABLE public.cfb_forward_evidence_snapshots
  VALIDATE CONSTRAINT cfb_forward_evidence_snapshots_week_check;
COMMIT;
