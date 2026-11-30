import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const source = (relativePath: string) =>
  readFileSync(path.resolve(process.cwd(), relativePath), 'utf8')

const migrationSql = () => {
  const dir = path.resolve(process.cwd(), '../supabase/migrations')
  return readdirSync(dir)
    .filter((name) => name.endsWith('.sql'))
    .map((name) => readFileSync(path.join(dir, name), 'utf8'))
    .join('\n')
}

describe('Phase 0 note contract', () => {
  it('gives notes a file_hash column in a migration', () => {
    expect(migrationSql()).toMatch(/ADD COLUMN IF NOT EXISTS file_hash/i)
  })

  it('does not read rating_avg from notes in browse or detail', () => {
    expect(source('src/components/browse/browse-notes.tsx')).not.toContain('rating_avg')
    expect(source('src/components/notes/note-detail.tsx')).not.toContain('rating_avg')
  })

  it('uses stars, not value, for ratings', () => {
    const detail = source('src/components/notes/note-detail.tsx')
    expect(detail).not.toContain('.select("value")')
    expect(detail).not.toContain('{ note_id: noteId, user_id: user.id, value }')
    expect(detail).toContain('.select("stars")')
    expect(detail).toContain('create_rating')
    expect(detail).toContain('p_stars: value')
  })

  it('records views in view_events and downloads through the server route', () => {
    const detail = source('src/components/notes/note-detail.tsx')
    const downloadRoute = source('src/app/api/notes/[id]/download/route.ts')
    expect(detail).not.toContain('from("views")')
    expect(detail).not.toContain('from("downloads")')
    expect(detail).toContain('view_events')
    expect(detail).toContain('/api/notes/${noteId}/download')
    expect(downloadRoute).toContain('increment_download_count')
  })

  it('uses report category, not reason', () => {
    expect(source('src/components/notes/note-detail.tsx')).not.toContain('reason: reportReason')
    expect(source('src/components/notes/note-detail.tsx')).toContain('category:')
  })

  it('filters with the canonical document types and year level', () => {
    const browse = source('src/components/browse/browse-notes.tsx')
    expect(browse).not.toContain('Handwritten Notes')
    expect(browse).not.toContain('Lecture Slides')
    expect(browse).not.toContain('Past Exam')
    expect(browse).toContain('Lecture Notes')
    expect(browse).toContain('Past Paper')
    expect(browse).not.toContain('parseInt(year)')
    expect(browse).toContain('year_level')
  })

  it('does not render legacy rating or view fields on favorite cards', () => {
    const favorites = source('src/components/favorites/favorites.tsx')
    expect(favorites).not.toContain('note.rating')
    expect(favorites).not.toContain('note.views')
    expect(favorites).toContain('note.avg_rating')
    expect(favorites).toContain('note.view_count')
  })
})
