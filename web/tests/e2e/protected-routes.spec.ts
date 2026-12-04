import { expect, test } from '@playwright/test'

const protectedPaths = ['/upload', '/profile', '/my-uploads', '/favorites', '/moderation']

test('redirects guests away from account routes', async ({ page }) => {
  for (const path of protectedPaths) {
    const response = await page.goto(path, { waitUntil: 'commit' })
    expect(response?.status()).toBe(200)

    const url = new URL(page.url())
    expect(url.pathname).toBe('/login')
    expect(url.searchParams.get('next')).toBe(path)
  }
})
