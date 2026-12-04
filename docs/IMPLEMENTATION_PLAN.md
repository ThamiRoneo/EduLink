# IMPLEMENTATION_PLAN.md: EduLink

---

## 0. Plan details

| Field | Value |
| --- | --- |
| App name | EduLink |
| Built from PRD version | v1.1 (2026-11-28) — `docs/App Concept Docs/EduLink - PRD.md` |
| Screen designs | `docs/stitch-prompts.md` (bottom nav, safe areas and card previews are required) |
| Plan version | v1.0 |
| Repository | https://github.com/ThamiRoneo/EduLink |
| Status | Phase 0 merged; Phase 1 trust/safety/privacy hardening complete locally and verified. No Phase 1 push/PR or Phase 4 started. |
| Last updated | 30 Nov 2026 |

---

## 1. Start here (instructions for the coding agent)

Before writing any code:

1. Read this whole file from top to bottom.
2. Read `docs/App Concept Docs/EduLink - PRD.md` v1.1 and keep its IDs exact.
3. Read `docs/stitch-prompts.md` for bottom navigation and mobile layout requirements.
4. Read `web/src/app/globals.css` — the code tokens there are the source of truth for PRD §9.
5. Check §18. If a clarification marked **Blocking** for the phase you are about to start is still **Open**, stop and ask the human. Do not start that phase.
6. Check prerequisites in §4.2 and run the smoke command in §15.1 before changing code.
7. Start **Phase 0 only** when the human says "Start Phase 0".
8. Start **Phase 4 only** when the human explicitly says "Start Phase 4". QVAC, Expo, OCR and RAG are not v1 work.

---

## 2. Rules for the coding agent (copy word for word, do not edit)

1. One phase at a time. Do not jump ahead or "while I'm here" a later phase.
2. Tests first: write the failing T# test, then implement, then refactor. Never delete, skip, or weaken a test or assertion to get green.
3. Use PRD IDs exactly: F, BR, US, S, M, G, T, AC, EC, FL, C.
4. The server owns trust: clients may never set `status`, `approved_by`, `approved_at`, `avg_rating`, `rating_count`, `view_count`, `download_count` or `file_hash` (BR14).
5. Enforce BR15–BR18 in Postgres/RPCs, not only in React. UI checks are UX, not security.
6. No new runtime dependency without an explicit note in this plan and a matching PRD update if it changes scope.
7. Migrations are additive first. Destructive drops/renames happen only after the new contract is verified by tests.
8. Playwright config and tests are tracked in git. `web/.gitignore` must stop ignoring them in Phase 0.
9. Design tokens come from `web/src/app/globals.css`. Update PRD §9 in the same PR if tokens change.
10. No credentials, service-role keys or tokens in code, docs, logs or the Obsidian vault.
11. Commit in logical slices with the T# evidence in the commit body.
12. If a rule conflicts with existing code, the PRD and this plan win; open a clarification instead of silently choosing.

---

## 3. Project summary and scope

### 3.1 Summary

EduLink is a free, moderated repository for South African university notes. v1 is a responsive Next.js web app on Supabase. Students upload PDF/DOCX notes, moderators approve them, and classmates browse, filter, rate, review, favorite, report and download them. Offline cached reading and reviewed local-language UI catalogues make it usable on prepaid data.

### 3.2 Features in scope

| ID | Feature | Phase | PRD anchor |
| --- | --- | --- | --- |
| F1 | Auth (register/login) | 0, 2 | §4.1, §5 |
| F2 | Upload notes (PDF/DOCX) | 0, 1, 2 | §4.1, BR1/BR2/BR14 |
| F3 | Moderation queue | 1, 2 | §4.1, BR3/BR4/BR14 |
| F4 | Browse/search/filter | 0, 2 | §4.1 |
| F5 | Note detail + signed download | 0, 1, 2 | §4.1, BR18 |
| F6 | Ratings (1-5) | 0, 1, 2 | BR5/BR13/BR15 |
| F7 | Reviews/comments | 2 | BR6 |
| F8 | Reports | 0, 1, 2 | BR7/BR17 |
| F9 | View count | 0, 1 | BR8/BR14 |
| F10 | Favorites | 0, 2 | BR9 |
| F11 | User profile | 1, 2 | BR16 |
| F12 | Browse by institution/course | 0, 2 | §4.1 |
| F13 | My uploads/status | 0, 2 | BR3/BR4 |
| F14 | Offline/low-data access | 3 | US8, T20–T22 |
| F15 | Reviewed UI localisation | 3 | US9, T23–T25 |

In-app notifications from PRD §4.5 are implemented as part of F3/F8 in Phase 2; there is no separate notification screen.

### 3.3 Deferred: do NOT build

- QVAC, TranslatePsy, AfriSLM/AfriNano, OCR, transcription, TTS, RAG or an AI tutor (Phase 4 gate only).
- Expo/native iOS/Android builds (Phase 4 gate only).
- Full 12-language UI support; Phase 3 is en/zu/xh/af only.
- Self-service forgot-password screen; Admin resets through Supabase/auth tooling.
- In-app role management or admin-only screens; Admin and Moderator share S10.
- Paywalls, subscriptions, credits, user-to-user chat, social feed, collections/playlists.
- Inline PDF/DOCX renderer; v1 uses signed downloads and card thumbnails.
- Bulk scraping/import and file types beyond PDF/DOCX.

### 3.4 Key terms (use these names in code)

Use PRD §1.7 exactly: Note, Institution, Course/Module, Moderation queue, Rating, Review/Comment, Favorite, Report. Database columns keep their existing canonical names: `avg_rating`, `stars`, `category`, `view_events`, `year_level`, `document_type`, `file_hash`.

---

## 4. Tech stack, prerequisites and commands

### 4.1 Stack

| Layer | Choice | Version |
| --- | --- | --- |
| Web | Next.js App Router + React + TypeScript | Next 16.4.6, React 19.3, TS 5 |
| Styling | Tailwind 4 + CSS variables | `web/src/app/globals.css` |
| Backend | Next.js Server Components/Actions/Route Handlers | Next 16.4.6 |
| DB/Auth/Storage | Supabase Postgres, Supabase Auth, Supabase Storage | `@supabase/ssr` 0.12.7, `@supabase/supabase-js` 2.118 |
| Tests | Vitest + Playwright + policy SQL tests | Playwright 1.64.1 |
| Deploy | Vercel + Supabase (Phase 5) | config added in Phase 5 |

### 4.2 Prerequisites on the computer

- Node.js 20+ and npm.
- Supabase CLI and Docker (for local Postgres/Storage).
- Playwright browsers (`npx playwright install`).
- A Supabase test project or local `supabase start` with seed data from `supabase/seed.sql`.
- Git remote `ThamiRoneo/EduLink`; use `GH_ACCOUNT=ThamiRoneo` for GitHub CLI calls.

### 4.3 Commands

```bash
cd web
npm install
npm run dev
npm run build
npm run lint
npm run test          # added in Phase 0
npm run test:rls      # added in Phase 1
npm run e2e           # added in Phase 0

cd ../supabase
supabase start
supabase db reset
supabase gen types typescript --local > ../web/src/lib/supabase/database.types.ts
```

Smoke gate before any phase: `npm run lint && npm run build && npm run test`. An empty/no-op test script is a failure, not a pass.

---

## 5. Folder structure

```text
docs/
  App Concept Docs/EduLink - PRD.md          # v1.1 source of truth
  App Concept Docs/EduLink - App Concept Document.md
  IMPLEMENTATION_PLAN.md                     # this file
  stitch-prompts.md
supabase/
  config.jsonc                               # added Phase 0 (local stack config)
  migrations/                                # 15 existing + new contract/security migrations
  seed.sql                                   # added Phase 0
.opencode/opencode.json                        # added Phase 0: pins Supabase MCP to this project ref
web/
  .env.example                               # added Phase 0
  playwright.config.ts                       # unignored in Phase 0
  tests/
    unit/                                    # Vitest
    rls/                                     # policy SQL/role tests
    e2e/                                     # Playwright FL1–FL6
  public/
    manifest.webmanifest                     # Phase 3
    icons/                                   # Phase 3
    sw.js                                    # Phase 3
  src/app/
    layout.tsx, globals.css
    (app)/browse, favorites, my-uploads, profile, notes/[id]
    api/notes/[id]/download/route.ts
  src/app/(auth)/login, register
  src/app/moderation/page.tsx
  src/components/                            # C1–C12
  src/lib/supabase/client.ts|server.ts|middleware.ts|database.types.ts
```

---

## 6. Environment variables and secrets

| Name | Purpose | Example | Required? |
| --- | --- | --- | --- |
| NEXT_PUBLIC_SUPABASE_URL | Project URL | https://xxxx.supabase.co | Yes |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | Browser anon key | eyJ... | Yes |
| SUPABASE_SERVICE_ROLE_KEY | Server-only admin key | eyJ... | Yes, server only |
| SUPABASE_DB_URL | Migration/RLS test DB URL | postgresql://... | CI only |
| NEXT_PUBLIC_APP_URL | Canonical URL for `?next` redirects | http://localhost:3000 | Yes |

`web/.env.example` contains these keys with empty values only. Never commit real values. The service-role key is imported only from server code and must never appear in a client bundle.

---

## 7. Design system and screens

### 7.1 Design tokens

Source: `web/src/app/globals.css` and PRD §9.

| Token | Value |
| --- | --- |
| `--primary` / `--ring` | #2563EB |
| `--primary-foreground` | #FFFFFF |
| `--secondary` / `--muted` | #F8FAFC |
| `--accent` | #7C3AED |
| `--background` / `--card` | #FFFFFF |
| `--foreground` / `--card-foreground` | #0F172A |
| `--muted-foreground` | #475569 |
| `--border` / `--input` | #E2E8F0 |
| `--destructive` | #DC2626 |
| `--radius` | 0.5rem (8px) |
| Font | Inter via `next/font/google`, fallback system-ui |

Phase 0 removes stale `--font-geist-sans` / `--font-geist-mono` entries. Phase 3 adds warning/success tokens when offline and toast states need them.

### 7.2 Shared components

| ID | Component | Phase | Notes |
| --- | --- | --- | --- |
| C1 | NoteCard | 0 | Align props to `avg_rating`, `view_count`, `download_count` |
| C2 | FilterPanel | 0, 3 | Use `document_type`, `year_level`; low-data mode |
| C3 | FileUploader | 0, 1 | Accept `.pdf,.docx` only; max 100MB; server validation mirrored |
| C4 | RatingStars | 0 | Integer 1-5; accessible name |
| C5 | ReviewList | 2 | Not built yet |
| C6 | ReportButton | 2 | Category modal |
| C7 | FavoriteButton | 0, 2 | Auth gating |
| C8 | StatusBadge | 0 | pending/approved/rejected |
| C9 | AuthForm | 0, 2 | Min 8 password, min 2 display name; `?next` |
| C10 | EmptyState | 0 | Exact messages from PRD §8.2 |
| C11 | Toast/Notification | 2 | In-app messages from PRD §4.5 |
| C12 | LanguageSwitcher | 3 | en/zu/xh/af; local persistence; English fallback |

### 7.3 Screens

| ID | Screen | Route | Phase | Key requirement |
| --- | --- | --- | --- | --- |
| S1 | Login | `/login` | 0, 2 | Honours `?next` |
| S2 | Register | `/register` | 0, 2 | Min 8/min 2 rules |
| S3 | Upload | `/upload` | 0, 1 | No client-set status/counts |
| S4 | Home/Browse | `/browse`, `/` | 0, 2, 3 | Filters, offline cache, bottom nav |
| S5 | Search results | `/browse` (filtered) | 0, 2, 3 | Cached results |
| S6 | Note detail | `/notes/[id]` | 0, 1, 2, 3 | Public for approved; signed download |
| S7 | Favorites | `/favorites` | 0, 2, 3 | Cached favorites |
| S8 | Profile | `/profile` | 1, 2, 3 | Safe fields only |
| S9 | My uploads | `/my-uploads` | 0, 2, 3 | Status/rejection reason |
| S10 | Moderation queue | `/moderation` | 1, 2, 3 | Pending + Reports tabs |

Mobile rules: bottom nav per `docs/stitch-prompts.md`, `env(safe-area-inset-*)`, >=44×44px touch targets, labelled form controls, dialogs with `role="dialog"`, `aria-modal`, focus trap and Escape close.

---

## 8. Data model and database

### 8.1 Existing migrations (in order — do not rewrite history)

1. `20251030_init_schema.sql` — core tables and enums.
2. `20251030_profiles_trigger_rls.sql` — profile trigger and RLS (needs replacement).
3. `20251030_storage_bucket.sql` — private `notes` bucket policies.
4. `20251103_add_download_count.sql` — `notes.download_count`.
5. `20251103_add_note_filters.sql` — filter indexes.
6. `20251103_increment_download_rpc.sql` — RPC lacking `search_path`.
7. `20251104_add_description_search.sql` — description search.
8. `20251104_add_document_type.sql` — `document_type` enum.
9. `20251104_add_year_level_and_lecturer.sql` — `year_level`, lecturer.
10. `20251105_courses_catalog.sql` — `courses` table; RLS currently absent.
11. `20251106_add_upload_fields.sql` — extra upload fields.
12. `20251107_add_profile_academic_fields.sql` — profile academic fields.
13. `20251108_add_avatar_support.sql` — avatar URL.
14. `20251109_profile_read_policy_review.sql` — profile read policy review (still permissive).
15. `20251110_add_note_thumbnails.sql` — public thumbnail bucket (needs approval check).

### 8.2 New migrations

| Migration | Phase | Purpose |
| --- | --- | --- |
| `20251128_0001_contract_alignment.sql` | 0 | Add `notes.file_hash` + index; backfill then constrain `year_level` and `document_type`; add missing indexes; keep canonical `avg_rating`, `stars`, `category`, `view_events`. |
| `20251128_0002_privacy_rls.sql` | 1 | Replace `profiles USING (true)` with safe column grants/view; add self/mod policies; enable and lock `courses`. |
| `20251128_0003_secure_rpcs.sql` | 1 | Replace permissive policies with pinned-`search_path` RPCs for status, ratings, reports, views, downloads. |
| `20251128_0004_storage_security.sql` | 1 | Signed download only for approved notes; thumbnails public only when parent approved; remove broad public thumbnail policy. |
| `20251128_0005_audit_notifications.sql` | 1/2 | `audit_log`, `notifications`, rate-limit buckets/function. |
| `supabase/seed.sql` | 0 | 2–3 approved notes, 1 pending, 1 report, 1 moderator, 1 admin, courses, 4 locales. |

### 8.3 Code contract corrections (Phase 0)

| Current code | Canonical target | Evidence |
| --- | --- | --- |
| `file_hash` written but column missing | add column in migration | `web/src/components/upload/upload-form.tsx:205,441` |
| `rating_avg` | `avg_rating` | `web/src/components/browse/browse-notes.tsx:46,164,181,230,246,435`; `note-detail.tsx:127` |
| `ratings.value` | `ratings.stars` | `web/src/components/notes/note-detail.tsx:33,68` |
| `views` / `downloads` inserts | `view_events` + `increment_download_count` RPC | `note-detail.tsx:35,49` |
| `reports.reason` | `reports.category` | `note-detail.tsx:75` |
| arbitrary file/type/year values | `document_type` enum + `year_level` text choices | `browse-notes.tsx:10-18`; upload form year state |
| card reads `note.rating` / `note.views` | `avg_rating` / `view_count` | `web/src/components/favorites/favorites.tsx:255-256` |
| README says Next 15, `packages/shared/`, `/api/v1`, 3 migrations | actual Next 16 tree and 15 migrations | `README.md:7,15,43-46,64` |

### 8.4 Relationships and delete behaviour

- `profiles.id` references `auth.users` ON DELETE CASCADE.
- Notes cascade to ratings/reviews/favorites/reports/view_events/audit_log/notifications where applicable.
- Deleting a note removes its storage objects via a server-side hook; clients cannot delete storage objects directly.
- Courses use ON DELETE SET NULL from notes.

### 8.5 Status changes

- Note: `pending -> approved | rejected` by moderator RPC only; rejected -> pending only via a new upload, not client update.
- Report: `open -> resolved | dismissed` by moderator RPC only.
- Notification: unread (`read_at IS NULL`) -> read by owner only.

### 8.6 Indexes

- Existing indexes plus: `notes(file_hash)`, `notes(document_type)`, `notes(year_level)`, `notes(download_count)`, `view_events(note_id, viewed_at)`, `audit_log(actor_id, created_at)`, `notifications(user_id, read_at)`.

### 8.7 Seed data and test accounts

- `moderator@edulink.test` (seeded moderator), `admin@edulink.test` (seeded admin), `student@edulink.test` (user).
- 3 approved notes across ≥2 institutions, 1 pending note, 1 open report, sample courses.
- Passwords are injected from CI secrets, never committed.

---

## 9. Security and permissions

### 9.1 Enforcement map

| Rule | Enforcement point | Test |
| --- | --- | --- |
| BR14 server-controlled fields | Revoke UPDATE on protected columns; RPCs only; trigger guard | T26 |
| BR15 self-rating/one rating | UNIQUE(note_id,user_id) + `user_id <> uploader_id` in RPC/policy | T27, T10, T11 |
| BR16 profile privacy | Column grants + safe view; client selects only `display_name, avatar_url, institution_affiliation` | T28 |
| BR17 rate limits | DB/edge rate-limit buckets with exact thresholds | T29 |
| BR18 storage access | Signed URL RPC checks `status='approved'`; thumbnail policy checks parent note | T30 |
| BR19 machine translation label | Phase 4 renderer only; original text retained | T31 |
| RBAC BR11 | Middleware prefixes + server role checks on every RPC | T17 |

### 9.2 POPIA/privacy rules

- Public queries never return email, role or `.ac.za` flag.
- View events store `ip_hash`, never raw IP.
- Signed URLs are short-lived (≤10 minutes) and server-authorized.
- Audit log records moderator/admin actions; clients cannot update or delete audit rows.
- No credentials or personal data in logs, tests, docs or the vault.

### 9.3 File and storage rules

- Client validates extension, MIME and 100MB cap; server repeats validation and checks magic bytes.
- Storage paths: `notes/{user_id}/{note_id}/{filename}` and `note-thumbnails/{user_id}/{note_id}.webp`.
- `.doc` is rejected (bucket and PRD allow only PDF/DOCX).
- All `SECURITY DEFINER` functions set `search_path = public, pg_temp`.

---

## 10. Backend operations

| Operation | Actor | Implementation | Audit |
| --- | --- | --- | --- |
| `create_note` | User | Server action; computes/accepts server `file_hash`; status forced pending | no |
| `set_note_status` | Moderator/Admin | RPC `set_note_status(note_id, target, reason)` | yes |
| `create_rating` | User | RPC validates not-own + unique; updates `avg_rating`/`rating_count` | no |
| `create_review` | User | RPC validates <=500 chars and rate limit | no |
| `create_report` | User | RPC maps category; rate limit; creates notification to reporter | no |
| `resolve_report` | Moderator/Admin | RPC sets status/resolved_by/resolved_at | yes |
| `record_view` | Any | RPC inserts `view_events` with dedup window (user/session 30 min, anonymous IP hash 24h) | no |
| `get_download_url` | Any for approved | Route handler checks note status then creates signed URL; calls `increment_download_count` | yes |
| `toggle_favorite` | User | RPC with unique pair | no |
| `get_my_profile` | Owner | RPC returning full private fields for self only | no |

Error shape: `{ code, message, field? }`. Auth failures redirect to `/login?next=<original>`. Never leak whether a pending/rejected note exists to anonymous callers.

---

## 11. Navigation rules

| Path | Rule |
| --- | --- |
| `/`, `/browse`, `/notes/[id]` | Public; detail renders approved notes only; guests get login prompts for write actions |
| `/login`, `/register` | Guest/any; redirect to `next` if present |
| `/upload`, `/favorites`, `/profile`, `/uploads` | Auth required; set `?next` on redirect |
| `/moderation` | Moderator/Admin only; others redirected to `/browse` with message |
| `/api/notes/[id]/download` | Approved note only; server-generated signed URL |

Canonical route is `/my-uploads`. `PROTECTED_PREFIXES` stays `['/profile','/upload','/my-uploads','/favorites','/moderation']`. `login-form.tsx` must consume `?next`.

---

## 12. Testing strategy

- TDD per T#; unit tests with Vitest, integration/RLS with a local Supabase test DB, E2E with Playwright.
- Playwright config and tests are committed. Delete ignore rules in `web/.gitignore` for `/tests`, `playwright.config.ts` and test-output artifacts.
- Every PR: `npm run lint && npm run build && npm run test && npm run e2e`. Phase 1+ adds `npm run test:rls`.
- Accessibility checks: labelled inputs, dialog roles/focus trap/Escape, 44×44 targets, axe on S4/S6/S10.
- Migration test: `supabase db reset` from zero with seed, then run T1–T19.
- T31 is written in Phase 4 only; do not fake-pass it in web v1.

---

## 13. Phases

### Phase 0 — Stabilise contracts

**Goal:** make client code and schema agree; make a fresh clone verifiable.

Tasks:
1. Add `.env.example`, seed file, test scripts, tracked Playwright config; fix `.gitignore`.
2. Add `file_hash` migration and wire duplicate flagging in upload form.
3. Replace `rating_avg` with `avg_rating` in browse/detail; replace `ratings.value` with `stars`.
4. Replace `views`/`downloads` inserts with `view_events` and the download RPC; fix download_count column usage.
5. Replace `reports.reason` with `category` and the four exact choices.
6. Bind `document_type` and `year_level` in upload/browse; reject arbitrary enums/years.
7. Fix favorites cards (`avg_rating`, `view_count`, shared-note ids) and note-card props.
8. Enforce min 8 password / min 2 display name in profile form.
9. Align `?next` consumption and route prefixes.
10. Update README to actual stack/scripts/structure; remove stale design-token values from docs except PRD §9.
11. Remove stale Geist token entries in `globals.css`.

Exit: T1–T19 pass; `npm run build` clean; no references to phantom fields/tables.

### Phase 1 — Trust, safety, privacy

**Goal:** close every server-side trust hole found in the gap check.

Tasks:
1. Replace public profile SELECT with safe column grants/view and owner RPC.
2. Revoke client UPDATE on server-controlled note columns; force transitions through `set_note_status`.
3. Add self-rating and unique-rating enforcement in DB/RPC.
4. Add DELETE policy/RPC for own notes plus storage cleanup; moderator delete path.
5. Enable RLS and read-only policies on `courses`.
6. Pin `search_path` on every `SECURITY DEFINER` function, including `increment_download_count`.
7. Fix private-note SELECT and signed URL generation for approved notes.
8. Restrict thumbnails to approved parent notes.
9. Add `audit_log` and rate-limit buckets/functions with PRD thresholds.
10. Add server-side file magic-byte/MIME validation and reject `.doc`.
11. Replace "Verified" label for `.ac.za` with "Academic email flagged" or remove it.

Exit: T26–T30 pass; T28 shows no private profile fields; T30 denies pending/rejected assets.

Local evidence: migrations `20251130_0001_phase1_trust_boundaries.sql`,
`20251130_0002_phase1_storage_audit_ratelimit.sql` and
`20251204_0001_phase1_moderator_note_visibility.sql` were applied to the pinned
local stack only. RLS suite: 17 tests covering T26–T30, BR11 moderator queue
visibility, BR17 upload/report thresholds, audit trail and `search_path`
pinning. Client writes now go through `get_my_profile`, `set_note_status`,
`create_rating`, `create_report`, `record_view` and `delete_note`; thumbnails
resolve through an authorising API route. Note queries embed uploader profiles
through the explicit `notes_uploader_id_fkey` relationship. Auth throttling
remains Supabase Auth's built-in control; the DB buckets cover upload, rating,
report and review entry points.

### Phase 2 — Complete documented core flows

**Goal:** finish F1–F13 with the exact states/messages in PRD §8.2.

Tasks:
1. Build ReviewList and rating/review modal with accessible dialog behaviour.
2. Build report modal with category dropdown and confirmation toast.
3. Add S10 Reports tab and preview/download for pending notes.
4. Add in-app notifications table/UI for PRD §4.5 exact messages.
5. Allow guest detail for approved notes; keep write actions behind login prompts.
6. Implement view-count dedup via `view_events`.
7. Ensure approval/rejection/report notifications and toasts fire.
8. Replace native `confirm()` with an accessible delete dialog.
9. Fix share/ids handling in favorites and browse.
10. Verify all S1–S10 states.

Exit: T1–T30 pass; F1–F13 verified against PRD §8.2.

### Phase 3 — Offline/low-data + localisation

**Goal:** make the web app usable on prepaid data and in local languages. No QVAC.

Tasks:
1. Add PWA manifest, icons, service worker; cache only approved browse/detail payloads and app shell.
2. Add low-data mode: defer thumbnails and non-critical assets; text-first cards.
3. Add offline banners and hide write actions; preserve PRD §8.2 messages.
4. Add bottom navigation per `docs/stitch-prompts.md` and `env(safe-area-inset-*)`.
5. Fix a11y: dialog roles, focus trap, Escape, labelled rating stars/file input/filters; 44×44 dots.
6. Add `next-intl` (or equivalent) with reviewed en/zu/xh/af catalogues and C12.
7. Persist locale locally; English fallback with logged missing key.
8. Add warning/success tokens to `globals.css` and sync PRD §9.
9. Fix `credits.json` missing image reference.

Exit: T20–T25 pass; mobile states verified on a throttled phone viewport; no machine translation shipped.

### Phase 4 — Expo/native + QVAC (gated)

**Goal:** future native offline intelligence. Do not start without "Start Phase 4".

Tasks:
1. Expo app shell sharing pure validation/formatting logic with web.
2. Feasibility spike: `@qvac/sdk` browser vs Expo/Kotlin path; do not assume browser support.
3. Use `AfriNano` (17–42MB) for isiZulu-only low-memory surfaces; use `AfriSLM-0.8B` where quality matters.
4. On-device translation of note titles/descriptions; label "Machine-translated" with original available (BR19).
5. OCR of photographed notes on device; never auto-publish without moderation.
6. RAG/grounded tutor that cites exact peer notes; no autonomous assessment/medical/legal/copyright decisions.
7. Confirm licence terms: weights Apache 2.0 for research/education; synthetic data CC-BY-NC 4.0.

Exit: T31 passes; offline translation works on an entry-level Android device; human reviewers sign off quality.

### Phase 5 — Beta/deploy/verify

**Goal:** repeatable deploy and pilot evidence.

Tasks:
1. CI workflow running lint, build, unit, RLS and E2E tests.
2. Deployment config (`vercel.json` or project settings) and migration runner documented.
3. Analytics for G1–G6 and error tracking/error boundary.
4. Pilot with ≥2 SA institutions; collect feedback and action reports within 48h (G3).
5. Final manual pass of S1–S10 on phone/tablet/desktop.

Exit: all gates in §15 pass and §16 checklist signed off.

---

## 14. Traceability matrix

| PRD ID(s) | Phase(s) | Tests / evidence |
| --- | --- | --- |
| F1–F13 | 0, 1, 2 | T1–T19, T26–T30 |
| F14, US8, FL5 | 3 | T20, T21, T22 |
| F15, US9, FL6, C12 | 3 | T23, T24, T25 |
| BR14 | 1 | T26, EC11 |
| BR15, BR13 | 1 | T10, T11, T27, EC3 |
| BR16 | 1 | T3, T28 |
| BR17 | 1 | T29, EC6 |
| BR18 | 1, 2 | T30, EC12 |
| BR19 | 4 | T31 |
| S10 Reports tab | 2 | T13, T15, T16 |
| Notifications §4.5 | 2 | E2E toast/notification checks |
| S4–S7/S9 offline states | 3 | T20–T22, EC9 |
| M1/M2 dialog a11y | 2, 3 | axe checks |
| G1–G6 | 5 | analytics dashboard + pilot report |

---

## 15. Acceptance test checklist

### 15.1 Before every PR

- [x] `cd web && npm run lint` — clean, 0 problems
- [x] `cd web && npm run build` — passes with placeholder public Supabase env (13 routes compiled)
- [x] `cd web && npm run test` — 4 files, 27 tests passed
- [x] `cd web && npm run e2e` — 4 tests passed (2 specs × chromium + mobile)
- [x] Phase 1+: `cd web && npm run test:rls` — 2 files, 17 tests passed
- [x] No test skipped, deleted or weakened (Phase 1 added 17 RLS and 8 unit checks)
- [x] PRD IDs referenced in commit message (T26–T30, BR14–BR18)

### 15.2 Phase gates

- [x] Phase 0: T1–T19 pass; no phantom table/column references
- [x] Phase 1: T26–T30 pass; no client self-approval (migrations `20251130_0001`/`0002` and `20251204_0001`, RLS suite green)
- [ ] Phase 2: all S1–S10 states verified
- [ ] Phase 3: T20–T25 pass; offline and 4 locales verified
- [ ] Phase 4: explicit "Start Phase 4"; T31 passes
- [ ] Phase 5: CI green; deploy verified

---

## 16. Final release checklist

- [ ] PRD v1.1 and this plan are in sync; no undocumented feature added
- [ ] All F1–F15 implemented or explicitly deferred
- [ ] All BR1–BR19 enforced and tested
- [ ] All S1–S10 states and M1–M2 dialogs pass a11y checks
- [ ] RLS/privacy review signed off; no email/role leaks
- [ ] Storage review signed off; no pending/rejected assets public
- [ ] Rate limits and audit log verified
- [ ] PWA/offline and low-data mode verified on throttled mobile viewport
- [ ] en/zu/xh/af catalogues reviewed by humans
- [ ] QVAC absent from v1; licence reviewed before Phase 4
- [ ] README, `.env.example`, seed and deploy docs accurate
- [ ] No secrets in repository or vault

---

## 17. Progress log

| Date | Phase | Status | Evidence |
| --- | --- | --- | --- |
| 2026-11-28 | Docs | Done | PRD matched to v1.1; this plan created from it; code/schema gap register embedded in §8 and phase backlog |
| 2026-11-28 | Phase 0 | Not started | Awaiting human "Start Phase 0" |
| 2026-11-29 | Phase 0 | Complete on web and pinned Supabase; local seed reset blocked | Lint clean; 19/19 unit tests; final `next build` clean with placeholder env; 2/2 Playwright smoke tests (chromium + mobile); migration/seed added; pinned schema, indexes, constraint and RPC verified; local Supabase start blocked by uncached Docker images |
| 2026-11-30 | Phase 0 | Complete including local stack; infra fixes committed | EduLink containers rebuilt on non-default ports (API 55421, DB 55422, Studio 55423, Mailpit 55424); 16 migrations applied in order; seed verified with 3 courses, 4 notes, 1 report and 3 profiles; five contract indexes, `notes_year_level_check` and `increment_download_count(note_id uuid)` verified; lint clean; 19/19 unit tests; build clean with placeholder env; 2/2 Playwright smoke tests (chromium + mobile); no push |

---

## 18. Clarifications needed

All v1 decisions are resolved in PRD §13.3. No clarification is blocking Phase 0–3.

| Item | Status | Note |
| --- | --- | --- |
| Duplicate detection | Resolved | SHA-256 flag for moderator, no auto-block |
| Download vs inline | Resolved | Signed download only in v1 |
| Self-rating | Resolved | UI + DB/RPC enforcement |
| Tags taxonomy | Resolved | Max 5 lowercase free-text tags, <=30 chars |
| Moderator capacity | Resolved | 2 seeded moderators + 1 admin; manual expansion above ~50 queued items |
| Language scope | Resolved | Phase 3 en/zu/xh/af; others later with reviewers |
| QVAC phase | Resolved | Phase 4 only; human must say "Start Phase 4" |
| Design token source | Resolved | `web/src/app/globals.css` wins; PRD §9 mirrors it |

---

## 19. Change log

| Version | Date | What changed |
| --- | --- | --- |
| v1.0 | 2026-11-28 | Initial plan created from PRD v1.1; QVAC gated to Phase 4; code gap register mapped to Phases 0–2. |
