# Rajan Social — Supabase Call-Site Inventory

Audit date: 2026-12-03
Branch audited: `rajan-social-push-hardening`
Method: repository code search for `supabase.from`, `supabase.auth`, `supabase.storage`, `supabase.channel` and `supabase.functions.invoke`. This is a first-pass inventory, not a complete security audit.

## Confirmed client call sites

| File | Confirmed Supabase use | Migration target |
|---|---|---|
| `supabase.ts` | Creates the shared client; URL and publishable key are embedded in client source | Replace with a typed Rajan Social API client only after API auth and endpoint tests exist |
| `index.tsx` | Auth session listener; profile/feed-related queries; avatar storage; push-token registration | API session, profiles/feed endpoints, media API; remove push-token flow only after replacement decision |
| `components/PeopleSearch.tsx` | Follow requests and profile lookup | People/search/follow API |
| `components/Notifications.tsx` | Notification query, profile lookup, Postgres Realtime channel and polling | Notifications API + Rajan Social realtime channel; keep polling fallback |
| `components/AdminModeration.tsx` | Reports query/update; checks Supabase app metadata for admin role | Server-authorized moderation API; never trust a client-supplied admin flag |
| `components/AccountSettings.tsx` | Profile privacy and notification preference reads/writes | Account preferences API |
| `components/DirectMessages.tsx` | Conversation membership, follows, message data and chat media signed URLs | Conversations/messages/media API with participant authorization |
| `components/CreatorEarnings.tsx` | Posts, follower counts and wallet ledger reads | Creator analytics/ledger API; financial ledger must be server-written and audited |
| `components/StoriesBar.tsx` | Stories reads/writes/deletes and signed media URLs | Stories/media API with ownership checks and expiry enforcement |
| `push.ts` | Calls `send-social-push` Supabase Edge Function | Server-owned notification queue; platform push gateways may still be required for OS push delivery |

## External runtime/build dependencies

- Expo / React Native: app runtime and native build framework. This is not another social network; removing it means a separate native-app rewrite.
- Expo EAS: Android/iOS build and distribution service currently referenced by the project. An APK can be built with another compatible toolchain, but native signing and store distribution have their own requirements.
- Expo Push Service: currently used by the described Supabase Edge Function for push dispatch. In-app notifications can be served by Rajan Social itself; background push delivery still depends on Android/iOS push infrastructure.
- Supabase: currently supplies authentication, database, storage, realtime and Edge Functions. It cannot be removed safely until each responsibility has a tested replacement and the data has been migrated.

## Safe next implementation units

1. Build a server-only API skeleton and PostgreSQL migrations in a separate `server/` folder; keep the Expo app and current production backend unchanged.
2. Add schema for users/profiles, follows/follow_requests, posts/comments/likes, stories, conversations/members/messages, notifications, reports/blocks, preferences and a server-owned audit log. Reconcile exact columns with live schema before finalizing.
3. Add authentication/session middleware, request validation, rate limiting and explicit authorization tests before exposing endpoints.
4. Add export/import tooling with row-count and media-checksum reconciliation.
5. Migrate one client feature at a time behind a feature flag; do not remove Supabase while any active screen still calls it.

## Safety constraints

- Never put database admin credentials, service-role keys, JWT signing secrets or SMTP credentials in mobile source, Git or chat.
- Never replace the current database with a guessed schema. The repository's legacy `schema.sql` explicitly says it is not executable against the evolved live database.
- Never perform destructive production migration or data deletion as part of a preview task.
- Report each external dependency and the exact feature it provides. Do not label the product "fully independent" until the old client calls, old backend, push dispatch and operational hosting dependencies are actually replaced and verified.


## Live backend inventory (read-only inspection, 2026-12-03)

- The connected Supabase project currently has **56 public base tables**; a fresh verbose catalog read found 338 columns and 128 foreign-key constraints, with RLS enabled on all 56. The live schema includes core social tables plus additional feature groups: creator earnings/payouts, ads, community and broadcast channels, saved/archive/highlight/view/story interaction data, owner/staff security controls, student study features, support requests and daily tutor usage.
- The exact public table names were enumerated from the live project before any migration work. This repository's old `schema.sql` is explicitly a legacy starter and must not be used as the replacement schema.
- Three active Edge Functions were listed: `send-social-push`, `jarvis-chat` and `study-tutor`.
- **Important shared-project constraint:** JARVIS and its study-tutor backend functions also exist in this same Supabase project. Do not pause, delete, reset or replace the entire Supabase project as part of Rajan Social migration. A safe migration must leave JARVIS services intact and only move Rajan Social's dependencies once each feature has a tested replacement.
- The live table inventory is broader than the first-pass UI call-site search. The full migration scope must include tables and server functions used by every currently shipped feature, not just the visible feed/chat screens.


### Live public table names

The 56 public tables returned by the read-only schema listing (names only; no user records copied):

`profiles, posts, follows, post_likes, comments, stories, conversations, conversation_members, messages, notifications, business_profiles, products, orders, reports, blocks, wallet_ledger, saved_posts, archived_posts, archived_stories, story_highlights, story_highlight_items, post_views, push_tokens, story_views, story_reactions, story_replies, follow_requests, post_tags, prime_entitlements, not_interested_accounts, hidden_content, creator_earnings, creator_payout_requests, ad_campaign_requests, community_channels, community_channel_members, community_channel_posts, broadcast_channels, broadcast_subscribers, broadcast_messages, reel_boost_requests, login_devices, app_billing_settings, subscription_plan_catalog, platform_owner_registry, owner_staff_members, owner_security_audit, profile_private_settings, prime_launch_config, prime_early_access_grants, prime_feature_catalog, student_profiles, study_notes, study_tasks, support_requests, study_tutor_daily_usage`.
