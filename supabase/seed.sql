-- Phase 0 local seed. No credentials are stored here.
-- Create the three auth users first (student@edulink.test, moderator@edulink.test,
-- admin@edulink.test) through the Supabase dashboard or `supabase auth` with
-- passwords supplied from CI secrets, then run `supabase db reset`.

INSERT INTO public.courses (institution, faculty, course_code, course_name)
VALUES
  ('University of Pretoria', 'Engineering, Built Environment and Information Technology', 'CSC101', 'Computer Science 101'),
  ('University of Cape Town', 'Science', 'MATH100', 'Calculus I'),
  ('Stellenbosch University', 'Science', 'STAT151', 'Statistical Methods')
ON CONFLICT (institution, course_code) DO NOTHING;

-- Profiles are created by the auth trigger; this only upgrades seeded roles.
UPDATE public.profiles
SET role = 'moderator'
WHERE email = 'moderator@edulink.test';

UPDATE public.profiles
SET role = 'admin'
WHERE email = 'admin@edulink.test';

-- Sample notes are inserted only when the seeded student account exists.
WITH uploader AS (
  SELECT id FROM public.profiles WHERE email = 'student@edulink.test'
)
INSERT INTO public.notes (
  uploader_id, title, institution, course_code, course_name, year, year_level,
  document_type, tags, file_type, file_url, file_size, status, course_id,
  approved_at, avg_rating, rating_count, view_count, download_count
)
SELECT
  uploader.id,
  v.title,
  v.institution,
  v.course_code,
  v.course_name,
  v.year_level,
  v.year_level,
  v.document_type::public.document_type,
  v.tags::jsonb,
  'pdf'::public.file_type,
  v.file_url,
  v.file_size,
  v.status::public.note_status,
  (SELECT c.id FROM public.courses c WHERE c.institution = v.institution AND c.course_code = v.course_code),
  CASE WHEN v.status = 'approved' THEN now() ELSE NULL END,
  v.avg_rating,
  v.rating_count,
  v.view_count,
  v.download_count
FROM uploader
CROSS JOIN (
  VALUES
    ('CSC101 Lecture 1 — Algorithms', 'University of Pretoria', 'CSC101', 'Computer Science 101', '1st Year', 'Lecture Notes', '["csc101","algorithms"]', 'seed/csc101-lecture-1.pdf', 245760, 'approved', 4.50, 2, 18, 7),
    ('CSC101 Past Paper 2024', 'University of Pretoria', 'CSC101', 'Computer Science 101', '1st Year', 'Past Paper', '["csc101","past-paper","exam"]', 'seed/csc101-past-paper-2024.pdf', 512000, 'approved', 4.00, 1, 42, 15),
    ('MATH100 Formula Sheet', 'University of Cape Town', 'MATH100', 'Calculus I', '1st Year', 'Other', '["math100","formula-sheet"]', 'seed/math100-formula-sheet.pdf', 131072, 'approved', 5.00, 1, 9, 3),
    ('STAT151 Tutorial 3', 'Stellenbosch University', 'STAT151', 'Statistical Methods', '2nd Year', 'Tutorial', '["stat151","tutorial"]', 'seed/stat151-tutorial-3.pdf', 98304, 'pending', 0.00, 0, 0, 0)
) AS v(title, institution, course_code, course_name, year_level, document_type, tags, file_url, file_size, status, avg_rating, rating_count, view_count, download_count)
WHERE NOT EXISTS (
  SELECT 1 FROM public.notes n WHERE n.file_url = v.file_url
);

WITH reporter AS (
  SELECT id FROM public.profiles WHERE email = 'student@edulink.test'
), target AS (
  SELECT id FROM public.notes WHERE file_url = 'seed/math100-formula-sheet.pdf'
)
INSERT INTO public.reports (note_id, reporter_id, category, details)
SELECT target.id, reporter.id, 'Other'::public.report_category, 'Seed report for local moderation testing.'
FROM reporter
CROSS JOIN target
WHERE NOT EXISTS (
  SELECT 1 FROM public.reports r WHERE r.note_id = target.id AND r.reporter_id = reporter.id
);
