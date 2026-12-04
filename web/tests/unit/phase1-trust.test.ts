import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { getNoteThumbnailUrl } from '@/lib/utils/note-thumbnail'

const source = (relativePath: string) =>
  readFileSync(path.resolve(process.cwd(), relativePath), 'utf8')

const migrationSql = () => {
  const dir = path.resolve(process.cwd(), '../supabase/migrations')
  return readdirSync(dir)
    .filter((name) => name.endsWith('.sql'))
    .map((name) => readFileSync(path.join(dir, name), 'utf8'))
    .join('\n')
}

describe('Phase 1 client trust contract', () => {
  it('keeps thumbnails behind the authorising API route', () => {
    expect(getNoteThumbnailUrl('note-1', null)).toBeNull()
    expect(getNoteThumbnailUrl('note-1', 'thumb.webp')).toBe(
      '/api/notes/note-1/thumbnail',
    )
    expect(source('src/app/api/notes/[id]/thumbnail/route.ts')).toContain(
      'createSignedUrl',
    )
    expect(migrationSql()).toMatch(/UPDATE storage\.buckets SET public = false WHERE id = 'note-thumbnails'/i)
  })

  it('never reads private profile columns through a public SELECT', () => {
    const profile = source('src/components/profile/profile.tsx')
    const moderationPage = source('src/app/(moderator)/moderation/page.tsx')
    const queue = source('src/components/moderation/moderation-queue.tsx')

    expect(profile).not.toContain('from("profiles").select("*")')
    expect(moderationPage).not.toContain('select("role")')
    expect(queue).not.toContain('select("role")')
    expect(profile).toContain('get_my_profile')
    expect(moderationPage).toContain('get_my_profile')
    expect(queue).toContain('get_my_profile')
  })

  it('disambiguates note uploader embeds through the uploader foreign key', () => {
    const noteQueries = [
      'src/components/browse/browse-notes.tsx',
      'src/components/favorites/favorites.tsx',
      'src/components/moderation/moderation-queue.tsx',
      'src/components/notes/note-detail.tsx',
    ]

    for (const file of noteQueries) {
      expect(source(file)).not.toMatch(/uploader:profiles\(/)
      expect(source(file)).toContain(
        'uploader:profiles!notes_uploader_id_fkey',
      )
    }
  })

  it('never lets the client write server-controlled note columns', () => {
    const upload = source('src/components/upload/upload-form.tsx')
    const queue = source('src/components/moderation/moderation-queue.tsx')

    expect(upload).not.toContain("status: 'pending'")
    expect(upload).not.toContain('rejection_reason: null')
    expect(queue).not.toContain('approved_at')
    expect(queue).not.toContain('approved_by')
    expect(upload).toContain('set_note_status')
    expect(queue).toContain('set_note_status')
  })

  it('routes ratings, reports and views through server-side RPCs', () => {
    const detail = source('src/components/notes/note-detail.tsx')
    expect(detail).toContain('create_rating')
    expect(detail).toContain('create_report')
    expect(detail).toContain('record_view')
    expect(detail).not.toContain('.upsert({ note_id')
    expect(detail).not.toContain('from("view_events").insert')
  })

  it('deletes notes through the ownership-checked RPC', () => {
    const uploads = source('src/components/my-uploads/my-uploads.tsx')
    expect(uploads).toContain('delete_note')
    expect(uploads).not.toContain('from("notes").delete()')
  })

  it('validates uploads server-side and rejects .doc', () => {
    const upload = source('src/components/upload/upload-form.tsx')
    const validation = source('src/app/api/uploads/validate/route.ts')

    expect(upload).toContain('/api/uploads/validate')
    expect(upload).not.toContain('application/msword')
    expect(upload).not.toContain('.doc"')
    expect(validation).toContain('.docx')
    expect(validation).toContain('isPdfMagic')
    expect(validation).toContain('isZipMagic')
  })

  it('uses the non-verifying academic-email label', () => {
    expect(source('src/components/profile/profile.tsx')).toContain(
      'Academic email flagged',
    )
    expect(source('src/components/profile/profile.tsx')).not.toContain(
      'Verified .ac.za',
    )
  })
})
