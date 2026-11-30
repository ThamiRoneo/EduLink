# EduLink PRD — v1.1

Oct 27, 2026 · @Melsoft

## Document conventions
A PRD (Product Requirements Document) is the single source of truth for what you are building, who it is for, and how you will know it works.

### Rules for this document
1. **Brackets and "e.g." are hints, never answers.** Replace everything inside [square brackets] with your own content.
2. **Delete the guidance when you are done:** the italic *Why this matters* lines and the Tips. Keep the headings, table headers and your own content.
3. **Required, Recommended or Optional.** Every section heading is tagged: Required parts must be completed. Recommended parts should be completed, unless you write one line explaining why not. Optional parts may be deleted.
4. **Never write "N/A" silently.** If something does not apply, write "None in v1" or "Not needed because …".
5. **Be specific and use numbers.**
6. **Use IDs and keep them unique.** F# = feature, BR# = business rule, US# = user story, S# = screen, M# = modal or pop-up, G# = goal, T# = test
7. **Everything must connect.** Every feature has at least one user story. Every user story has at least one screen. Every screen appears in at least one flow.
8. **One word per idea.** Choose your key terms in Section 1.7 and use exactly those words everywhere.
9. **Keep the MVP focused:** group required capability areas (auth, upload, moderation, discovery, engagement, offline) into features; use 6 to 12 full screens. Modals and pop-ups do not count towards the 12.
10. **Plain English.**
11. **Worked example.** Use the worked example as a guide, not as content to copy.

**Document details** (Required)

| Field | Your answer |
|---|---|
| Product name | EduLink |
| Author(s) | Thami Sithole |
| Course code and cohort | AISD - SNPL2026 |
| Facilitator / reviewer | Mnelisi Maswanganyi |
| Link to your original app idea | docs/App Concept Docs/EduLink - App Concept Document.md |
| GitHub repository | https://github.com/ThamiRoneo/EduLink |
| Version | v1.1 |
| Status | Ready for implementation — gap-closure revision |

**Change log** (Required)

| Version | Date | Section(s) changed | What changed | Regenerated? (screens / MASTER.md / none) |
|---|---|---|---|---|
| v0.1 | 2026-10-30 | All | First draft from concept document | none |
| v1.0 | 2026-10-30 | All | Completed all sections per template, filled all fields, resolved all items | none |
| v1.1 | 2026-11-28 | §§1–15 | Gap-closure revision: web-only v1, server-side RBAC rules, offline/i18n scope, QVAC deferred, code-token design truth, actual Supabase stack, reopened and closed decisions | none |

## 1. Product overview (Required)

**1.1 Product name:** EduLink

**1.2 One-line pitch** (20 words or fewer, in exactly this pattern): EduLink helps South African university students to upload, discover, and review peer notes so that they can find quality course-relevant study material for free.

**1.3 Problem statement** (3 to 5 sentences, at least one number): South African university students rely heavily on fragmented informal channels like WhatsApp groups to access lecture notes and past material. Many commercial platforms gatekeep quality notes behind paywalls or credits, making access inequitable. With limited mobile data budgets and no reliable way to judge note quality, students waste time and money. These barriers make exam preparation harder and exclude students not in the "right" sharing groups.

**1.4 Solution** (3 to 5 sentences): EduLink provides a moderated, searchable repository of student notes where users can upload notes in PDF or DOCX format (max 100MB) with metadata including institution, course/module, year, and tags. Students can browse and filter by those attributes, see view counts, save favorites, rate (1-5 stars), leave short reviews/comments, and report abusive or incorrect notes. All uploads require moderation before becoming visible, ensuring a safer, more trustworthy space for sharing study material.

**1.5 Platform** (choose one):
- Web-first v1

Design and build first: responsive web application. Native iOS/Android apps are deferred to the Expo/native phase (Phase 4) and are not in v1 scope.

**1.6 Vision** (Optional, 1 to 2 sentences): Within 2 years, EduLink will become the trusted, student-first notes library for South African universities—offline-capable, local-language, quality-assured through community moderation, and discoverable by course context across most major institutions.

**1.7 Key terms** (Required, 3 to 8 terms): The words your app uses for its main ideas, with one exact meaning each. Use these words, and only these words, everywhere.

| Term | Exact meaning in this app |
|---|---|
| Note | A study document uploaded by a user in PDF or DOCX format. |
| Institution | A South African university or TVET institution. |
| Course/Module | An academic course or module identified by course code/name and its `year_level` (e.g. "1st Year", "Postgrad"). |
| Moderation queue | The list of uploads awaiting review before becoming publicly visible. |
| Rating | A 1-5 star rating given by an authenticated user to a note (one per user per note). |
| Review/Comment | A short text feedback (max 500 chars) left by an authenticated user on a note. |
| Favorite | A note saved by an authenticated user to their personal favorites list. |
| Report | A flag submitted by an authenticated user about a note (Abuse, Incorrect/Misleading, Copyright, Other). |

## 2. Users, personas and roles (Required)

**2.1 Primary user:** South African university students (ages 18-25), primarily first through final year, using Android/iOS phones or web on campus with mixed WiFi/mobile data, English plus local languages, tech comfort Medium-High.

**2.2 Secondary users** (Recommended): Moderators and admins who review uploads and reports. None other in v1.

**2.3 Personas** (2 or 3)

| Field | Persona 1 | Persona 2 |
|---|---|---|
| Name and age | Thandi, 19 | Sipho, 23 |
| Role (from 2.4) | User | User |
| Occupation / situation | First-year student at UP | Senior student at UCT |
| Device and connectivity | Android phone, prepaid data, occasional campus WiFi | Android/iOS, mixed data/WiFi |
| Tech comfort | Medium | High |
| Language(s) | English, isiZulu | English, isiXhosa |
| Goal | Find module notes quickly without joining many WhatsApp groups | Share structured notes and get feedback/reputation |
| Frustrations today | Paywalls, can't tell if notes are correct, scattered across groups | Notes lost in groups, no feedback/credit |
| How the app helps | Filter by module/year/institution, ratings/reviews, favorites | Upload PDF/DOCX, get ratings/reviews, visibility by course context |
| Quote | "I just need notes for CSC101 this year that won't cost me data credits or money." | "If I can help someone pass while getting feedback, it's worth uploading." |

**2.4 Roles and permissions.**

| Role | How someone gets this role | Can do | Cannot do |
|---|---|---|---|
| Guest | Unauthenticated visitor | Browse approved notes, view approved note detail, search/filter, switch UI language | Upload, rate, review, favorite, report, access profile/mod queue |
| User | Registers with email+password (open registration) | All Guest actions + upload notes (goes to pending), rate/review (not own), favorite, report, manage profile/favorites/my uploads | Access moderation queue, change roles, approve/reject uploads, set server-controlled note fields |
| Moderator | Seeded by Admin (not self-assigned) | All User actions + access S10, approve/reject uploads with reason, review/open/resolve/dismiss reports, preview/download notes, view audit info | Manage user roles, system configuration, change another user's password in-app |
| Admin | Seeded initially (not self-assigned) | Same in-app surface as Moderator (S10) + manual role/password resets outside the app | Use a separate admin screen (none in v1), bypass audit logging |

**2.5 Admin** (Required): There are no separate admin screens in v1. Admin and Moderator share **S10 Moderation queue**; role and password changes are performed by seeded Admin accounts through Supabase/auth tooling, not through an in-app role-management UI. Roles are seeded, never self-assigned.

## 3. Goals, success metrics and non-goals (Required)

**3.1 Goals**

| # | Goal | Metric (what you count) | Target | How you will check it |
|---|---|---|---|---|
| G1 | Accessibility | % of notes discoverable via filters | >= 80% | Filter usage analytics (count of notes returned via filter queries / total approved notes) |
| G2 | Quality assurance | % of published notes with >=1 rating or review | >= 40% | Count notes with rating_count>=1 or reviews>=1 / total approved notes |
| G3 | Trust/safety | % of reports actioned within 48 hours | >= 90% | (Reports with status resolved/dismissed and actioned within 48h) / total reports * 100 |
| G4 | Adoption | Registered users (SA universities) | >= 1000 in first 3 months (aspirational) | Count of User accounts created |
| G5 | Engagement | Avg favorites per active user | >= 2 | (Total favorites) / (active users in period) |
| G6 | Content growth | Moderated notes across institutions | >= 500 notes across >= 10 institutions | Count approved notes grouped by institution |

**3.2 Non-goals**

| Non-goal | Why not in v1 |
|---|---|
| Paywalls/subscriptions/credits | Student-first; free in v1 |
| Full document editor/annotations | Focus on sharing/discovery, not editing |
| AI summary/chat over notes | Out of scope for v1 complexity |
| User-to-user messaging/chat | Avoid moderation complexity |
| General social feed | Notes-focused experience |
| File types beyond PDF/DOCX | Defined scope for v1 |
| Bulk scraping/import | Manual/community-driven in v1 |
| Native iOS/Android apps | Deferred to Phase 4; v1 is responsive web only |
| Machine/on-device UI translation, QVAC, OCR/RAG and full 12-language support | Deferred to the Expo/native phase. Phase 3 ships an i18n-ready English source plus reviewed isiZulu, isiXhosa and Afrikaans UI catalogues. QVAC TranslatePsy is content intelligence, not the UI translation engine. |

## 4. Features, business rules and notifications (Required)

**4.1 Feature list**

| ID | Feature name | What the user can do (list every action) | Priority | Goal (G#) | Stories (US#) | Screens (S#) |
|---|---|---|---|---|---|---|
| F1 | Auth (register/login) | Register with email+password, login/logout, flag .ac.za emails, role-based access | Must | G4 | US1 | S1, S2, S8 |
| F2 | Upload notes (PDF/DOCX) | Upload file (PDF/DOCX, max 100MB) with title, institution, course/module, year, tags; submit to pending queue | Must | G6 | US2 | S3, S9 |
| F3 | Moderation queue | View pending uploads, preview/download, approve with audit log, reject with required reason, review reports | Must | G3,G6 | US6 | S10 |
| F4 | Browse & search/filter | Browse home/list, search by keyword, filter by institution, course/module, year, tags; combine filters | Must | G1 | US3 | S4, S5, S6 |
| F5 | Note detail | View metadata, file info, ratings summary, reviews, view count, download/view, show actions by auth state | Must | G1,G2 | US3,US4,US5 | S6 |
| F6 | Ratings (1-5) | Authenticated users rate note 1-5 (one per user per note); update own rating; disallow self-rating | Must | G2 | US4 | S6, M2 |
| F7 | Reviews/comments (short) | Authenticated users leave short review (max 500 chars); view reviews list | Must | G2 | US4 | S6, M2 |
| F8 | Reports | Authenticated users report note with category (Abuse/Incorrect-Misleading/Copyright/Other) and details | Must | G3 | US5 | S6, M1 |
| F9 | View count | Increment view count on note view with deduplication (user/session) | Must | G1 | US3 | S4, S5, S6 |
| F10 | Favorites | Authenticated users toggle favorite; view favorites list; remove favorite | Must | G5 | US7 | S6, S7, S8 |
| F11 | User profile | View profile, see user's uploads and favorites tabs | Should | G5 | US1, US7 | S8 |
| F12 | Browse by institution/course | Navigate by institution then course/module for discoverability | Should | G1 | US3 | S4 |
| F13 | My uploads/status | Track uploads with status (pending/approved/rejected) and show rejection reason | Should | G6 | US2 | S9 |
| F14 | Offline/low-data access | Cache approved browse/detail data for offline reading; show offline banners; low-data mode defers thumbnails and non-critical assets | Must | G1 | US8 | S4, S5, S6, S7, S9 |
| F15 | Localisation (reviewed UI catalogues) | Switch UI language using reviewed catalogues for English, isiZulu, isiXhosa, Afrikaans; persist choice; fall back to English per key | Should | G1 | US9 | S4, S5, S6, S7, S8, S9, S10 |

F1–F13 exist in the codebase but must be completed and verified against the rules below; they are not assumed correct.

**4.2 MVP definition** (one sentence): The smallest version that solves the core problem is EduLink with auth, upload (PDF/DOCX, max 100MB), moderation before publication, browse/filter by institution/course/module/year/tags, note detail, ratings, short reviews, reports, view counts, favorites, and offline cached reading.

**4.3 Future features** (Optional)

- Phase 4 only: QVAC TranslatePsy note translation/OCR and a grounded tutor over saved notes
- In-app user messaging
- Download analytics for uploaders
- Institution verification for .ac.za emails
- Collections/playlists of notes

**4.4 Business rules**

| ID | Rule (exact logic, numbers and limits) | Used by (F#, S#) |
|---|---|---|
| BR1 | File types allowed: only .pdf and .docx. Any other extension or MIME type must be rejected. | F2, S3 |
| BR2 | File size limit: maximum 100MB per upload. Files over 100MB must be rejected with a clear error. | F2, S3 |
| BR3 | Moderation required: all uploads start in status pending. Only notes with status approved are publicly visible. | F2, F3, S3, S6, S9, S10 |
| BR4 | Visibility: rejected notes are visible only to the uploader and moderators with rejection_reason shown. Pending notes visible only to uploader and moderators. | F2, F3, S6, S9, S10 |
| BR5 | Ratings: 1-5 stars only. One rating per (user_id, note_id). Authenticated users only. Users may update their own rating. Self-rating is disallowed. | F6, S6, M2 |
| BR6 | Reviews: short text only, maximum 500 characters. Authenticated users only. | F7, S6, M2 |
| BR7 | Reports: authenticated users only. Must select category (Abuse, Incorrect/Misleading, Copyright, Other). Reports go to moderation queue with status open. | F8, S6, M1, S10 |
| BR8 | View count: increment on note detail view with deduplication by user/session to avoid inflation. | F9, S4, S5, S6 |
| BR9 | Favorites: authenticated users only. Unique (user_id, note_id). Toggle to add/remove. | F10, S6, S7, S8 |
| BR10 | Auth: open registration with email+password. Flag emails ending with .ac.za (no hard gate in v1). | F1, S1, S2 |
| BR11 | RBAC: roles Guest/User/Moderator/Admin enforced on protected routes and actions. Only Moderator/Admin can access moderation queue. | F1, F3, S1, S10 |
| BR12 | Rate limits: sensible rate limits applied to auth, upload, and report endpoints. | F1, F2, F8, S1, S2, S3, M1 |
| BR13 | Self-rating disallowed: if user_id == uploader_id, rating action must be prevented with message. | F6, S6, M2 |
| BR14 | Server-controlled fields: clients may never set `status`, `approved_by`, `approved_at`, `avg_rating`, `rating_count`, `view_count`, `download_count` or `file_hash`. Only moderator RPCs/triggers may change them; client attempts are rejected. | F2, F3, F5, F6, F9, F13, S3, S6, S9, S10 |
| BR15 | Rating enforcement is server-side: unique `(user_id, note_id)` and `user_id <> uploader_id` are enforced by DB constraints/policies/RPC, not only by the UI. | F6, S6, M2 |
| BR16 | Public profile privacy: anonymous/other-user reads expose only `display_name`, `avatar_url` and `institution_affiliation`. `email`, `role` and `email_flag_acza` are never publicly readable. | F1, F11, S8 |
| BR17 | Server-side rate limits: auth 10 requests/IP/15 min; upload 10/user/hour; report, rating and review 30/user/hour. Exceeded limits return a clear retry message. | F1, F2, F6, F7, F8, S1, S2, S3, S6, M1, M2 |
| BR18 | Storage access: private `notes` objects are downloadable only by the uploader, moderators, or a server-generated signed URL for an **approved** note. `note-thumbnails` objects are public only when the parent note is approved; pending/rejected thumbnails are never public. | F2, F3, F5, S3, S6, S10 |
| BR19 | Machine-translated content (Phase 4 QVAC only) is labelled "Machine-translated", keeps the original text available, and is never used for moderation, legal/terms text, assessment instructions, or copyright decisions. Reviewed Phase 3 UI catalogues are not machine translations. | F15, S4–S10, Phase 4 |

**4.5 Notifications** (Required)

| Trigger | Who receives it | Channel (in-app / push / email / SMS) | Exact text | Tapping it opens |
|---|---|---|---|---|
| Upload approved (moderator approves pending note) | Uploader (User) | in-app | "Your note '[title]' has been approved and is now visible on EduLink." | S9 (My uploads) or S6 (Note detail) |
| Upload rejected (moderator rejects with reason) | Uploader (User) | in-app | "Your note '[title]' was rejected. Reason: [reason]." | S9 (My uploads) |
| Report submitted (user submits report) | Reporter (User) | in-app | "Thanks for reporting. We'll review it." | S6 (Note detail) |

## 5. Accounts and sign-in (Required)

| Decision | Your answer |
|---|---|
| Do you need accounts? | Yes - accounts required for upload, rate, review, favorite, report. Browse is possible as Guest. |
| Sign-up method(s) | Email + password (open registration) |
| Log-in method(s) | Email + password |
| Email verification? (yes/no + details) | No in v1 (can add later). Flag .ac.za emails for prioritization/statistics. |
| Password rules (exact) | Minimum 8 characters, enforced in registration, login and profile password change. Show inline validation errors. |
| Username/display name rules | Display name required on registration and profile updates (min 2 chars), enforced client and server. |
| Age gate? (yes/no + rule) | No explicit age gate in v1; follow general terms. |
| Roles in v1 (list exactly) | Guest, User, Moderator, Admin |
| What can a logged-out user do? | Browse approved notes, view note detail, search/filter. Cannot upload/rate/review/favorite/report. |
| What must be logged-in to do? | Upload, rate, review, favorite, report, access profile/favorites/my uploads. |
| Session / "remember me"? | Standard session persistence on device (remember me optional). |
| "Forgot password"? | Deferred in v1. Seeded Admin resets passwords through Supabase/auth tooling; no self-service reset screen. |
| Account deletion? | Not required in v1 - None. |
| Anything else? | Flag .ac.za emails; RBAC enforced server-side. |

## 6. User stories, acceptance criteria and edge cases (Required)

**Rules**
- Every Must and Should feature has at least one story.
- Every story has 2-4 acceptance criteria (AC#), written as Given / When / Then.
- Include at least one unhappy path per story where it makes sense.
- Test IDs are T# and linked to criteria.

### 6.1 Stories

| ID | User story (As a / I want / so that) | Feature (F#) | Screens (S#) | Priority |
|---|---|---|---|---|
| US1 | As a guest/user, I want to register/login and manage my profile so that I can access protected features. | F1, F11 | S1, S2, S8 | Must |
| US2 | As a logged-in user, I want to upload a PDF/DOCX (<=100MB) with metadata so that I can share notes. | F2, F13 | S3, S9 | Must |
| US3 | As any user, I want to browse/filter by institution/course/module/year/tags and search so that I can find relevant notes quickly. | F4, F9, F12 | S4, S5, S6 | Must |
| US4 | As a logged-in user, I want to rate (1-5) and leave a short review so that I can signal quality and help others. | F6, F7 | S6, M2 | Must |
| US5 | As a logged-in user, I want to report abusive/incorrect notes so that I can help keep content safe and accurate. | F8 | S6, M1 | Must |
| US6 | As a moderator/admin, I want to approve/reject pending uploads with a reason so that only appropriate notes become visible. | F3 | S10 | Must |
| US7 | As a logged-in user, I want to favorite notes and view my favorites so that I can save notes for later. | F10, F11 | S6, S7, S8 | Must |
| US8 | As a student on prepaid data, I want cached notes and a low-data mode so that I can keep studying offline without spending extra data. | F14 | S4, S5, S6, S7, S9 | Must |
| US9 | As an isiZulu/isiXhosa/Afrikaans speaker, I want to switch the UI language so that I can understand the app without relying on machine translation. | F15 | S4, S5, S6, S7, S8, S9, S10 | Should |

### 6.2 Acceptance criteria

| AC ID | Story (US#) | Test (T#) | Given / When / Then |
|---|---|---|---|
| AC1.1 | US1 | T1 | Given I am a guest, When I register with valid email+password and display name, Then my account is created and I am logged in. |
| AC1.2 | US1 | T2 | Given I am logged out, When I try to upload, Then I am prompted to login. |
| AC1.3 | US1 | T3 | Given I register with a .ac.za email, When account is created, Then email is flagged as .ac.za (visible to system). |
| AC2.1 | US2 | T4 | Given I am logged in, When I upload a PDF/DOCX under 100MB with required metadata, Then upload is submitted with status pending and appears in My uploads. |
| AC2.2 | US2 | T5 | Given I am logged in, When I upload a file over 100MB or wrong type, Then I see a clear validation error and upload is not submitted. |
| AC2.3 | US2 | T6 | Given my upload is rejected, When I view My uploads, Then I see status rejected with rejection reason. |
| AC3.1 | US3 | T7 | Given approved notes exist, When I filter by institution/course/module/year/tags, Then results update to match filters. |
| AC3.2 | US3 | T8 | Given I apply filters with no results, When results load, Then I see empty state "No notes match your filters." |
| AC3.3 | US3 | T9 | Given I view a note detail, When page loads, Then view count increments (with deduplication). |
| AC4.1 | US4 | T10 | Given I am logged in and not the uploader, When I rate 1-5 and submit, Then rating is saved (one per user). |
| AC4.2 | US4 | T11 | Given I am the uploader, When I try to rate my own note, Then action is prevented with message. |
| AC4.3 | US4 | T12 | Given I am logged in, When I add a review over 500 chars, Then I see validation error (max 500). |
| AC5.1 | US5 | T13 | Given I am logged in, When I report with a category, Then report is submitted and I see confirmation toast. |
| AC5.2 | US5 | T14 | Given I am not logged in, When I try to report, Then I am prompted to login. |
| AC6.1 | US6 | T15 | Given I am a moderator, When I approve a pending note, Then status becomes approved and note becomes publicly visible. |
| AC6.2 | US6 | T16 | Given I am a moderator, When I reject without reason, Then I cannot reject (reason required). |
| AC6.3 | US6 | T17 | Given I am not a moderator, When I try to access moderation queue, Then access is denied. |
| AC7.1 | US7 | T18 | Given I am logged in, When I toggle favorite on a note, Then it is added/removed and appears/disappears in Favorites. |
| AC7.2 | US7 | T19 | Given I am not logged in, When I try to favorite, Then I am prompted to login. |
| AC8.1 | US8 | T20 | Given I previously loaded approved notes, When I go offline and open Browse, Then cached notes are shown with an "Offline — showing cached notes" banner. |
| AC8.2 | US8 | T21 | Given I am offline, When I attempt upload/rate/review/report, Then the action is blocked with "You're offline. Check your connection." and no partial write occurs. |
| AC8.3 | US8 | T22 | Given low-data mode is on, When I browse, Then thumbnails and non-critical assets are deferred and text-only cards render first. |
| AC9.1 | US9 | T23 | Given I select isiZulu, When I navigate S4–S10, Then reviewed catalogue strings are displayed instead of English strings. |
| AC9.2 | US9 | T24 | Given I select isiXhosa and reload the app, When the app loads, Then my language choice persists. |
| AC9.3 | US9 | T25 | Given a key is missing from the selected catalogue, When the string renders, Then the English fallback is shown and the missing key is logged. |
| AC1.4 | US1 | T28 | Given an anonymous caller, When profiles are queried, Then `email`, `role` and `email_flag_acza` are absent from every returned row (BR16). |
| AC3.4 | US3 | T30 | Given a note is pending or rejected, When an anonymous caller requests its signed download URL or thumbnail, Then access is denied (BR18). |
| AC4.4 | US4 | T27 | Given I am the uploader, When I call the rating RPC directly, Then the database rejects the write with a self-rating error (BR15). |
| AC5.3 | US5 | T29 | Given I have submitted 30 reports in an hour, When I submit another, Then the server returns a rate-limit error (BR17). |
| AC6.4 | US6 | T26 | Given I am the uploader, When I send `status: approved` in an update request, Then the server rejects it and the note remains pending (BR14). |
| AC9.4 | US9 | T31 | Given Phase 4 QVAC translation is enabled, When a translated note is displayed, Then it is labelled "Machine-translated" and the original text remains available (BR19). |

### 6.3 Edge cases (at least 5)

| EC ID | Edge case | Expected behaviour | Linked (US#/BR#) |
|---|---|---|---|
| EC1 | Corrupted/invalid file uploaded | Reject with clear error; do not create pending note | US2, BR1, BR2 |
| EC2 | Duplicate file content uploaded | Store SHA-256 `file_hash`; flag exact duplicates for the moderator but still accept as a new pending upload | US2, BR3, BR14 |
| EC3 | User rates their own note | Prevent action with message; rating not created/updated | US4, BR5, BR13 |
| EC4 | Upload near 100MB or slow connection | Enforce size limit client+server; show progress/errors clearly | US2, BR2 |
| EC5 | Missing required metadata on upload | Form validation prevents submit with specific field errors | US2, BR1, BR2, BR3 |
| EC6 | Rapid repeated reports | Rate-limited; show appropriate message | US5, BR7, BR12 |
| EC7 | Note rejected then re-uploaded | New upload treated as separate pending item with its own status | US2, BR3, BR4 |
| EC8 | View count inflation | Deduplicated by user/session; count only on valid view events | US3, BR8 |
| EC9 | Offline with stale cache | Show cached approved notes with an offline banner; hide write actions and show status as potentially outdated | US8, F14 |
| EC10 | Missing translation key | Render English fallback; log the missing key; never show a raw key to the user | US9, F15 |
| EC11 | Client sends server-controlled fields | Reject the request; do not change status/rating/count fields | US6, BR14 |
| EC12 | Pending/rejected thumbnail URL guessed | Private bucket and parent-note check deny access; no public thumbnail is served | US6, BR18 |

## 7. User flows and navigation map (Required)

### 7.1 Flows (at least one per Must feature)

| Flow ID | Name | Goal | Steps (numbered) | Screens/modals (S#/M#) | Feature (F#) |
|---|---|---|---|---|---|
| FL1 | Discover notes | Find relevant notes | 1) Go to Home/Browse 2) Apply filters/search 3) View results 4) Open note detail | S4, S5, S6 | F4, F9, F12 |
| FL2 | Upload and moderate | Share a note | 1) Login 2) Go to Upload 3) Fill metadata + select file (PDF/DOCX,<=100MB) 4) Submit (pending) 5) Moderator reviews in queue 6) Approve/reject with reason 7) Uploader sees status/notification | S1, S3, S9, S10 | F1, F2, F3 |
| FL3 | Engage with note | Rate, review, favorite, report | 1) Open note detail 2) Rate/review (if logged in) 3) Favorite (if logged in) 4) Report if needed (modal) | S6, M1, M2 | F5, F6, F7, F8, F10 |
| FL4 | Manage favorites/profile | Save and track notes | 1) Login 2) Favorite from detail/card 3) View Favorites/Profile/My uploads | S1, S6, S7, S8, S9 | F1, F10, F11, F13 |
| FL5 | Offline/low-data discovery | Keep studying without extra data | 1) Load Browse online once 2) Go offline 3) Open cached Browse/detail 4) Read cached note 5) Reconnect and refresh | S4, S5, S6, S7, S9 | F14 |
| FL6 | Language switch | Use a reviewed local-language UI | 1) Open language switcher (C12) 2) Select isiZulu/isiXhosa/Afrikaans/English 3) Confirm 4) Navigate; choice persists | S4, S5, S6, S7, S8, S9, S10 | F15 |

### 7.2 Navigation map (Mermaid)

```mermaid
flowchart TD
  Home[S4 Home/Browse] --> Results[S5 Search results]
  Home --> Detail[S6 Note detail]
  Results --> Detail
  Detail --> Report[M1 Report modal]
  Detail --> RateReview[M2 Rating/review modal]
  Detail --> Favorites[S7 Favorites]
  NavUpload[/Upload/] --> Upload[S3 Upload]
  Upload --> MyUploads[S9 My uploads]
  NavFav[/Favorites/] --> Favorites
  NavProfile[/Profile/] --> Profile[S8 Profile]
  NavAuth[/Login/Register/] --> Login[S1] --> Register[S2]
  NavMod[/Moderation/] --> ModQueue[S10 Moderation queue]
  LangSwitch[C12 LanguageSwitcher] --> S4
  LangSwitch --> S6
  LangSwitch --> S10
  OfflineCache[(Offline cache)] --> S4
  OfflineCache --> S5
  OfflineCache --> S6
```

### 7.3 Access rules for navigation
| Route/area | Who can access | Behaviour if not allowed |
|---|---|---|
| S1,S2 (Auth) | Guest/User/Mod/Admin | Show forms; redirect after login |
| S3 (Upload) | User/Mod/Admin | If guest -> redirect to S1 |
| S4,S5,S6 (Browse/detail) | Guest/User/Mod/Admin | Public for approved notes |
| S7 (Favorites) | User/Mod/Admin | If guest -> redirect to S1 |
| S8 (Profile) | User/Mod/Admin | If guest -> redirect to S1 |
| S9 (My uploads) | User/Mod/Admin | If guest -> redirect to S1 |
| S10 (Moderation queue) | Moderator/Admin only | If not mod/admin -> 403/redirect with message |
| C12 (Language switcher) | Guest/User/Mod/Admin | Always available; selection is local and persists across sessions |

## 8. Screens (Required)

### 8.1 Screen list (6 to 12 full screens; modals don't count)

| ID | Screen name (exact, use everywhere) | Purpose (1 sentence) | Primary user(s) | Key actions | Features (F#) | Linked stories (US#) |
|---|---|---|---|---|---|---|
| S1 | Login | Authenticate existing users with email+password. | Guest/User | Enter email/password, login, go to Register | F1 | US1 |
| S2 | Register | Create new account with email+password and display name. | Guest | Enter details, register, go to Login; show .ac.za hint | F1 | US1 |
| S3 | Upload | Upload PDF/DOCX note with metadata to moderation queue. | User/Mod/Admin | Select file, fill metadata, validate (type/size), submit | F2 | US2 |
| S4 | Home/Browse | Discover notes with filters, offline cache and navigation. | Guest/User/Mod/Admin | Browse, filter by institution/course/module/year/tags, search, open note, switch language | F4, F9, F12, F14, F15 | US3, US8, US9 |
| S5 | Search results | Show filtered/search results with active filters and offline cache. | Guest/User/Mod/Admin | Refine filters, clear filters, open note, switch language | F4, F9, F14, F15 | US3, US8, US9 |
| S6 | Note detail | View approved note details, ratings/reviews and actions (rate/review/favorite/report/download). | Guest/User/Mod/Admin | Rate/review (auth, not uploader), favorite (auth), report (auth), signed download (approved notes only), offline read | F5, F6, F7, F8, F9, F10, F14, F15 | US3,US4,US5,US8,US9 |
| S7 | Favorites | Show saved favorite notes with offline availability. | User/Mod/Admin | Remove favorite, open note, switch language | F10, F14, F15 | US7, US8, US9 |
| S8 | Profile | Show public-safe profile fields and tabs for uploads/favorites. | User/Mod/Admin | View info, switch tabs, navigate, switch language | F1, F11, F15 | US1, US7, US9 |
| S9 | My uploads | Track user's uploads with status and rejection reason. | User/Mod/Admin | View status (may be stale offline), see reason if rejected, open related note if approved, switch language | F2, F13, F14, F15 | US2, US8, US9 |
| S10 | Moderation queue | Review pending uploads and reports, with separate Pending uploads and Reports tabs. | Moderator/Admin | Preview/download, approve, reject with reason, open/resolve/dismiss reports, view audit info | F3, F8, F15 | US6, US9 |

### 8.2 Screen states (every screen)

| Screen (S#) | Normal state | Empty state | Loading state | Error state | Offline state | Success state | Notes / exact messages |
|---|---|---|---|---|---|---|---|
| S1 Login | Login form with email/password, Login button, link to Register | Not needed because form is present | "Signing in..." button disabled, spinner | "Invalid email or password." / field errors | "You're offline. Check your connection." | Redirect to previous page or Home on success | Enforce BR10,BR11 |
| S2 Register | Registration form with email/password/display name, Register button | Not needed | "Creating account..." disabled | Show field errors; "Email already in use." if duplicate | "You're offline. Check your connection." | "Account created. Please log in." or auto-login; redirect | Show .ac.za hint; BR10 |
| S3 Upload | Upload form with file picker, metadata fields, Submit button | Not needed | "Uploading..." with progress | "File must be PDF or DOCX." / "File too large (max 100MB)." / "Please fill all required fields." | "You're offline. Cannot upload." | "Upload submitted. Pending moderation." then redirect to S9 | Enforce BR1,BR2,BR3 |
| S4 Home/Browse | Filter panel + note cards grid | "No notes yet. Be the first to upload." | Skeleton cards/loading filters | "Couldn't load notes. Try again." with retry | "Offline — showing cached notes."; if no cache, "You're offline. Reconnect to browse." | "Filters applied." | Use C1,C2,C12; BR8,BR9,BR16,BR18,F14 |
| S5 Search results | Active filters + results grid | "No notes match your filters." with Clear filters | Loading results | "Couldn't load results. Try again." | "Offline — showing cached results."; write actions hidden | "Filters applied." | Combine filters (AND); C12 available; F14 |
| S6 Note detail | Metadata, ratings summary, reviews, actions bar | Note not found -> "Note unavailable." | Loading detail | "Couldn't load note. Try again." | "Offline — showing cached note. Actions unavailable." | Toasts for rate/fav/report | Public for approved notes only; respect BR4–BR9,BR13–BR18,F14 |
| S7 Favorites | Favorites grid/list | "You have no favorites yet." with Browse link | Loading favorites | "Couldn't load favorites. Try again." | "Offline — showing cached favorites. Changes will sync when online." | "Removed from favorites." toast | Auth required BR9; C12 available; F14 |
| S8 Profile | Profile info + tabs (Uploads/Favorites) | "No uploads yet." / "No favorites yet." per tab | Loading profile/data | "Couldn't load profile. Try again." | "Limited profile data offline." | N/A | BR1,F11 |
| S9 My uploads | List with StatusBadge and details | "You haven't uploaded any notes yet." with Upload link | Loading uploads | "Couldn't load uploads. Try again." | "Offline — status may be outdated." | "Upload submitted. Pending moderation." toast | Show rejection_reason per BR4; C12 available; F14 |
| S10 Moderation queue | Pending uploads tab + Reports tab with preview/actions | "No pending items." / "No open reports." | Loading queue | "Couldn't load queue. Try again." | "Queue unavailable offline." | "Note approved." / "Note rejected." / "Report resolved." toasts | RBAC enforced BR11,BR14,BR18; C12 available |

### 8.3 Modals/pop-ups (M#) (if any)

| ID | Modal name | Trigger (which screen/action) | Purpose | Fields/actions | Validation/errors | Closes on |
|---|---|---|---|---|---|---|
| M1 | Report modal | S6 -> "Report" button (auth required) | Report abusive/incorrect note | Category dropdown (Abuse, Incorrect/Misleading, Copyright, Other), details textarea (optional), Submit/Cancel | Category required; if guest redirect to login | Submit success (toast) or Cancel |
| M2 | Rating/review modal | S6 -> "Rate/Review" button (auth required, not uploader) | Submit rating and/or short review | Stars 1-5 (required for rating), review textarea (max 500 chars), Submit/Cancel | Stars required to rate; review max 500; prevent self-rating (BR13) | Submit success or Cancel |

### 8.4 Shared components (reusable)

| Component ID | Name | Purpose | Variants/states | Used on (S#/M#) | Props/notes |
|---|---|---|---|---|---|
| C1 | NoteCard | Display note summary | default, compact | S4, S5, S7 | title, institution, course/module, year, rating, view_count, favorite state |
| C2 | FilterPanel | Filters for browse/search | desktop, mobile (collapsible) | S4, S5 | institution, course/module, year, tags; emits filter changes |
| C3 | FileUploader | File picker with validation | default, error | S3 | accept .pdf,.docx; max 100MB; shows type/size errors |
| C4 | RatingStars | Star rating display/input | display, input (1-5) | S6, M2 | readonly or interactive; supports half? no, integer 1-5 |
| C5 | ReviewList | List of short reviews | default, empty | S6 | shows author, content (<=500), date |
| C6 | ReportButton | Trigger report modal | default, disabled (guest) | S6 | shows login prompt if guest |
| C7 | FavoriteButton | Toggle favorite | default, active, disabled (guest) | S6, C1 | toggles favorite state |
| C8 | StatusBadge | Upload status indicator | pending/approved/rejected | S9, S10 | shows status and color per BR4 |
| C9 | AuthForm | Login/register form | login, register | S1, S2 | shared validation, .ac.za hint |
| C10 | EmptyState | Consistent empty messaging | default | S4,S5,S7,S9,S10 | message + optional CTA |
| C11 | Toast/Notification | Feedback messages | success,error,info | Global | auto-dismiss for success/info |
| C12 | LanguageSwitcher | Select and persist reviewed UI language | en, zu, xh, af | S4, S5, S6, S7, S8, S9, S10 | stores choice locally; English fallback per key; no machine translation |

## 9. Design direction (Required)

> Source of truth: `web/src/app/globals.css`. These values mirror the current implementation; future code changes must update this section in the same PR.

### 9.1 Look and brand
| Item | Your answer (exact) |
|---|---|
| Style words (2-3) | Clean, student-friendly, trustworthy |
| Primary colour (hex) | #2563EB (`--primary`) |
| Secondary colour (hex) | #F8FAFC (`--secondary` / `--muted`) |
| Accent/CTA colour (hex) | Accent #7C3AED (`--accent`); CTA uses Primary #2563EB |
| Background colour (hex) | #FFFFFF (`--background`) |
| Surface/card colour (hex) | #FFFFFF (`--card`); muted surface #F8FAFC |
| Text colour (hex) | #0F172A (`--foreground` / `--card-foreground`) |
| Subtext colour (hex) | #475569 (`--muted-foreground`) |
| Error/warning/success (hex) | Error #DC2626 (`--destructive`); warning/success not yet tokenised in code — Phase 3 adds them |
| Border colour (hex) | #E2E8F0 (`--border` / `--input`) |
| Logo idea (description) | "EduLink" wordmark; simple, readable, academic feel |

### 9.2 Typography and spacing
| Item | Your answer (exact) |
|---|---|
| Font(s) for headings | Inter (via `next/font/google`), system-ui, -apple-system, sans-serif |
| Font(s) for body | Inter (via `next/font/google`), system-ui, -apple-system, sans-serif |
| Base font size (px/rem) | 16px (1rem) |
| Scale (e.g. 12/14/16/20/24/32) | Tailwind 4 default scale; intended subset: 12, 14, 16, 20, 24, 32px |
| Spacing scale (use 4pt) | 4, 8, 12, 16, 24, 32, 48 px |
| Border radius (px) | 8px (`--radius: 0.5rem`) for cards/inputs; 4px for badges |
| Shadows/elevation | Subtle shadow: 0 1px 3px rgba(0,0,0,0.1) for cards |

> Code note: `--font-geist-sans` / `--font-geist-mono` in `@theme inline` are stale and unused; Phase 0 removes them.

### 9.3 Platform rules
| Item | Your answer |
|---|---|
| Mobile first? | Yes - design mobile first, responsive to desktop |
| Touch targets (min px) | >= 44x44 px for tappable elements |
| Safe areas/notches? | Respect safe areas on iOS/Android using `env(safe-area-inset-*)` |
| Dark mode? | No in v1 (light mode only) |
| Accessibility basics | Contrast >= 4.5:1, alt text where relevant, keyboard navigable forms, labelled inputs/buttons, dialog role/focus trap/Escape |

**Design tokens summary (use these everywhere):** Primary #2563EB, Primary foreground #FFFFFF, Accent #7C3AED, Secondary/Muted #F8FAFC, Background/Card #FFFFFF, Text #0F172A, Subtext #475569, Border/Input #E2E8F0, Ring #2563EB, Error #DC2626, Font Inter/system, Radius 8px, 4pt spacing scale.

## 10. Data model (Required)

### 10.1 Entities and fields

| Entity | Purpose | Fields (name, type, required?, notes/constraints) | Relations |
|---|---|---|---|
| User (profile) | Registered user account | id (UUID, PK, req, references auth.users), email (string, unique, req, **private**), password_hash (handled by Supabase Auth, never exposed), display_name (string, req, min 2, public), avatar_url (string, opt, public), role (enum: user/moderator/admin, req, server-managed; Guest is unauthenticated and not stored), institution_affiliation (string, opt, public), email_flag_acza (bool, default false, **private**), created_at (timestamp, req), updated_at (timestamp, req) | has many Note, Rating, Review, Favorite, Report, AuditLog |
| Note | Uploaded study document | id (UUID, PK, req), uploader_id (UUID, FK->User, req), title (string, req), institution (string, req), course_code (string, req), course_name (string, req), course_id (UUID, FK->Course, opt), year_level (text, req), document_type (enum: Lecture Notes/Past Paper/Assignment/Tutorial/Lab Report/Other, req), tags (jsonb array, req, max 5 lowercase tags of <=30 chars), file_type (enum: pdf/docx, req), file_url/storage_key (string, req), file_size (int bytes, req, <=100MB), file_hash (text, req, SHA-256 for duplicate flagging), thumbnail_path (string, opt, public only when approved), status (enum: pending/approved/rejected, req), rejection_reason (text, opt), view_count (int, default 0, server only), download_count (int, default 0, server only), avg_rating (decimal, default 0, server only), rating_count (int, default 0, server only), created_at, updated_at, approved_at, approved_by | belongs to User/Course; has many Rating, Review, Favorite, Report, ViewEvent, AuditLog |
| Rating | User rating of note | id (UUID, PK, req), note_id (UUID, FK->Note, req), user_id (UUID, FK->User, req), stars (int, req, 1-5), created_at, updated_at | belongs to Note/User. Unique (note_id,user_id). BR5,BR13,BR15 |
| Review | Short review/comment | id (UUID, PK, req), note_id (UUID, FK->Note, req), user_id (UUID, FK->User, req), content (varchar(500), req), created_at, updated_at | belongs to Note/User. BR6 |
| Favorite | User saved note | id (UUID, PK, req), user_id (UUID, FK->User, req), note_id (UUID, FK->Note, req), created_at | belongs to User/Note. Unique (user_id,note_id). BR9 |
| Report | User report of note | id (UUID, PK, req), note_id (UUID, FK->Note, req), reporter_id (UUID, FK->User, req), category (enum: Abuse/Incorrect-Misleading/Copyright/Other, req), details (text, opt), status (enum: open/resolved/dismissed, req, default open), resolved_by (UUID, FK->User, opt), resolved_at (timestamp, opt), created_at | belongs to Note/User. BR7 |
| ViewEvent | View tracking for deduplication | id (UUID, PK, req), note_id (UUID, FK->Note, req), user_id (UUID, FK->User, opt), ip_hash (string, opt), viewed_at (timestamp, req) | belongs to Note. BR8. There is **no** `views` or `downloads` table. |
| Course | Institution/course catalogue | id (UUID, PK, req), institution (string, req), faculty (string, opt), course_code (string, req), course_name (string, req), created_at, updated_at | has many Note. Unique (institution,course_code). Read-only to clients in v1. |
| AuditLog | Moderation and privileged-action trail | id (UUID, PK, req), actor_id (UUID, FK->User, req), action (text, req: approve/reject/resolve/dismiss/download/role_change/password_reset), entity_type (text, req), entity_id (UUID, req), metadata (jsonb, opt), created_at (timestamp, req) | belongs to User. BR3,BR14,BR18. Immutable to clients. |
| Notification | In-app message for upload/report events | id (UUID, PK, req), user_id (UUID, FK->User, req), type (enum: upload_approved/upload_rejected/report_submitted, req), note_id (UUID, FK->Note, opt), message (text, req), read_at (timestamp, opt), created_at (timestamp, req) | belongs to User/Note. §4.5 exact text; owner-only read/update. |

### 10.2 Status values
| Entity | Status field | Values | Rules |
|---|---|---|---|
| Note | status | pending, approved, rejected | pending->approved or pending->rejected by moderator RPC only; only approved public. BR3,BR4,BR14 |
| Report | status | open, resolved, dismissed | open by default; updated by moderator/admin via RPC and audit logged. BR7,BR14 |

### 10.3 Choices for dropdowns/radios
| Field | Choices (exact) | Notes |
|---|---|---|
| User.role | user, moderator, admin | Guest is unauthenticated, not a stored role. BR11, BR16 |
| Note.file_type | pdf, docx | BR1 |
| Note.status | pending, approved, rejected | BR3,BR4,BR14 |
| Note.document_type | Lecture Notes, Past Paper, Assignment, Tutorial, Lab Report, Other | Must match the `document_type` enum exactly |
| Note.year_level | 1st Year, 2nd Year, 3rd Year, 4th Year, Postgrad, Other | Stored in `year_level`; reused in filters |
| Report.category | Abuse, Incorrect/Misleading, Copyright, Other | BR7; stored as `category`, never `reason` |
| Report.status | open, resolved, dismissed | BR7 |
| UI locale | en, zu, xh, af | Reviewed catalogues only; no machine translation in v1 |

### 10.4 Reference and seed data
| What | Details |
|---|---|
| Reference data | SA universities list, common course codes, year-level options, document-type options, 4 reviewed UI catalogues (en/zu/xh/af) |
| Seed data | 2–3 approved notes across different institutions/courses, 1 pending note, 1 report, 1 seeded moderator and 1 seeded admin, sample course rows |

## 11. Tech stack and architecture (Required)

### 11.1 Stack (with versions if known)
| Layer | Choice | Version (if known) | Reason |
|---|---|---|---|
| Frontend (Web) | Next.js App Router + React + TypeScript | Next 16.4.6, React 19.3, TS 5 | Existing codebase; responsive web-first v1 |
| Styling | Tailwind CSS + CSS variables | Tailwind 4 | Existing token system in `web/src/app/globals.css` |
| Backend/API | Next.js Server Components, Server Actions and Route Handlers | Next 16.4.6 | Same repo; server-side enforcement of BR14–BR19 |
| Database | Supabase Postgres | 15+ | Relational model, RLS, RPCs, migrations |
| Auth | Supabase Auth (email + password) | `@supabase/ssr` 0.12 | No custom auth; SSR cookie sessions |
| File storage | Supabase Storage (`notes` private, `note-thumbnails` public only for approved) | Supabase | Signed URLs, bucket policies, 100MB support |
| Client | `@supabase/supabase-js` | 2.118 | Browser/server clients |
| Testing | Vitest + Playwright + supabase-test helpers | Playwright 1.64 | Unit, RLS/integration, E2E |
| Hosting | Vercel (recommended) + Supabase project | Phase 5 config | Deploy web and manage migrations |
| Mobile | Expo / React Native | Deferred Phase 4 | Native QVAC path |
| On-device AI | `@qvac/sdk` + TranslatePsy | Deferred Phase 4 | Offline translation/OCR/tutor; never in v1 |

### 11.2 Architecture notes
- Browser calls Next.js server code; server/Postgres enforce auth, RBAC, validation, moderation and BR14–BR19.
- Files live in Supabase Storage; DB stores metadata, status and server-controlled counters.
- Public listing/detail queries only return `status = 'approved'` notes.
- Self-rating, one-rating-per-user, moderation transitions and rate limits are enforced by constraints/policies/RPCs, not UI-only checks.
- Offline cache stores only approved, non-sensitive browse/detail data; write actions always require network.
- QVAC, OCR, RAG and native builds are gated behind Phase 4.

### 11.3 Environment variables (list all)
| Name | Purpose | Example | Required? |
|---|---|---|---|
| NEXT_PUBLIC_SUPABASE_URL | Supabase project URL | https://xxx.supabase.co | Yes |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | Public anon key (browser) | eyJ... | Yes |
| SUPABASE_SERVICE_ROLE_KEY | Server-only admin key for RPCs/migrations | eyJ... | Yes (server only) |
| SUPABASE_DB_URL | Direct Postgres URL for migration tests | postgresql://... | CI only |
| NEXT_PUBLIC_APP_URL | Canonical app URL for redirects | http://localhost:3000 | Yes |

### 11.4 Folder structure (actual)
```
docs/
  App Concept Docs/EduLink - PRD.md   (this document, v1.1)
  App Concept Docs/EduLink - App Concept Document.md
  IMPLEMENTATION_PLAN.md
  stitch-prompts.md
supabase/
  migrations/                          (15 existing + new contract/security migrations)
  seed.sql
web/
  .env.example
  playwright.config.ts                 (unignored in Phase 0)
  src/app/                             (routes, layouts, route handlers)
  src/app/(app)/                       (browse, favourites, uploads, profile, notes)
  src/components/                      (C1–C12 components)
  src/lib/supabase/                    (client/server/middleware helpers)
  public/                              (manifest, icons, offline shell in Phase 3)
```

## 12. Testing plan (Required)

### 12.1 Test types
| Type | What to test | Tool |
|---|---|---|
| Unit | File type/size validation, hash generation, i18n fallback, RBAC helpers | Vitest |
| Integration | Upload, moderation, ratings, reviews, reports, favorites, RPCs | Vitest + local Supabase/test DB |
| RLS/Policy | Anonymous/User/Moderator/Admin access to profiles, notes, storage, audit log | SQL policy tests via Supabase client roles |
| Migration | Every migration applies cleanly in order; new contract columns exist | Supabase CLI / test DB |
| E2E | Critical flows FL1–FL6, `?next`, offline banner, language switch | Playwright (config unignored in Phase 0) |
| Accessibility | Dialog roles/focus trap, labelled inputs, touch targets, contrast | Playwright + axe |
| Manual | Screen states S1–S10 on phone/tablet/desktop | Browser/device testing |

### 12.2 Key tests (link to T#)
| Test ID | Scenario | Expected | Type |
|---|---|---|---|
| T1 | Register new user | Account created, logged in | Integration |
| T2 | Guest attempts upload | Redirect to login with `?next` | E2E |
| T3 | Register with .ac.za email | Private flag set, not publicly readable | Integration |
| T4 | Upload valid PDF under 100MB | Pending in My uploads | Integration |
| T5 | Upload wrong type/oversize | Validation error, no upload | Integration |
| T6 | Rejected upload viewed | Status rejected with reason | E2E |
| T7 | Combine institution/course/year/tags filters | Results match all filters | E2E |
| T8 | Filters with no results | "No notes match your filters." | E2E |
| T9 | Note detail viewed twice | View count increments once (dedup) | Integration |
| T10 | Rate note (not own) | Rating saved | Integration |
| T11 | Self-rating attempt (UI) | Blocked with message | E2E |
| T12 | Review over 500 chars | Validation error | Unit/E2E |
| T13 | Submit report | Report created, toast shown | Integration |
| T14 | Guest attempts report | Redirect to login | E2E |
| T15 | Moderator approves pending | Becomes approved/public | Integration |
| T16 | Moderator rejects without reason | Cannot reject | Integration |
| T17 | Non-moderator opens S10 | Access denied | E2E |
| T18 | Toggle favorite | Added/removed from favorites | Integration |
| T19 | Guest attempts favorite | Redirect to login | E2E |
| T20 | Offline Browse after prior load | Cached approved notes + offline banner | E2E |
| T21 | Offline write attempt | Blocked, no partial write | E2E |
| T22 | Low-data mode enabled | Thumbnails deferred, text cards first | E2E |
| T23 | Switch to isiZulu | Reviewed catalogue strings shown | E2E |
| T24 | Reload after language change | Choice persists | E2E |
| T25 | Missing catalogue key | English fallback + logged key | Unit |
| T26 | Client sends `status: approved` | Rejected; note stays pending | RLS/Integration |
| T27 | Uploader calls rating RPC directly | Rejected self-rating | RLS/Integration |
| T28 | Anonymous profile query | No email/role/acza flag returned | RLS |
| T29 | 31st report in one hour | Rate-limit error | Integration |
| T30 | Anonymous signed URL/thumbnail for pending note | Denied | RLS/Integration |
| T31 | Phase 4 translated note displayed | "Machine-translated" label + original | E2E (Phase 4) |

Every PR must pass T1–T30; T31 is gated to Phase 4.

## 13. Implementation checklist and open questions (Required)

### 13.1 Pre-build checklist
- [x] All sections completed per template
- [x] IDs unique (F1–F15, BR1–BR19, US1–US9, S1–S10, M1–M2, G1–G6, T1–T31, AC1.1–AC9.4, EC1–EC12, FL1–FL6)
- [x] Every Must feature has stories and screens
- [x] All screens have normal/empty/loading/error/offline/success states
- [x] All modals defined
- [x] Shared components listed (C1–C12)
- [x] Design tokens mirror `web/src/app/globals.css`
- [x] Data model includes all runtime fields and no phantom tables
- [x] Business rules BR14–BR19 enforce server-side trust boundaries
- [x] Flows and navigation map include offline and language switch
- [x] RBAC and permissions defined with seeded roles
- [x] File validation rules (PDF/DOCX, 100MB) enforced client and server
- [x] Moderation required before visibility
- [x] Ratings/reviews/reports/favorites/view/download counts specified
- [x] QVAC/native explicitly deferred to Phase 4

### 13.2 Definition of Done (DoD)
A feature is done when: implemented per spec, validation passes, all states handled, connected to correct screens/flows, tested against its acceptance criteria and T#, RLS/server-side rules verified, no test or assertion weakened, and design tokens/RBAC honoured.

### 13.3 Previously open questions — resolved in v1.1
| Question | Decision (v1.1) |
|---|---|
| Duplicate file detection | Compute SHA-256 `file_hash`; flag exact duplicates to moderators; still accept as a new pending upload. No auto-block. |
| Download vs inline view | v1 uses a signed **download** URL only. Preview thumbnails are for cards; moderators may preview pending files in S10. No inline PDF/DOCX renderer. |
| Self-rating | Blocked in UI **and** enforced by DB/RPC (`user_id <> uploader_id`, unique pair). |
| Tags taxonomy | Free-text tags, max 5 per note, <=30 chars, stored lowercase. No controlled vocabulary in v1. |
| Moderator capacity | Seed 2 moderators + 1 admin; reports actioned within 48h; admin adds moderators manually when queue exceeds ~50 items. |
| Language scope | Phase 3: en, zu, xh, af with reviewed catalogues. Later: Sesotho/Setswana after reviewers; remaining SA languages deferred. |
| QVAC phase | Phase 4 only, after the human says "Start Phase 4". QVAC is content intelligence, not the UI i18n engine. |

## 14. Milestones (Recommended)
| Milestone | Phase gate | Tasks | Done when |
|---|---|---|---|
| M0 Stabilise | Start Phase 0 | Schema/client contract fixes, `file_hash`, `avg_rating`↔`rating_avg`, `stars`, `view_events`, `category`, enums/year, env example, seed, CI skeleton | T1–T19 pass against a fresh local DB; no phantom fields |
| M1 Trust/safety | Start Phase 1 | RLS rewrites, server-only moderation/rating, profile privacy, storage access, rate limits, audit log | T26–T30 pass; no client can self-approve |
| M2 Core completion | Start Phase 2 | Reviews UI, reports tab, notifications/toasts, guest detail, `?next`, dedup, preview/download | F1–F13 verified end to end |
| M3 Offline/i18n | Start Phase 3 | PWA/offline cache, low-data mode, bottom nav, safe areas, a11y, en/zu/xh/af catalogues, C12 | T20–T25 pass; mobile states verified |
| M4 Expo/QVAC | Human says "Start Phase 4" | Expo app, TranslatePsy/AfriSLM/AfriNano feasibility, OCR, RAG/tutor, T31 | Offline translation usable on entry-level Android; originals labelled |
| M5 Beta/deploy | Start Phase 5 | CI green, deploy config, analytics/error tracking, SA institution pilot | Stable pilot with feedback collected |

## 15. Handover notes for AI coding assistant (Recommended)
- Follow this PRD and `docs/IMPLEMENTATION_PLAN.md` exactly. Do not add features beyond v1.1 without updating both first.
- No QVAC, no Expo/native, no AI tutor/RAG/OCR before Phase 4 and an explicit "Start Phase 4".
- Enforce BR1–BR19 server-side, especially BR14–BR19; never trust client-supplied status, rating or counter fields.
- Use exact IDs everywhere (F, BR, US, S, M, G, T, AC, EC, FL, C).
- Implement all states for S1–S10, including offline and language states.
- Design tokens in `web/src/app/globals.css` are source of truth; keep Section 9 in sync if tokens change.
- Approved notes only are public; pending/rejected restricted; downloads are signed and server-authorized.
- One rating per (user,note); self-rating blocked in UI and DB.
- Keep tests, Playwright config and assertions in version control; never weaken a check to get green.
- Read `docs/IMPLEMENTATION_PLAN.md` Section 18 before starting any phase; stop on an Open/Blocking clarification.

## 16. Glossary
| Term | Plain-English meaning |
|---|---|
| Acceptance criteria | Exact checks that prove a feature works, written as Given/When/Then. |
| API | Way programs communicate to request data/actions. |
| Business rule | Rule/limit/calculation the app follows (e.g., max 100MB, moderation required). |
| Edge case | Unusual situation the app must handle. |
| Entity | Thing the app stores (e.g., User, Note). |
| Modal | Pop-up on top of screen (e.g., Report, Rating/review). |
| MVP | Minimum Viable Product solving the core problem. |
| Persona | Realistic imaginary user representing a type. |
| RBAC | Role-Based Access Control limiting actions by role. |
| State (screen) | How screen looks in situation (normal/empty/loading/error/offline/success). |
| Toast | Short message that appears briefly. |
| User story | Feature from user's view: As a... I want... so that.... |
