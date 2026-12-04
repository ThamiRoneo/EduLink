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

describe('Phase 1 trust boundaries', () => {
  it('T26 denies direct client updates to server-controlled note columns', async () => {
    const attempt = withTrustFixture(
      'authenticated',
      OWNER_ID,
      `update public.notes
         set status = 'approved'::public.note_status,
             avg_rating = 5,
             view_count = 99
       where id = '${NOTE_ID}';`,
    )

    await expect(psql(attempt)).rejects.toThrow()
  })

  it('T26 still allows owners to edit ordinary note fields', async () => {
    const output = await psql(
      withTrustFixture(
        'authenticated',
        OWNER_ID,
        `update public.notes set title = 'Edited by owner' where id = '${NOTE_ID}';
         select title from public.notes where id = '${NOTE_ID}';`,
      ),
    )

    expect(output).toContain('Edited by owner')
  })

  it('T26 routes status changes through set_note_status for moderators', async () => {
    const output = await psql(
      withTrustFixture(
        'authenticated',
        MODERATOR_ID,
        `select public.set_note_status(
           '${NOTE_ID}'::uuid,
           'rejected'::public.note_status,
           'RLS fixture rejection'
         );
         reset role;
         select status, rejection_reason from public.notes where id = '${NOTE_ID}';`,
      ),
    )

    expect(output).toContain('rejected')
    expect(output).toContain('RLS fixture rejection')
  })

  it('T27 denies a user rating their own note', async () => {
    const attempt = withTrustFixture(
      'authenticated',
      OWNER_ID,
      `insert into public.ratings (note_id, user_id, stars)
       values ('${NOTE_ID}'::uuid, '${OWNER_ID}'::uuid, 5);`,
    )

    await expect(psql(attempt)).rejects.toThrow()
  })

  it('T27 allows one rating per user on another user’s note', async () => {
    const output = await psql(
      withTrustFixture(
        'authenticated',
        RATER_ID,
        `insert into public.ratings (note_id, user_id, stars)
         values ('${NOTE_ID}'::uuid, '${RATER_ID}'::uuid, 5);
         select stars from public.ratings
         where note_id = '${NOTE_ID}'::uuid and user_id = '${RATER_ID}'::uuid;`,
      ),
    )

    expect(output.trim()).toBe('5')
  })

  it('T28 denies direct reads of private profile columns', async () => {
    const attempt = withTrustFixture(
      'authenticated',
      RATER_ID,
      `select email, role, email_flag_acza
       from public.profiles where id = '${OWNER_ID}'::uuid;`,
    )

    await expect(psql(attempt)).rejects.toThrow()
  })

  it('T28 still exposes safe uploader display fields', async () => {
    const output = await psql(
      withTrustFixture(
        'authenticated',
        RATER_ID,
        `select display_name, avatar_url, institution_affiliation
         from public.profiles where id = '${OWNER_ID}'::uuid;`,
      ),
    )

    expect(output.trim()).not.toBe('')
  })

  it('T28 returns a user’s own private profile through get_my_profile', async () => {
    const output = await psql(
      withTrustFixture(
        'authenticated',
        RATER_ID,
        'select * from public.get_my_profile();',
      ),
    )

    expect(output).toContain('rater-rls@edulink.test')
  })

  it('RB11 exposes pending submissions to moderators only', async () => {
    const moderator = await psql(
      withTrustFixtureSetup(
        'authenticated',
        MODERATOR_ID,
        `update public.notes set status = 'pending'::public.note_status
           where id = '${NOTE_ID}';`,
        `select count(*)::text from public.notes
         where id = '${NOTE_ID}' and status = 'pending';`,
      ),
    )
    expect(moderator.trim()).toBe('1')

    const user = await psql(
      withTrustFixtureSetup(
        'authenticated',
        RATER_ID,
        `update public.notes set status = 'pending'::public.note_status
           where id = '${NOTE_ID}';`,
        `select count(*)::text from public.notes
         where id = '${NOTE_ID}' and status = 'pending';`,
      ),
    )
    expect(user.trim()).toBe('0')
  })

  it('pins every public SECURITY DEFINER function to the public search_path', async () => {
    const output = await psql(
      asRole(
        'anon',
        null,
        `select count(*)::text
         from pg_proc p
         join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public'
           and p.prosecdef
           and not exists (
            select 1
            from unnest(coalesce(p.proconfig, '{}'::text[])) as c
            where c like 'search_path=public%'
          );`,
      ),
    )

    expect(output.trim()).toBe('0')
  })
})
