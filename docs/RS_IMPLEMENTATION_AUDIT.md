# RS Implementation Audit — Sprint 1

Audit date: 2026-12-01
Scope: repository source inspection only. This is not a device, penetration, delivery or production-readiness test.

## Evidence inspected
- `README.md`
- `package.json`
- `app.json`
- `index.tsx`
- `components/AccountSettings.tsx`
- `components/MediaVideo.tsx`
- `components/EmergencyCenter.tsx`

## Confirmed from source (not independently device-tested)

### Authentication and core social
- The app uses Supabase email OTP authentication.
- The home screen loads profile and feed after session is present.
- Existing UI includes posts, comments, likes, stories, people search, direct messages, notifications, account settings, moderation, creator earnings and Prime plan components.
- README explicitly says push delivery on a physical device, production performance, end-to-end device behavior and store submission are not yet verified.

### Data saver — partial
- A `data_saver_enabled` profile preference exists and is exposed in Account Settings.
- In the inspected home-screen code, the preference is passed to image-picker quality settings for profile-avatar selection (0.5 vs 0.82).
- The feed loads 12 posts per page instead of 40 while Data Saver is enabled.
- Story uploads now use the lower image-picker quality setting (0.5 vs 0.82), and story videos do not autoplay while Data Saver is enabled.
- Remaining: verify media compression on real devices; feed/story image delivery still needs server-generated thumbnails or transformed image URLs, and video bitrate selection is not implemented.
- This alone does not prove lower feed image/video downloads, smaller network payloads, background-data restrictions or measured data savings.
- `MediaVideo` does not autoplay by default unless its caller explicitly sets `autoPlay`; feed video quality/bitrate selection and no-preload behavior are not implemented in this component.
- Next: audit feed media rendering, signed/public media URLs, upload compression, pagination, refresh/polling and background requests; then add instrumentation and real-device MB measurements.

### Emergency Center — partial and important limitations
- Emergency contacts and last location are stored locally with AsyncStorage.
- The SOS flow requests foreground location, then opens the device SMS composer with a prepared message. The user must manually press Send.
- SMS requires supported cellular service; mobile data is not required for ordinary SMS, but a usable cellular connection is.
- GPS location may be obtained without mobile data on supported devices, but GPS does not transmit it.
- Current implementation is not live tracking, does not automatically send SMS, and cannot transmit with no communication path.
- Next: keep current limitations visible; design multi-transport SOS only around actual supported transports and test each device/carrier/region. Never show a queued alert as sent.

### Privacy and security
- Account Settings exposes profile privacy, activity status, comments, tags, message permissions, read receipts and data-saver preference.
- The UI component alone does not prove every corresponding database read/write path is correctly enforced by RLS. Server-side policy audit is required.
- Hard Privacy mode, live-location sessions, owner-support chat, owner bug-ticket dashboard, guardian controls and RS Emergency Anywhere are roadmap items, not verified implemented features.

## Sprint 1 findings and priority order
1. **P0 — Security and age-safety audit:** inspect Supabase tables, RLS policies, storage policies, trusted roles, age/guardian enforcement and sensitive-data exposure before adding new privileged flows.
2. **P1 — Data usage baseline:** measure defined user journeys on Android (first feed load, scroll, open post, story, chat idle, upload) and record MB by request/media type.
3. **P1 — Feed efficiency:** add bounded pagination, avoid duplicate fetches, avoid video preloading on mobile data, and choose image variants by rendered size.
4. **P1 — Emergency reliability:** distinguish queued, attempted, sent and confirmed; test SMS, location permissions and offline recovery on physical devices.
5. **P2 — Support tickets and owner inbox:** implement authenticated user ticket creation, user-visible ticket status, and role-restricted support replies only after role/RLS review.
6. **P2 — Hard Privacy and live location:** design schema and policies first; implement only after cross-account access tests are defined.

## Definition of completion
No item is marked complete merely because it appears in a roadmap, screen or database table. Completion requires code review, server authorization/RLS tests, automated tests, failure-state handling and real-device verification. Report measured results and limitations honestly.

## Sprint 1 — live Supabase checks and first Data Saver change (2026-12-01)

### Live project checks
- All 29 inspected public tables have RLS enabled.
- Security advisor currently reports one warning: leaked-password protection is disabled in Supabase Auth. This is a dashboard setting; it was not changed from this code workflow.
- Performance advisor reports two unindexed foreign keys on `public.post_tags`: `tagged_by` and `tagged_user_id`.
- Performance advisor reports 13 RLS policies with per-row auth function evaluation, plus multiple permissive-policy and duplicate-index warnings. These require policy-by-policy review; no blanket policy rewrite or index deletion was performed.
- Some social-table policies are declared for the `public` role but use `auth.uid()` ownership predicates. They do not by themselves establish anonymous access, but should be normalized to the least-privilege role after regression tests.
- No live schema or RLS changes were made during this audit.

### First code change
- Commit: `72ade9e92c71c1eeffe34235756a7c21d4be1b4f`
- When Data Saver is enabled, the initial feed query now loads 12 posts instead of 40.
- The feed UI displays a small “Data Saver on” indicator.
- The existing balanced/default mode remains at 40 posts.
- The change was fetched back from GitHub and verified in source.
- GitHub combined status returned no status entries at check time; this is **not** evidence of a passing build or tests.
- This reduces initial feed request volume, but it is not yet a measured MB saving and does not yet implement image resizing, video bitrate selection, no-preload enforcement across all screens, or background-request budgeting.

### Next safe actions
1. Enable leaked-password protection in the Supabase Auth dashboard.
2. Add the two missing `post_tags` foreign-key indexes through a reviewed migration and verify with advisors.
3. Review and optimize the 13 RLS policies without weakening authorization.
4. Add feed pagination and inspect media delivery sizes; then measure actual mobile-data use on Android.

## Product requirement clarification — user choice and post volume (2026-12-01)

- There must be no product-imposed lifetime post-count cap (for example, 250,000 or 20 million posts).
- The Data Saver batch size (12 posts) is only the number fetched in one feed page, not a limit on how many posts an account can publish or how many older posts exist.
- Feed pagination was added so users can request subsequent batches; Data Saver fetches 12 at a time, normal mode fetches 40 at a time.
- User choice remains central: Data Saver is an opt-in account preference. A separate explicit upload-quality selector is still a planned improvement; current picker quality is only a basic toggle-based choice.
- Current app code enforces a 100 MB per-media upload check. This is a per-file technical guard, not a post-count cap. Actual service/storage quotas, network availability, moderation rules, and future plan limits must be disclosed honestly; the app cannot promise physically infinite storage or unlimited bandwidth.
- Current inspected `posts` table constraints include media-type and visibility checks, primary key, and user foreign key; no per-account post-count constraint was found in those constraints.
- Pagination implementation commit: `c3668ad22aade79b2b252cc96bb579934e1147de`.
- Source was committed and fetched through GitHub. Combined commit status returned no status entries at check time; build/typecheck and Android testing are still pending.

## AI-first support assistant — added to roadmap (2026-12-01)

- Roadmap commit: `f19ec31b7559765c48444b888361c00f76cd9a95`.
- The planned first response is an openly labelled AI assistant that asks concise questions, offers verified troubleshooting guidance in the user's language, and can create/update a ticket only after server confirmation.
- Users must retain a human-support escalation path; the assistant must not trap users in automation or claim that it has fixed a production issue without verified evidence.
- It must not ask for passwords, OTPs, recovery codes, payment PINs or secret tokens; diagnostics and attachments require user review/consent.
- This is a roadmap/documentation addition only. No AI model, support-chat UI, ticket integration, knowledge base or backend workflow has been implemented or tested by this change.
- Implementation remains blocked on the support-ticket schema/RLS and trusted staff-role review. Test prompt injection, secret leakage, cross-user isolation, false fix claims, human handoff and real-device behavior before release.
