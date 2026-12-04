-- Phase 1 slice 1: trust boundaries for profiles, notes and ratings.
-- Additive/idempotent where possible; local-first. No remote project is touched.

-- T28: clients may read only safe uploader-display fields. Private profile
-- fields are available through get_my_profile() below.
REVOKE ALL ON public.profiles FROM anon, authenticated;
GRANT SELECT (id, display_name, avatar_url, institution_affiliation)
  ON public.profiles TO anon, authenticated;
GRANT UPDATE (
  display_name, bio, institution, institution_affiliation,
  faculty, year_of_study, avatar_url, updated_at
) ON public.profiles TO authenticated;

-- Policies that need to check role must not require client SELECT on profiles.
CREATE OR REPLACE FUNCTION public.is_moderator()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role IN ('moderator', 'admin')
  );
$$;
REVOKE ALL ON FUNCTION public.is_moderator() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_moderator() TO authenticated;

-- Existing moderator policies read profiles directly, which now fails under
-- column-level grants. Route them through is_moderator() instead.
DROP POLICY IF EXISTS "Moderators can update notes" ON public.notes;
CREATE POLICY "Moderators can update notes"
  ON public.notes FOR UPDATE TO authenticated
  USING (public.is_moderator());

DROP POLICY IF EXISTS "Moderators can view all reports" ON public.reports;
CREATE POLICY "Moderators can view all reports"
  ON public.reports FOR SELECT TO authenticated
  USING (public.is_moderator());

DROP POLICY IF EXISTS "Moderators can update reports" ON public.reports;
CREATE POLICY "Moderators can update reports"
  ON public.reports FOR UPDATE TO authenticated
  USING (public.is_moderator());

-- T26: clients may edit ordinary note fields. Status, approval metadata,
-- counters and ownership are server-controlled through set_note_status/RPCs.
REVOKE UPDATE ON public.notes FROM anon, authenticated;
GRANT UPDATE (
  title, institution, course_code, course_name, year, year_level,
  academic_year, tags, description, faculty, department, semester, term,
  lecturer, document_type, course_id, file_type, file_url, file_size,
  thumbnail_path, file_hash
) ON public.notes TO authenticated;

-- T27: a user cannot rate their own note. The existing UNIQUE(note_id,user_id)
-- constraint still prevents duplicate ratings.
DROP POLICY IF EXISTS "Authenticated users can insert ratings" ON public.ratings;
DROP POLICY IF EXISTS "Users can rate other users' notes" ON public.ratings;
CREATE POLICY "Users can rate other users' notes"
  ON public.ratings FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.notes n
      WHERE n.id = note_id
        AND n.uploader_id <> auth.uid()
    )
  );

-- Pin existing SECURITY DEFINER functions so callers cannot influence object
-- resolution through search_path.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name, role, email_flag_acza)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)),
    'user',
    (NEW.email ILIKE '%.ac.za')
  );
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.increment_download_count(note_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  UPDATE public.notes
  SET download_count = COALESCE(download_count, 0) + 1
  WHERE id = note_id;
END;
$$;

-- T28: safe owner read for private profile fields.
CREATE OR REPLACE FUNCTION public.get_my_profile()
RETURNS TABLE (
  id uuid,
  email text,
  display_name text,
  role public.user_role,
  institution_affiliation text,
  email_flag_acza boolean,
  bio text,
  institution text,
  faculty text,
  year_of_study text,
  avatar_url text,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    p.id, p.email, p.display_name, p.role, p.institution_affiliation,
    p.email_flag_acza, p.bio, p.institution, p.faculty, p.year_of_study,
    p.avatar_url, p.created_at, p.updated_at
  FROM public.profiles p
  WHERE p.id = auth.uid();
$$;
REVOKE ALL ON FUNCTION public.get_my_profile() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_profile() TO authenticated;

-- T26: all status transitions go through one server-controlled entry point.
-- Moderators/admins may moderate; owners may only resubmit a rejected note.
CREATE OR REPLACE FUNCTION public.set_note_status(
  p_note_id uuid,
  p_status public.note_status,
  p_reason text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_caller uuid := auth.uid();
  v_role public.user_role;
  v_uploader uuid;
  v_current public.note_status;
BEGIN
  SELECT uploader_id, status
  INTO v_uploader, v_current
  FROM public.notes
  WHERE id = p_note_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Note not found';
  END IF;

  SELECT role INTO v_role FROM public.profiles WHERE id = v_caller;

  IF v_role IN ('moderator', 'admin') THEN
    UPDATE public.notes
    SET status = p_status,
        rejection_reason = CASE WHEN p_status = 'rejected' THEN p_reason ELSE NULL END,
        approved_at = CASE WHEN p_status = 'approved' THEN now() ELSE NULL END,
        approved_by = CASE WHEN p_status = 'approved' THEN v_caller ELSE NULL END,
        updated_at = now()
    WHERE id = p_note_id;
  ELSIF v_uploader = v_caller
        AND v_current = 'rejected'
        AND p_status = 'pending' THEN
    UPDATE public.notes
    SET status = 'pending',
        rejection_reason = NULL,
        approved_at = NULL,
        approved_by = NULL,
        updated_at = now()
    WHERE id = p_note_id;
  ELSE
    RAISE EXCEPTION 'Not allowed to change note status';
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.set_note_status(uuid, public.note_status, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_note_status(uuid, public.note_status, text) TO authenticated;
