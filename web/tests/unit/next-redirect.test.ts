import { describe, expect, it } from 'vitest'
import { safeNextPath } from '@/lib/utils/redirect'

describe('safeNextPath', () => {
  it('keeps a valid internal path with a query string', () => {
    expect(safeNextPath('/upload?from=browse')).toBe('/upload?from=browse')
  })

  it('rejects absolute URLs', () => {
    expect(safeNextPath('https://evil.example/steal')).toBe('/')
  })

  it('rejects protocol-relative URLs', () => {
    expect(safeNextPath('//evil.example/steal')).toBe('/')
  })

  it('falls back to home when no next path is present', () => {
    expect(safeNextPath(null)).toBe('/')
    expect(safeNextPath('')).toBe('/')
  })
})
