# EduLink

Digital notes sharing platform for South African students. Web-first (Next.js) with iOS/Android planned (Expo), using Supabase for Auth, Postgres, and Storage.

## Tech Stack

- **Web**: Next.js 16 (App Router, TypeScript), React 19, Tailwind CSS 4, shadcn/ui
- **Backend/Auth/Storage**: Supabase (Auth, Postgres, Storage)
- **Tests**: Vitest (unit), Playwright (E2E), SQL policies (Phase 1+)
- **Mobile (planned, Phase 4)**: Expo (React Native, TypeScript, Expo Router, NativeWind)

## Project Structure

- `web/` - Next.js 16 app (App Router, TypeScript, Tailwind, shadcn/ui)
- `supabase/migrations/` - 15 base migrations plus Phase 0+ contract/security migrations
- `supabase/seed.sql` - local seed data (no credentials)
- `docs/` - PRD v1.1, App Concept Document, `IMPLEMENTATION_PLAN.md`, Stitch prompts
- `.opencode/opencode.json` - pins this repo's Supabase MCP to project ref `hdhoeflihiddawlbsncz` (overrides the global ref)

## Features Implemented

- **Auth**: Email/password sign up/login with Supabase Auth; profiles auto-created via trigger; `.ac.za` emails flagged
- **Roles/RBAC**: `user`, `moderator`, `admin` roles with RLS policies (seeded, never self-assigned)
- **Notes**: Upload PDF/DOCX notes to a private bucket (user-scoped paths); new uploads start `pending`
- **Browse**: Browse/search/filter approved notes by institution, course, year level, document type, file type and rating
- **Favorites**: Save/remove notes; bulk remove and shareable collection link
- **My Uploads**: View own uploads and moderation status/rejection reason
- **Moderation**: Moderator/admin queue to approve/reject notes
- **Note Detail & Download**: View approved notes and download via short-lived server-generated signed URLs

See `docs/IMPLEMENTATION_PLAN.md` for the phase backlog. Phase 4 (Expo/QVAC) is gated and is not part of v1.

## Getting Started

### Prerequisites

- Node.js 20+ and npm
- Supabase CLI and Docker (for local Postgres/Storage)
- Playwright browsers: `npx playwright install chromium` (from `web/`)

### Setup

1. Copy the environment template and fill in your Supabase values:
   ```bash
   cp web/.env.example web/.env.local
   ```
2. From the repository root, start local Supabase and apply all migrations plus seed data:
   ```bash
   supabase start
   supabase db reset
   ```
   The config uses non-default ports (`55421` API, `55422` DB, `55423` Studio) to avoid colliding with other local Supabase projects, plus a longer DB health timeout for slow first boots. `supabase/seed.sql` creates courses and roles for `student@edulink.test`, `moderator@edulink.test` and `admin@edulink.test`. Create these three auth users first with passwords supplied from your own secret store; never commit passwords.
3. Install dependencies and run the dev server:
   ```bash
   cd web
   npm install
   npm run dev
   ```
   Open <http://localhost:3000>.

### Development commands (from `web/`)

```bash
npm run dev        # dev server
npm run build      # production build
npm run lint       # ESLint
npm run test       # Vitest unit tests
npm run e2e        # Playwright (desktop + mobile projects)
```

Every PR must pass `npm run lint && npm run build && npm run test && npm run e2e`. Phase 1+ adds `npm run test:rls`.

### Regenerating Supabase types

```bash
cd supabase
supabase gen types typescript --local > ../web/src/lib/supabase/database.types.ts
```

## API

- `GET /api/notes/[id]/download` - authorises the caller, creates a short-lived signed URL for an approved note, and increments the server-controlled download counter. There is no `/api/v1` prefix.
