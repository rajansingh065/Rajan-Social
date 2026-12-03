# Live Backend Migration Map (Read-only inventory)

Snapshot date: 2026-12-03
Supabase project: `rajan social` (ref `shctljlyjkthyqqnvooa`)
Status: inventory only. No production schema, data, auth, storage, or function changes were made.

## Confirmed live inventory

- 56 public base tables (confirmed from both the live catalog and information_schema).\n- 338 columns and 128 foreign-key constraints in the verbose table inventory.\n- Row-level security is enabled on all 56 public base tables.
- 119 RLS policies across public tables.
- 8 Storage object policies.
- 4 private Storage buckets; all are non-public.
- 10 non-internal triggers in the public schema.
- 2 auth.users triggers that create a profile and grant Prime early access.
- 21 public SQL functions and 6 private SQL functions.
- 3 deployed Edge Functions: `send-social-push`, `jarvis-chat`, `study-tutor`.

This is a production system with substantially more behavior than the legacy starter `schema.sql`. The legacy file must not be used to recreate or overwrite the live database.

## Storage buckets

| Bucket | Public | Max file size | Allowed content |
|---|---:|---:|---|
| `post-media` | No | 100 MB | JPEG, PNG, WebP, MP4, QuickTime |
| `avatars` | No | 10 MB | JPEG, PNG, WebP |
| `stories` | No | 100 MB | JPEG, PNG, WebP, MP4, QuickTime, common audio formats |
| `chat-media` | No | 50 MB | PNG, WebP, JPEG, QuickTime, MP4, audio/mp4 |

Storage authorization is not just “logged-in users can read files.” Existing policies check ownership, conversation membership, post/story visibility, follow relationships, blocks, and profile privacy. The replacement media service must preserve those checks before any cutover.

## Trigger behavior that must be preserved

Public-table triggers currently:
- Create notifications after comments, follow requests, follows, messages, and post likes.
- Reject empty social text for comments and messages.
- Synchronize notification read state.
- Notify about new device logins and chat screenshot events.

Auth triggers currently:
- Create a profile after a new auth user is inserted.
- Grant Prime early-access eligibility on signup.

Do not migrate only the table definitions. Trigger behavior and the associated SQL functions are part of the product.

## SQL function surface

The live public/private SQL function inventory includes:
- Profile visibility and block checks.
- Conversation membership and message permission checks.
- Follow request creation and response.
- Social notification creation and device-login/chat notification behavior.
- Creator wallet summary, payout requests, and earning ledger operations.
- Platform owner/staff administration.
- Prime feature entitlement checks.
- Study Tutor daily quota consumption.

There are 21 public and 6 private functions in the live catalog snapshot. Their full definitions and grants still need to be exported and reviewed before implementation; function names and signatures alone are not enough to safely reproduce authorization behavior.

## RLS and security requirements

There are 119 public RLS policies and 8 Storage policies. They cover profiles, posts, follows, blocks, comments, stories, messaging, notifications, business/product records, moderation, creator earnings, subscriptions/Prime, support, student data, and storage objects.

The replacement API must implement authorization server-side and have tests for:
1. Users can access or mutate only their own private account data.
2. Profile/post/story visibility follows privacy, follow, and block rules.
3. Only conversation members can read/send messages and access attachments.
4. Admin/owner actions require server-verified privileged roles, never client-supplied role fields.
5. Creator earnings and payout ledger operations are atomic and auditable.
6. Media upload/download/delete preserves the current object-level policy behavior.
7. Account deletion, data export, reporting, blocking, and moderation remain supported.

## Shared project constraint

The same Supabase project also hosts JARVIS and Study Tutor functions. Do not pause, delete, reset, or replace the entire project during Rajan Social migration. Migrate only Rajan Social-owned features after each replacement is deployed and verified.

The `send-social-push` Edge Function currently calls Expo Push Service. In-app notification records can move to a Rajan Social-owned API, but true background push delivery still relies on Android/iOS push infrastructure. Do not claim zero external infrastructure.

## Remaining discovery before backend implementation

- Export full definitions, execute grants, and dependencies for every public/private SQL function.
- Inventory all schema/table grants, RLS enabled/forced state, and policies including policy expressions.
- Inventory auth providers, email/phone verification, password reset, session/token assumptions, and account lifecycle.
- Inventory storage object counts/bytes and all path references before planning media migration.
- Inventory Realtime publications/subscriptions and client-side channels.
- Inventory Edge Function source, secrets by name only (never values), scheduled jobs, webhooks, and external API calls.
- Map every app feature to its tables, RPCs, triggers, storage paths, and client callsites.

## Safe next implementation sequence

1. Complete the read-only dependency export above.
2. Add a standalone `server/` backend scaffold and tests without changing the mobile client.
3. Define a new owned PostgreSQL schema using reviewed migrations; do not copy the legacy starter schema.
4. Add authentication, authorization, media, notification, and audit interfaces with local tests.
5. Build a staged export/import and reconciliation plan.
6. Migrate one feature at a time behind a feature flag; keep rollback available.
7. Remove old Supabase client calls only after parity and device tests pass.

## Infrastructure note

“Independent” means Rajan Social owns its application code, API, data model, and business rules and does not depend on Instagram/Facebook or third-party social APIs. An online multi-user app still needs a continuously available server, database, media storage, backups, network, and platform push delivery. Self-hosting removes some vendor dependencies but does not remove the need for infrastructure or operating costs. No paid resources are to be created without explicit approval.

## Privileged SQL function review (targeted read-only sample)

The function ACL inventory shows no anonymous execution for the reviewed application functions except trigger utility functions that are not intended as API endpoints. A targeted definition review confirmed:

- `owner_set_staff_member` and `owner_revoke_staff_member` require an authenticated actor, an MFA-verified `aal2` session, and membership in the registered platform-owner table; actions are written to the owner security audit log.
- `admin_record_creator_earning` explicitly requires the `service_role` and rejects non-positive amounts.
- `get_creator_wallet_summary` scopes its ledger queries to `auth.uid()`.
- `request_creator_payout` requires authentication, enforces a minimum payout, locks per-user payout calculations, and rejects requests above the caller's available balance.

This is a targeted sample, not a complete function security review. The replacement API must retain server-side role checks, MFA requirements for owner operations, atomic ledger operations, and audit events. Do not treat a function being executable by the authenticated role as proof that the operation is authorized; inspect its internal checks and test them.

## Operational database details

- PostgreSQL catalog reports 56 public base tables; RLS is enabled on all 56.
- RLS is not forced on those tables. The replacement service must therefore never connect as a table owner/superuser for normal user requests; use a restricted database role and enforce authorization in the API.
- The current `supabase_realtime` publication contains the `public.notifications` table. Do not assume every table currently has database change-stream delivery.
- Installed extensions observed: `pg_stat_statements`, `pgcrypto`, `plpgsql`, `supabase_vault`, and `uuid-ossp`. Reproduce only extensions the new database actually needs and supports.
