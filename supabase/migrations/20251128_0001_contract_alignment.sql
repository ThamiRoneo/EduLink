-- Phase 0 contract alignment (additive and idempotent).
-- Canonical columns already present: notes.avg_rating, notes.view_count,
-- notes.download_count, notes.document_type, notes.year_level, ratings.stars,
-- reports.category and view_events. This migration adds the one missing column,
-- normalises the legacy `year` field and guarantees the indexes the browse
-- filters depend on.

ALTER TABLE public.notes
  ADD COLUMN IF NOT EXISTS file_hash TEXT;

CREATE INDEX IF NOT EXISTS idx_notes_file_hash ON public.notes (file_hash);
CREATE INDEX IF NOT EXISTS idx_notes_document_type ON public.notes (document_type);
CREATE INDEX IF NOT EXISTS idx_notes_year_level ON public.notes (year_level);
CREATE INDEX IF NOT EXISTS idx_notes_view_count ON public.notes (view_count DESC);
CREATE INDEX IF NOT EXISTS idx_view_events_note_viewed_at
  ON public.view_events (note_id, viewed_at DESC);

-- Backfill the canonical filter column from the legacy `year` column.
UPDATE public.notes
SET year_level = year
WHERE year_level IS NULL AND year IS NOT NULL AND year <> '';

-- Keep the legacy NOT NULL column coherent for rows created before year_level existed.
UPDATE public.notes
SET year = year_level
WHERE (year IS NULL OR year = '') AND year_level IS NOT NULL;

-- Restrict year_level to the reviewed PRD values; preserve unknown values as 'Other'.
UPDATE public.notes
SET year_level = 'Other'
WHERE year_level IS NOT NULL
  AND year_level NOT IN ('1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgrad', 'Other');

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'notes_year_level_check'
      AND conrelid = 'public.notes'::regclass
  ) THEN
    ALTER TABLE public.notes
      ADD CONSTRAINT notes_year_level_check
      CHECK (
        year_level IS NULL OR year_level IN
        ('1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgrad', 'Other')
      );
  END IF;
END $$;
