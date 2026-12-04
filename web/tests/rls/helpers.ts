import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

export const DB_URL =
  process.env.SUPABASE_DB_URL ??
  'postgresql://postgres:postgres@127.0.0.1:55422/postgres'

export const OWNER_ID = '11111111-1111-4111-8111-111111111111'
export const RATER_ID = '22222222-2222-4222-8222-222222222222'
export const MODERATOR_ID = '33333333-3333-4333-8333-333333333333'
export const NOTE_ID = '44444444-4444-4444-8444-444444444444'

export async function psql(sql: string): Promise<string> {
  const { stdout } = await execFileAsync(
    'psql',
    ['-X', '-qAt', '-v', 'ON_ERROR_STOP=1', DB_URL, '-c', sql],
    { encoding: 'utf8', env: process.env, maxBuffer: 10 * 1024 * 1024 },
  )
  return stdout
}

function rolePrelude(
  role: 'anon' | 'authenticated',
  userId: string | null,
): string {
  const claim = userId
    ? `set local request.jwt.claim.sub = '${userId}';`
    : `set local request.jwt.claim.sub = '';`

  return `set local role ${role};\n${claim}`
}

export function asRole(
  role: 'anon' | 'authenticated',
  userId: string | null,
  statements: string,
): string {
  return `begin;\n${rolePrelude(role, userId)}\n${statements}\nrollback;`
}

export function withTrustFixture(
  role: 'anon' | 'authenticated',
  userId: string | null,
  statements: string,
): string {
  return withTrustFixtureSetup(role, userId, '', statements)
}

export function withTrustFixtureSetup(
  role: 'anon' | 'authenticated',
  userId: string | null,
  setup: string,
  statements: string,
): string {
  return `begin;\n${trustFixture}\n${setup}\n${rolePrelude(role, userId)}\n${statements}\nrollback;`
}

export const trustFixture = `
insert into auth.users (id, email, created_at, updated_at)
values
  ('${OWNER_ID}', 'owner-rls@edulink.test', now(), now()),
  ('${RATER_ID}', 'rater-rls@edulink.test', now(), now()),
  ('${MODERATOR_ID}', 'moderator-rls@edulink.test', now(), now());

update public.profiles set role = 'moderator' where id = '${MODERATOR_ID}';

insert into public.notes (
  id, uploader_id, title, institution, course_code, course_name, year,
  file_type, file_url, file_size, status, document_type, year_level
)
values (
  '${NOTE_ID}', '${OWNER_ID}', 'RLS fixture note', 'University of Pretoria',
  'CSC101', 'Computer Science 101', '1st Year', 'pdf'::public.file_type,
  'rls-fixture/note.pdf', 1024, 'approved'::public.note_status,
  'Lecture Notes'::public.document_type, '1st Year'
);
`
