import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const source = (relativePath: string) =>
  readFileSync(path.resolve(process.cwd(), relativePath), 'utf8')

describe('Phase 0 auth and setup contract', () => {
  it('exposes a tracked env example with every required key', () => {
    const envPath = path.resolve(process.cwd(), '.env.example')
    expect(existsSync(envPath)).toBe(true)
    const env = readFileSync(envPath, 'utf8')
    for (const key of [
      'NEXT_PUBLIC_SUPABASE_URL',
      'NEXT_PUBLIC_SUPABASE_ANON_KEY',
      'SUPABASE_SERVICE_ROLE_KEY',
      'SUPABASE_DB_URL',
      'NEXT_PUBLIC_APP_URL',
    ]) {
      expect(env).toContain(key)
    }
  })

  it('does not ignore Playwright config or tests', () => {
    expect(source('.gitignore')).not.toContain('playwright.config.ts')
    expect(source('.gitignore')).not.toMatch(/^\/tests$/m)
  })

  it('uses Inter tokens and no stale Geist variables', () => {
    const css = source('src/app/globals.css')
    expect(css).not.toContain('font-geist')
    expect(css).toContain('font-family: Inter')
  })

  it('consumes ?next safely in both auth forms', () => {
    for (const file of [
      'src/components/auth/login-form.tsx',
      'src/components/auth/register-form.tsx',
    ]) {
      const form = source(file)
      expect(form).toContain('useSearchParams')
      expect(form).toContain('safeNextPath')
      expect(form).toContain('router.push(nextPath)')
    }
  })

  it('enforces min 8 password and min 2 display name', () => {
    expect(source('src/components/auth/register-form.tsx')).toContain('password.length < 8')
    expect(source('src/components/auth/register-form.tsx')).toContain('displayName.trim().length < 2')
    expect(source('src/components/profile/profile.tsx')).toContain('displayName.length < 2')
    expect(source('src/components/profile/profile.tsx')).toContain('newPassword.length < 8')
  })

  it('uses only the four reviewed report categories', () => {
    const detail = source('src/components/notes/note-detail.tsx')
    expect(detail).toContain('"Abuse"')
    expect(detail).toContain('"Incorrect/Misleading"')
    expect(detail).toContain('"Copyright"')
    expect(detail).toContain('"Other"')
  })

  it('binds upload fields to the reviewed year levels and document types', () => {
    const upload = source('src/components/upload/upload-form.tsx')
    for (const value of ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgrad', 'Other']) {
      expect(upload).toContain(`"${value}"`)
    }
    expect(upload).toContain('"Lecture Notes"')
    expect(upload).toContain('"Past Paper"')
    expect(upload).toContain('file_hash')
  })

  it('describes the actual stack in the README', () => {
    const readme = source('../README.md')
    expect(readme).toContain('Next.js 16')
    expect(readme).not.toContain('packages/shared')
    expect(readme).toContain('GET /api/notes/[id]/download')
    expect(readme).not.toContain('API routes are versioned under')
  })
})
