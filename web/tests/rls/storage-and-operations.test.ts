import { describe, expect, it } from 'vitest'
import {
  asRole,
  MODERATOR_ID,
  NOTE_ID,
  OWNER_ID,
  psql,
  RATER_ID,
  withTrustFixture,
  withTrustFixtureSetup,
} from './helpers'

describe('Phase 1 storage and operations', () => {
  it('T30 exposes note files only while the parent note is approved', async () => {
    const approved = await psql(
      withTrustFixture(
        'anon',
        null,
        `select public.is_approved_note_object('rls-fixture/note.pdf')::text;`,
      ),
    )
    expect(approved.trim()).toBe('true')

    const pending = await psql(
      withTrustFixtureSetup(
        'anon',
        null,
        `update public.notes set status = 'pending'::public.note_status
           where id = '${NOTE_ID}';`,
        `select public.is_approved_note_object('rls-fixture/note.pdf')::text;`,
      ),
    )
    expect(pending.trim()).toBe('false')
  })

  it('T30 exposes thumbnails only while the parent note is approved', async () => {
    const output = await psql(
      withTrustFixtureSetup(
        'anon',
        null,
        `update public.notes
           set thumbnail_path = 'rls-fixture/thumb.webp'
           where id = '${NOTE_ID}';`,
        `select public.is_approved_thumbnail_object('rls-fixture/thumb.webp')::text;
         reset role;
         update public.notes set status = 'pending'::public.note_status
           where id = '${NOTE_ID}';
         set local role anon;
         select public.is_approved_thumbnail_object('rls-fixture/thumb.webp')::text;`,
      ),
    )
    expect(output.trim().split('\n')).toEqual(['true', 'false'])
  })

  it('T29 records 30 reports in the hourly bucket', async () => {
    const key = `report:${RATER_ID}`
    const allowed = Array.from(
      { length: 30 },
      () => `select public.check_rate_limit('${key}', 30, 3600);`,
    ).join('\n')

    const output = await psql(
      asRole(
        'authenticated',
        RATER_ID,
        `${allowed}
         reset role;
         select count from public.rate_limit_buckets where key = '${key}';`,
      ),
    )
    expect(output.trim()).toContain('30')

    const denied = await psql(
      asRole(
        'authenticated',
        RATER_ID,
        `select public.check_rate_limit('${key}', 30, 3600);`,
      ),
    )
    expect(denied.trim()).toBe('')
  })

  it('T29 rejects the 31st check only inside the same transaction window', async () => {
    const key = `report-window:${RATER_ID}`
    const calls = Array.from(
      { length: 31 },
      () => `select public.check_rate_limit('${key}', 30, 3600);`,
    ).join('\n')

    await expect(
      psql(asRole('authenticated', RATER_ID, calls)),
    ).rejects.toThrow(/Rate limit exceeded/)
  })

  it('allows an owner to delete a pending note and denies other users', async () => {
    const pendingSetup = `update public.notes
      set status = 'pending'::public.note_status
      where id = '${NOTE_ID}';`

    const ownerOutput = await psql(
      withTrustFixtureSetup(
        'authenticated',
        OWNER_ID,
        pendingSetup,
        `select public.delete_note('${NOTE_ID}'::uuid);
         reset role;
         select count(*)::text from public.notes where id = '${NOTE_ID}';`,
      ),
    )
    expect(ownerOutput.trim()).toBe('0')

    await expect(
      psql(
        withTrustFixtureSetup(
          'authenticated',
          RATER_ID,
          pendingSetup,
          `select public.delete_note('${NOTE_ID}'::uuid);`,
        ),
      ),
    ).rejects.toThrow(/Not allowed to delete note/)
  })

  it('BR17 rejects the 11th upload by one user in an hour', async () => {
    const inserts = Array.from(
      { length: 11 },
      (_, index) => `
        insert into public.notes (
          id, uploader_id, title, institution, course_code, course_name,
          year, file_type, file_url, file_size
        ) values (
          '00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}'::uuid,
          '${RATER_ID}', 'Rate limit note ${index + 1}', 'UP', 'CSC101',
          'Computer Science 101', '1st Year', 'pdf'::public.file_type,
          'rate-limit/note-${index + 1}.pdf', 1024
        );`,
    ).join('\n')

    await expect(
      psql(
        withTrustFixtureSetup(
          'authenticated',
          RATER_ID,
          `delete from public.rate_limit_buckets where key = 'upload:${RATER_ID}';`,
          inserts,
        ),
      ),
    ).rejects.toThrow(/Rate limit exceeded/)
  })

  it('records status transitions in the audit log', async () => {
    const output = await psql(
      withTrustFixture(
        'authenticated',
        MODERATOR_ID,
        `select public.set_note_status(
           '${NOTE_ID}'::uuid,
           'rejected'::public.note_status,
           'Audit fixture'
         );
         reset role;
         select action || ':' || target_id::text
         from public.audit_log where target_id = '${NOTE_ID}';`,
      ),
    )

    expect(output.trim()).toBe(`set_note_status:${NOTE_ID}`)
  })
})
