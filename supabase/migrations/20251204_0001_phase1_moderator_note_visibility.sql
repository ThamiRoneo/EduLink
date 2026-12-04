-- Phase 1 slice 3: moderators must be able to list pending submissions (S10).
-- Without this policy the moderation queue only shows notes the moderator
-- uploaded, so review cannot happen in the deployed app.

DROP POLICY IF EXISTS "Moderators can view all notes" ON public.notes;
CREATE POLICY "Moderators can view all notes"
  ON public.notes FOR SELECT TO authenticated
  USING (public.is_moderator());
