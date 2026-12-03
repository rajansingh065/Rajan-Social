# Rajan Social — Independent Backend Migration Plan

Status: planning and source audit started (2026-12-03)
Goal: Rajan Social must not depend on Instagram, Facebook, WhatsApp, another social network, or an external AI API for its core social features.

## Important truth about independence

An online multi-user social app still needs network infrastructure: an API server, database, media storage, domain/network access, backups and monitoring. "Independent" means Rajan Social owns its application code, API, data model, authorization rules and operational controls. It does not mean the internet or physical server infrastructure disappears. A hosting provider may still supply the machine/network unless the owner operates their own server.

Do not promise zero third-party infrastructure, zero cost, unlimited storage, or 24/7 availability until those are actually provisioned and tested. No paid service or billing should be introduced without explicit approval from the owner and their parent/guardian.

## Current source facts

- The mobile/web client is Expo + React Native.
- `supabase.ts` creates the Supabase client using a project URL and a publishable client key.
- Current social features use Supabase Auth, database queries, storage/realtime paths and an Edge Function.
- `push.ts` invokes the `send-social-push` Supabase Edge Function; the README says that function dispatches through Expo Push Service.
- Expo/EAS is also referenced for development and Android builds. This is a build/distribution dependency, not a social-network dependency.
- TypeScript check passed in the new workspace before its dev server ran out of memory. The preview failed with Node heap out-of-memory; the preview is not currently running.
- No database migration or removal of Supabase has been performed in this plan.

## Target architecture

1. **Rajan Social API** — a separately deployable server owned in this repository. It authenticates users, validates inputs, enforces authorization, rate limits requests and exposes versioned endpoints.
2. **Rajan Social database** — PostgreSQL schema and reviewed migrations owned in this repository. Every user-owned record has explicit access rules and automated cross-user isolation tests.
3. **Rajan Social media service** — upload authorization, file validation, image/video processing, private/public access rules, deletion and retention controls. Storage must be backed up and have documented quotas.
4. **Rajan Social realtime** — WebSocket or server-sent events owned by the API for chat and notifications, with polling fallback.
5. **Rajan Social notification dispatcher** — server-owned queue and adapters. Do not claim push is independent while delivery still uses Expo Push Service, FCM, APNs or another provider. Push delivery to phones may require platform push services; in-app notifications can remain fully within Rajan Social's API.
6. **Mobile/web clients** — call only the Rajan Social API for social data. Do not connect directly to a third-party social platform or expose database administrator credentials in the app.

## Safe migration order

- Phase 0: map every Supabase Auth, database, Storage, Realtime and Edge Function call; inventory tables, policies, triggers, buckets, secrets and existing user data.
- Phase 1: create API and PostgreSQL schema/migrations in this repository; add unit tests and authorization tests. Keep the current Supabase production path unchanged.
- Phase 2: build export/import tooling and verify row counts, media checksums, relationships and account mapping on a disposable test database. Never overwrite or delete the current production data during testing.
- Phase 3: implement passwordless/email verification and session handling in the new API. Do not copy passwords, OTPs or secret keys into source control or chat.
- Phase 4: migrate one feature at a time behind a feature flag: profiles, follows, posts/comments/likes, media, messages, notifications.
- Phase 5: run old and new systems in controlled read-only comparison; test authorization, privacy, deletion, backups, restore and failure behavior.
- Phase 6: only after owner approval and a verified rollback plan, schedule production cutover. Keep a rollback path until the new service is proven stable.

## Release gates

- No service-role, database admin or signing secret in the client bundle or Git.
- Automated tests prove one user cannot read or modify another user's private data.
- Migration report reconciles record counts and media checksums.
- Backup restore has been tested, not merely configured.
- Rate limits, abuse reporting, account deletion, data export and privacy controls are tested.
- Android physical-device smoke tests pass for sign-in, feed, post upload, follow, chat and account deletion.
- Preview/build failures are reported honestly; a TypeScript pass alone is not a production-readiness claim.

## Current next task

Inspect all Supabase call sites and current migrations, then design a backend schema that matches the live application. Do not remove `@supabase/supabase-js`, `supabase.ts`, `push.ts`, or the live Supabase project until replacement endpoints, migration tooling and regression tests exist.
