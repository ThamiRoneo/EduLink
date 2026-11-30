# EduLink web

Next.js 16 App Router app for EduLink. See the repository root `README.md` for setup, environment variables and the phase roadmap.

## Commands

```bash
npm run dev        # http://localhost:3000
npm run build
npm run lint
npm run test       # Vitest unit tests in tests/unit
npm run e2e        # Playwright desktop + mobile in tests/e2e
```

`playwright.config.ts`, `tests/` and `.env.example` are tracked in git. Copy `.env.example` to `.env.local` and fill in your own Supabase values; never commit real keys.

## Design tokens

`src/app/globals.css` is the source of truth for colours and radius. PRD §9 mirrors it; update both in the same change if a token changes. The font is Inter with a system-ui fallback.
