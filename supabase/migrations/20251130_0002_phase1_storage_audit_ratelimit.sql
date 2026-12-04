-- Phase 1 slice 2: storage access, safe deletes, courses, audit and rate limits.
-- Local-first and idempotent. No remote project is touched.

-- Storage parent-note checks ------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_approved_note_object(p_object_name text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.notes n
    WHERE n.file_url = p_object_name
      AND n.status = 'approved'
  );
$$;
REVOKE ALL ON FUNCTION public.is_approved_note_object(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_approved_note_object(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.is_approved_thumbnail_object(p_object_name text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.notes n
    WHERE n.thumbnail_path = p_object_name
      AND n.status = 'approved'
  );
$$;
REVOKE ALL ON FUNCTION public.is_approved_thumbnail_object(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_approved_thumbnail_object(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.is_own_thumbnail_object(p_object_name text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.notes n
    WHERE n.thumbnail_path = p_object_name
      AND n.uploader_id = auth.uid()
  );
$$;
REVOKE ALL ON FUNCTION public.is_own_thumbnail_object(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_own_thumbnail_object(text) TO authenticated;

-- Private note files: signed URLs are only issuable for approved notes.
DROP POLICY IF EXISTS "Approved note files are readable" ON storage.objects;
CREATE POLICY "Approved note files are readable"
ON storage.objects FOR SELECT TO anon, authenticated
USING (bucket_id = 'notes' AND public.is_approved_note_object(name));

DROP POLICY IF EXISTS "Moderators can view all notes" ON storage.objects;
CREATE POLICY "Moderators can view all notes"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'notes' AND public.is_moderator());

-- Thumbnails must not leak pending/rejected notes through a public bucket.
UPDATE storage.buckets SET public = false WHERE id = 'note-thumbnails';
DROP POLICY IF EXISTS "Note thumbnail images are publicly accessible" ON storage.objects;
DROP POLICY IF EXISTS "Approved note thumbnails are readable" ON storage.objects;
CREATE POLICY "Approved note thumbnails are readable"
ON storage.objects FOR SELECT TO anon, authenticated
USING (bucket_id = 'note-thumbnails' AND public.is_approved_thumbnail_object(name));

DROP POLICY IF EXISTS "Owners can read their note thumbnails" ON storage.objects;
CREATE POLICY "Owners can read their note thumbnails"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'note-thumbnails' AND public.is_own_thumbnail_object(name));

DROP POLICY IF EXISTS "Moderators can view all note thumbnails" ON storage.objects;
CREATE POLICY "Moderators can view all note thumbnails"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'note-thumbnails' AND public.is_moderator());

DROP POLICY IF EXISTS "Moderators can delete note objects" ON storage.objects;
CREATE POLICY "Moderators can delete note objects"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id IN ('notes', 'note-thumbnails')
  AND public.is_moderator()
);

-- Courses catalog: public read-only reference data.
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.courses FROM anon, authenticated;
GRANT SELECT ON public.courses TO anon, authenticated;
DROP POLICY IF EXISTS "Courses are readable by everyone" ON public.courses;
CREATE POLICY "Courses are readable by everyone"
  ON public.courses FOR SELECT USING (true);

-- Safe delete path with storage cleanup ------------------------------------
CREATE OR REPLACE FUNCTION public.delete_note(p_note_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  v_caller uuid := auth.uid();
  v_role public.user_role;
  v_uploader uuid;
  v_status public.note_status;
BEGIN
  SELECT uploader_id, status
  INTO v_uploader, v_status
  FROM public.notes
  WHERE id = p_note_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Note not found';
  END IF;

  SELECT role INTO v_role FROM public.profiles WHERE id = v_caller;

  IF v_uploader <> v_caller AND v_role NOT IN ('moderator', 'admin') THEN
    RAISE EXCEPTION 'Not allowed to delete note';
  END IF;
  IF v_uploader = v_caller
     AND v_role NOT IN ('moderator', 'admin')
     AND v_status = 'approved' THEN
    RAISE EXCEPTION 'Approved notes cannot be deleted by their uploader';
  END IF;

  -- Storage objects are removed through the Storage API by the caller;
  -- direct DELETE on storage.objects is blocked by storage.protect_delete().
  DELETE FROM public.notes WHERE id = p_note_id;
END;
$$;
REVOKE ALL ON FUNCTION public.delete_note(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_note(uuid) TO authenticated;

-- Audit log ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_log (
  id bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  actor_id uuid,
  action text NOT NULL,
  target_type text NOT NULL,
  target_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.audit_log FROM anon, authenticated;
DROP POLICY IF EXISTS "Moderators can read audit log" ON public.audit_log;
CREATE POLICY "Moderators can read audit log"
  ON public.audit_log FOR SELECT TO authenticated
  USING (public.is_moderator());

CREATE OR REPLACE FUNCTION public.audit_note_status_change()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.audit_log (actor_id, action, target_type, target_id, metadata)
    VALUES (
      auth.uid(),
      'set_note_status',
      'notes',
      NEW.id,
      jsonb_build_object('from', OLD.status, 'to', NEW.status)
    );
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS notes_audit_status ON public.notes;
CREATE TRIGGER notes_audit_status
  AFTER UPDATE ON public.notes
  FOR EACH ROW EXECUTE FUNCTION public.audit_note_status_change();

-- Rate limits (BR17) -------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.rate_limit_buckets (
  key text PRIMARY KEY,
  window_start timestamptz NOT NULL DEFAULT now(),
  count integer NOT NULL DEFAULT 0
);
ALTER TABLE public.rate_limit_buckets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.rate_limit_buckets FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  v_start timestamptz;
  v_count integer;
BEGIN
  SELECT window_start, count
  INTO v_start, v_count
  FROM public.rate_limit_buckets
  WHERE key = p_key;

  IF NOT FOUND
     OR v_start <= now() - make_interval(secs => p_window_seconds) THEN
    INSERT INTO public.rate_limit_buckets (key, window_start, count)
    VALUES (p_key, now(), 1)
    ON CONFLICT (key) DO UPDATE SET window_start = now(), count = 1;
    RETURN;
  END IF;

  IF v_count >= p_limit THEN
    RAISE EXCEPTION 'Rate limit exceeded. Please try again later.'
      USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.rate_limit_buckets SET count = v_count + 1 WHERE key = p_key;
END;
$$;
REVOKE ALL ON FUNCTION public.check_rate_limit(text, integer, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(text, integer, integer) TO authenticated;

-- BR17: at most 10 uploads per user per hour, enforced on every insert path.
CREATE OR REPLACE FUNCTION public.enforce_upload_rate_limit()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.uploader_id IS NOT NULL THEN
    PERFORM public.check_rate_limit('upload:' || NEW.uploader_id::text, 10, 3600);
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.enforce_upload_rate_limit() FROM PUBLIC;
DROP TRIGGER IF EXISTS notes_upload_rate_limit ON public.notes;
CREATE TRIGGER notes_upload_rate_limit
  BEFORE INSERT ON public.notes
  FOR EACH ROW EXECUTE FUNCTION public.enforce_upload_rate_limit();

-- Ratings: server-controlled self-rating, uniqueness and counters ----------
CREATE OR REPLACE FUNCTION public.create_rating(p_note_id uuid, p_stars integer)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  v_caller uuid := auth.uid();
  v_uploader uuid;
BEGIN
  IF p_stars < 1 OR p_stars > 5 THEN
    RAISE EXCEPTION 'Stars must be between 1 and 5';
  END IF;

  SELECT uploader_id INTO v_uploader FROM public.notes WHERE id = p_note_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Note not found';
  END IF;
  IF v_uploader = v_caller THEN
    RAISE EXCEPTION 'You cannot rate your own note';
  END IF;

  PERFORM public.check_rate_limit('rating:' || v_caller::text, 30, 3600);

  INSERT INTO public.ratings (note_id, user_id, stars, created_at, updated_at)
  VALUES (p_note_id, v_caller, p_stars, now(), now())
  ON CONFLICT (note_id, user_id)
  DO UPDATE SET stars = EXCLUDED.stars, updated_at = now();

  UPDATE public.notes n
  SET avg_rating = COALESCE((
        SELECT round(avg(r.stars)::numeric, 2)
        FROM public.ratings r WHERE r.note_id = n.id
      ), 0),
      rating_count = (
        SELECT count(*)::integer
        FROM public.ratings r WHERE r.note_id = n.id
      )
  WHERE n.id = p_note_id;
END;
$$;
REVOKE ALL ON FUNCTION public.create_rating(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_rating(uuid, integer) TO authenticated;

-- Reports: 30 per user per hour (BR17 / T29) ------------------------------
CREATE OR REPLACE FUNCTION public.create_report(
  p_note_id uuid,
  p_category public.report_category,
  p_details text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  v_caller uuid := auth.uid();
  v_id uuid;
BEGIN
  PERFORM public.check_rate_limit('report:' || v_caller::text, 30, 3600);

  INSERT INTO public.reports (note_id, reporter_id, category, details)
  VALUES (p_note_id, v_caller, p_category, p_details)
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;
REVOKE ALL ON FUNCTION public.create_report(uuid, public.report_category, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_report(uuid, public.report_category, text) TO authenticated;

-- Views: dedupe repeat opens by the same user in a 30-minute window ------
CREATE OR REPLACE FUNCTION public.record_view(p_note_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  v_caller uuid := auth.uid();
  v_recent integer;
BEGIN
  IF v_caller IS NULL THEN
    RETURN;
  END IF;

  SELECT count(*)::integer
  INTO v_recent
  FROM public.view_events
  WHERE note_id = p_note_id
    AND user_id = v_caller
    AND viewed_at > now() - interval '30 minutes';

  IF v_recent > 0 THEN
    RETURN;
  END IF;

  INSERT INTO public.view_events (note_id, user_id) VALUES (p_note_id, v_caller);
END;
$$;
REVOKE ALL ON FUNCTION public.record_view(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_view(uuid) TO authenticated;
