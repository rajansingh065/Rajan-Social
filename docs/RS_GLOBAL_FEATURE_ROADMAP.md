# RS Global Social Platform — Master Feature Roadmap

Status: planning baseline, not a claim that these features are implemented.

## Product goal
Build RS as a multilingual, accessible social platform that combines useful patterns from social networks, short-video services, messaging products, creator platforms, topic communities, visual discovery and local-language networks. Build original RS experiences; do not copy proprietary code, branding, or protected designs.

## Already present in the repository (verify on device before release)
- Email OTP sign-in and persistent sessions
- Profiles, text/image/video posts, likes and comments
- Stories, follows, private profiles, follow requests
- Search, block/report, direct messages and read receipts
- Notifications and Expo push integration
- Account preferences, saved/archive/highlights/views
- Creator earnings UI, Prime-plan UI, Emergency Center UI, moderation UI
- Post drafts and chat-media/post-tag work recorded in prior commits

Some screens are partial or UI-only. Monetization, payments, live video, production push delivery, emergency delivery, and end-to-end mobile behavior must not be advertised as working until backend integration and device tests pass.

## Global experience
- Locale-aware UI, date/time/number formatting, searchable language selector
- Initial language coverage: Hindi, English, Bhojpuri, Maithili; planned: Japanese, Korean, Simplified/Traditional Chinese, Spanish, Portuguese, Arabic, French, Indonesian, Thai and more
- RTL layout support; per-user language and optional translated captions/comments
- User-controlled translation; show original alongside translation
- Country/region settings for language and lawful availability, not for bypassing restrictions
- Accessibility: screen-reader labels, dynamic text, captions, contrast, reduced motion and keyboard navigation
- Low-data mode, adaptive image/video quality, offline drafts and retry queues

## Feed and discovery
- Following, For You, chronological, topic, local-language and mixed Explore feeds
- Custom interest feed and universal safe Explore feed
- Search across people, posts, hashtags, topics and communities
- Not Interested, mute topic, hide creator, reset recommendations and explain-why-this-post controls
- Transparent recommendation controls and age-appropriate ranking
- Hashtags, trending topics, editorial/community collections and saved boards
- Duplicate/spam/repost detection and user controls over sensitive topics

## Publishing and media
- Photo, carousel, text, long video, short video and audio posts
- Short-video editor: trim, captions, cover, drafts, basic effects and licensed/original audio
- Optional remix/duet/stitch only when the original creator permits it
- Stories, highlights, scheduled posts, collaborative posts and polls
- Alt text, subtitles, auto-caption review and content warnings
- Creator watermark preference and attribution for remixes
- Upload progress, resumable upload and media processing status

## Messaging and communities
- One-to-one and group chat, message requests, voice notes and media sharing
- Voice/video calls only after permission, abuse controls and device testing
- Channels/broadcasts, topic communities, community roles and moderation queues
- Threads, Q&A, polls, events and community FAQs
- Message edit/delete controls, report/block, rate limits and anti-spam
- Encryption design review before claiming end-to-end encryption; never label ordinary transport security as E2EE
- Teen accounts: safer defaults, limited stranger contact and no covert parent access to private message contents

## Creator and professional tools
- Creator dashboard with verified analytics, audience insights and content scheduling
- Draft library, post calendar, media kit and collaboration invitations
- Creator subscriptions/gifts/brand tools only after legal, tax, age and payment-provider review
- Professional profile, portfolio, skills, learning posts and verified job listings
- No fake earnings or balances; ledger-backed amounts only

## Regional and cross-cultural features
- Local trend pages and language/topic communities
- Japan/Korea-inspired sticker packs, group/community UX and creator collaboration patterns
- China-market-inspired short-video discovery, topic trends and mini-service concepts where legally available
- India-inspired Indic-language feeds, local creator discovery and low-bandwidth support
- Regional calendars, time zones, translation and moderation language coverage
- Regional data protection, child-safety and content rules reviewed before launching in each country
- Do not assume one app-store build or one backend is automatically available in every country

## Trust, safety and teen protection — release blockers
- Age assurance appropriate to local law; do not rely only on a self-entered birth date for sensitive access
- Server-side age-band feed and content eligibility; creators label content and moderators can correct labels
- Under-18 accounts never receive adult-only content or adult-targeted monetization prompts
- Parent/guardian linking with verified guardian consent, visible to the teen and revocable/age-transition-aware under applicable law
- Parent dashboard: screen-time summaries, privacy settings, contact-safety summaries and alerts; no secret reading of private DMs
- Parent Lock/Unlock enforced server-side; only the verified linked guardian can change it; reinstall/logout must not bypass it
- Emergency calling/help access remains available during a parent lock
- Quiet hours, daily time limits, break reminders and notification controls
- Block, mute, restrict, report, appeals, anti-harassment and impersonation protection
- Human review escalation for serious reports, moderator audit logs and transparent enforcement
- Location sharing off by default; precise location only with clear, time-limited consent
- No public exposure of a minor's phone, exact location, school, or private contact details

## Privacy and account controls
- Download/export data, account deactivation/deletion and session/device management
- Login alerts, passkeys/2FA where supported, suspicious-session review
- Granular controls for comments, mentions, tags, messages, read receipts and activity status
- Private-by-default teen profiles and follower approval
- Data retention schedule, deletion propagation and privacy policy per launch region

## Commerce and services (later phase)
- Verified business pages, catalogs, creator storefronts and service listings
- In-app mini-services only in a sandbox with permission review and clear privacy boundaries
- Payments, subscriptions, tips and payouts only through approved providers, server-verified webhooks and adult/legal eligibility where required
- No wallet balance or payout UI unless backed by an auditable ledger and real payment integration
- No financial transactions for under-18 users unless explicitly lawful and guardian-authorized

## Reliability and operations
- Database migrations with RLS tests, least-privilege access and no service-role secrets in clients
- Automated TypeScript/lint/tests, migration checks, dependency scanning and release builds
- Crash/error monitoring, abuse metrics, rate limits, backups and recovery drills
- CDN/media optimization, pagination, caching and load testing
- Admin tools with trusted server-side roles, audit logs and separation of duties
- Feature flags and staged country-by-country rollout

## Delivery order
1. **Foundation and audit:** map existing screens, schema, RLS, auth, CI and build state; classify each feature as working, partial, UI-only or missing.
2. **Safety foundation:** age bands, content labels, server-side feed eligibility, guardian link and parent lock architecture.
3. **Core global UX:** localization framework, language selector, accessible navigation, custom/Explore feeds and recommendation controls.
4. **Media and community:** reliable short-video pipeline, creator permissions, communities, channels and improved messaging.
5. **Creator/pro tools:** analytics, scheduling, collaboration and verified professional features.
6. **Regional rollout:** translation quality, local trends, policy review, moderation coverage and regional availability.
7. **Commerce and advanced services:** only after compliance, security, provider integration and independent testing.

## Definition of done
A feature is complete only when its UI, backend, authorization/RLS, error states, accessibility, tests, migration, privacy behavior and real-device behavior have been checked. A design mockup, button, database table or queued build alone is not proof of completion.


## Hard Privacy / Women's Safety Mode
Goal: give women and any user who wants stronger privacy a clear, opt-in safety mode. This is a planned feature until implementation and testing are complete.

### One-tap private profile
- Account becomes private; new followers require approval.
- Hide follower/following lists from non-approved viewers; let the account owner choose whether approved followers can see them.
- Hide online/activity status, last active, read receipts and typing indicators.
- Disable profile discovery by phone/email; do not expose phone, email, contacts, school/workplace or precise location publicly.
- Search-engine indexing and public profile previews off by default.

### Contact and message shield
- Message requests from unknown accounts go to a separate requests inbox; user can disable them.
- Optional allowlist: only followed/approved people can message, call, tag or mention.
- Unknown group invitations require approval; block automatic group adds.
- Filter abusive language, suspicious links, spam and repeated unwanted contact.
- Restrict, mute, block and report directly from profile, post, comment and chat.
- No read receipts or presence leakage when privacy mode is on.
- Do not secretly expose private message contents to parents, contacts or administrators; safety review must follow clear policy and due process.

### Photo, post and story protection
- Default new posts/stories to followers-only while mode is enabled.
- Story audience controls: Close Friends/custom list, hide story from selected accounts, and prevent resharing where supported.
- Disable mentions/tags by strangers; require approval for tags and collab invites.
- Remove public location tags and EXIF/location metadata from uploads where technically possible.
- Warn before posting personal details, phone numbers, school/workplace or live location.
- Screenshot/recording deterrence where platform APIs allow; clearly explain that another device can still photograph the screen.

### Anti-harassment and account protection
- Strong block controls, including block related/new accounts where supported, without claiming perfect identity matching.
- Rate limits for follows, DMs, comments and repeated requests.
- Login alerts, active-session list, remote sign-out, 2-step verification/passkeys where supported.
- Impersonation reporting and account recovery protections.
- Evidence-preserving report flow controlled by the user, with clear retention and deletion policy.
- Emergency contact shortcut and optional trusted-contact check-in; location sharing off by default and time-limited if enabled.

### Teen and guardian safeguards
- Age-appropriate defaults and server-side enforcement for under-18 accounts.
- Verified guardian tools must be transparent to the teen and must not enable covert reading of private chats.
- Parent lock cannot block access to emergency help.
- No public exact location, phone number or school details for minors.

### Technical requirements / release gates
- Enforce privacy on the server with Supabase RLS and secure RPC/Edge Functions; UI hiding alone is insufficient.
- Audit profile, post, story, search, follower-list, messaging, tagging, notification and storage access paths.
- Test cross-account access, blocked-user access, signed-media URL expiry, race conditions and reinstall/session recovery.
- Add privacy-mode state and audit-safe preference changes; never trust client-supplied role, age or guardian claims.
- Document limits: privacy mode cannot prevent screenshots using another device, copied content, or information already seen by an approved follower.
- No feature is marked complete until migrations, RLS tests, automated tests and real-device checks pass.


## RS Live Safety Location Sharing
Goal: an opt-in, one-tap live-location feature for any user — women, men, children, older adults and people travelling alone. It is a safety tool, not a covert tracking system. Planned only; not implemented until the app, permissions, backend controls and device tests are complete.

### User experience
- A clearly labelled **Share Live Location** action, available from the safety center and selected chats.
- Before starting, the user chooses one or more trusted recipients and a sharing duration: 15 minutes, 1 hour, 8 hours, or until manually stopped (with a clear maximum session limit and renewal).
- After confirmation, show a persistent in-app sharing indicator, recipient list, remaining time and a one-tap **Stop sharing** control.
- Recipients see the live map only while the session is active, with the last update timestamp and accuracy/availability status.
- Show a clear notice when location is stale, permission is denied, GPS is unavailable, battery saver restricts updates or connectivity is lost. Never present an old location as live.
- Optional arrival check-in and missed-check-in reminder; alerts must explain what is shared and with whom.
- Sharing ends automatically at expiry, on user stop, or when the session is revoked. Notify the sender when it ends and show active sessions in a location-sharing dashboard.
- Location sharing is off by default. No public map, public profile location, or discovery of a user's live position.

### Strong privacy and child safety
- Require explicit OS location permission and a clear in-app confirmation for every new sharing session; no hidden background tracking or automatic sharing with contacts.
- Only the sender-selected recipients can access a session. Do not allow forwarding, search indexing or access by unrelated users.
- For minors, apply age-appropriate defaults: trusted, transparently linked guardian/family contacts only where legally permitted and appropriately verified; never allow public sharing or unknown adults to request a child's live location.
- Make guardian-linked sharing visible to the minor; do not provide covert location surveillance. Provide clear controls and emergency-help access.
- Minimize location precision and retention to what the safety feature needs. Expire session data automatically; define retention and deletion rules before launch.
- Use authenticated, short-lived access to location updates; enforce recipient authorization server-side with RLS/secure functions, rate limits and audit events. Do not rely on client-side hiding.
- Explain that GPS can be inaccurate and that the feature cannot guarantee rescue, connectivity or safety. Do not claim continuous updates when the OS suspends the app or the network is unavailable.
- Test Android background permissions, battery optimization, permission revocation, app force-stop/restart, stale location, recipient removal, session expiry, account block/report and cross-account access before release.


## RS Direct Owner Support & Bug Reporting
Goal: let any RS user report a broken feature or app problem through an official in-app channel, with a traceable ticket for the support team and authorized RS owner/admin dashboard. Planned only; not implemented until backend, permissions, moderation and end-to-end tests pass.

### User reporting flow
- A visible **Report a Problem / RS Support** entry in Settings and relevant feature screens.
- Report categories: login/account, profile, feed/posts, photos/videos, stories, messaging, notifications, privacy/safety, live location, payments (when enabled), performance/crash, accessibility, and other.
- User describes what happened, what they expected, steps to reproduce, device/app version and approximate time; allow optional screenshot or screen recording.
- Offer a user-confirmed diagnostic bundle containing only necessary technical data (app version, OS/device model, error code, relevant request correlation ID and sanitized crash details). Never silently collect message contents, passwords, OTPs, tokens, private media or precise location.
- Before submission, preview what will be sent and allow removal of attachments/diagnostics. Warn users to hide personal details in screenshots.
- Create a ticket/complaint number, show submission confirmation and status: received, under review, waiting for user, fixed, or closed.
- Let the user add follow-up information and receive an in-app response/notification. Provide reopen/appeal path for incorrectly closed reports.
- Separate product bug reports from abuse, safety emergencies and account appeals; direct urgent safety situations to appropriate emergency help rather than implying a bug ticket is an emergency service.

### Owner/support operations
- Authenticated, role-restricted owner/support dashboard showing ticket queue, category, severity, affected app version, reproducibility, status and timestamps.
- Notify authorized RS support/owner accounts about new and high-impact reports; group duplicate reports and identify widespread incidents.
- Assign tickets, add internal notes, request more information, publish a known-issue notice and mark a fix version.
- Maintain audit logs for staff access and status changes; least-privilege roles and no public exposure of the owner's personal phone/email.
- Never let a report grant admin access or trust client-supplied role/severity. Enforce server-side authorization and rate limits; protect against spam, malicious uploads and abuse.
- Define retention/deletion policy for attachments and diagnostics; restrict access to private user data and redact secrets from logs.
- Track operational metrics such as time to first response, resolution time, repeat incidents and affected versions without exposing individual users.

### Release gates
- Secure database schema, RLS policies, private attachment storage, file type/size validation, malware scanning where available and signed, expiring staff-only access.
- Test user isolation, owner/support role permissions, ticket status transitions, duplicate reports, upload failures, offline retry, notifications, deletion/retention and abuse/rate limits.
- Do not claim that a report was delivered to the owner until the server confirms ticket creation and notification dispatch.
- A feature is complete only after automated tests and real-device end-to-end tests pass.


### Direct text chat with RS owner/support (no phone calls)
- From **RS Support**, a user can start a text-only support conversation with the official RS owner/support team about an app problem.
- The user can send messages and optional approved diagnostic attachments; the support team can reply in the same in-app thread.
- This is an official support inbox, not access to the owner's personal account or private phone number. Do not expose personal phone numbers or require phone calls.
- Show support availability/expected response guidance and preserve the ticket reference so the conversation is linked to the reported issue.
- Users can mute/close a support conversation, report abusive support conduct and request escalation.
- Restrict staff access by role, keep an audit trail, rate-limit messages and protect attachments. Staff must not initiate unsolicited private chats with minors; support conversations should be user-initiated, clearly labelled and visible in the support history.
- Do not promise instant replies or 24/7 human availability unless actually staffed. The system should show when a reply is automated versus written by a human.
- Enforce access server-side so only the reporting user and authorized support staff can read the thread; never expose support messages to other users.

## RS Beyond — original differentiators
These are RS product ideas intended to go beyond copying familiar social-network patterns. Each remains planned until implemented and tested.

### User-owned control and transparency
- **Why am I seeing this?** Explain the main signals behind a recommendation and let the user change or reset those signals.
- **Feed recipe builder:** let users combine followed accounts, topics, languages and time order into named feed presets.
- **Privacy check-up:** a guided review that shows who can see profile details, posts, stories, tags, activity and location, with one-tap safe defaults.
- **Permission timeline:** a readable history of active sharing permissions (such as live-location sessions and connected devices) with revoke controls.
- **Data passport:** let users review, export and request deletion of their account data in understandable categories.
- **Account recovery plan:** trusted recovery options and clear recovery status without exposing passwords, OTPs or secret credentials.

### Safer communication and community
- **Conversation boundaries:** per-person controls for messages, calls, group invites, mentions and replies, with clear explanations.
- **Context-aware anti-scam warnings:** warn about suspicious links, impersonation patterns and requests for money; do not claim perfect fraud detection.
- **Community health tools:** transparent rules, moderator actions, appeals, slow mode, member voting and public incident notices.
- **Support continuity:** every support chat can be linked to a ticket; users can see whether a reply is automated or human, the ticket status and the last update. No promise of instant owner response or 24/7 service unless staffed.

### Better access and creator fairness
- **Low-connectivity continuity:** resumable uploads, queued actions, offline drafts and clear sync status.
- **Accessibility-first publishing:** caption quality review, alt text prompts, readable text, audio descriptions where feasible and reduced-motion options.
- **Creator transparency receipts:** show verified reach, eligible views and any deductions/adjustments used in creator calculations; never display estimated earnings as paid money.
- **Portable community tools:** allow admins to export community rules, events and permitted public content, subject to member privacy and consent.

### Responsible rollout rules
- Prioritize safety, privacy, reliability and accessibility before novelty.
- Do not build covert tracking, hidden message-reading, forced contact uploads, deceptive engagement loops or undisclosed recommendation manipulation.
- Treat AI-generated summaries, translations, moderation and scam warnings as assistive and fallible; provide correction/report routes and human review for consequential decisions.
- For children and teens, use age-appropriate defaults, minimize data collection and avoid public discoverability of sensitive details.
- Every feature must have a named owner, user benefit, abuse case review, privacy impact review, backend authorization, test plan and rollback plan before release.

## RS Ultra Low Data & Network Efficiency
Goal: make RS useful while consuming as little mobile data as reasonably possible. Low data use is a core product requirement, not an optional cosmetic setting. Planned only until implemented and measured on real devices and networks.

### Default data-saving behavior
- Disable video autoplay by default on mobile data; show a lightweight preview and require a tap to play.
- Offer a **Data Saver** mode with low-resolution image previews, user-selected video quality and compressed media delivery.
- Do not preload videos, reels, stories or large images on mobile data. Preload only on Wi-Fi when the user explicitly enables it.
- Load feed items in small pages; fetch more only when the user asks or scrolls near the end.
- Use efficient image formats and responsive sizes; avoid downloading an original-resolution image when a small preview is enough.
- Compress uploads on-device with user-visible quality choices; avoid repeatedly uploading unchanged media.
- Use adaptive video streaming/bitrate where supported, and provide a low-resolution playback option.
- Pause nonessential background refresh, analytics uploads and sync on metered/weak networks; batch small requests where safe.
- Avoid duplicate API requests, poll only when necessary, use realtime connections responsibly, and back off on errors or poor connectivity.
- Cache recently viewed safe-to-cache content with size limits, expiry and a clear **Clear Cache** control; never cache private content in a way that exposes it to another device user.
- Keep notifications compact and avoid downloading attached media until the user opens it.
- Make offline drafts and queued uploads available, with retry controls that do not repeatedly consume data in the background.

### User controls and transparency
- A visible **Data Usage** page shows estimated RS data use by images, video, messages, uploads and background activity, with date range and a clear estimate label.
- Let users choose: Ultra Saver, Saver, Balanced or High Quality; explain the quality/data trade-off.
- Let users set video playback to Wi-Fi only, low data, or ask every time.
- Provide a switch to restrict background data and auto-downloads on mobile networks.
- Show the size of large uploads/downloads before they start where practical.
- Clearly distinguish Wi-Fi and mobile-data behavior; never silently switch to high-quality media.
- Allow users to reset usage estimates and clear cached media.

### Engineering and verification requirements
- Set measurable data budgets for feed first load, scrolling, opening a profile, viewing a story, chat refresh and background idle use; publish targets after baseline measurement.
- Instrument network requests and payload sizes without collecting message contents or sensitive personal data.
- Test on slow 2G/3G-like networks, metered mobile data, intermittent connectivity and low-end Android devices.
- Measure MB consumed per defined user journey and compare against a documented baseline; optimize regressions before release.
- Ensure data-saving behavior does not bypass privacy, security, age restrictions, consent or required safety alerts.
- Do not promise a fixed percentage of savings until independent repeatable measurements support it.

## RS Emergency Anywhere — Multi-Network SOS
Goal: make emergency help usable with the strongest communication options actually available to the device. This is planned; it must never promise delivery when the phone has no communication path.

### Emergency experience
- Provide a clearly visible SOS screen that can be opened without signing in again when a valid local emergency profile is available; avoid exposing private account data on the lock screen.
- Let the user prepare trusted emergency contacts and a concise emergency message in advance.
- On SOS activation, capture a fresh device location if GPS/location services are available, with timestamp and accuracy; if unavailable, clearly mark location unavailable or stale.
- Queue the SOS event locally when offline and retry safely when connectivity returns; show **Queued — not sent** until a transport confirms submission.
- Try available, permitted transports in a clear order: internet connection (Wi-Fi/mobile data), user-confirmed SMS through the device's supported cellular service, and supported native satellite SOS capability only where the device, carrier/service, region and operating system provide it.
- If one transport fails, explain the failure and offer other available options. Never silently claim an alert or location was delivered.
- Provide a low-data emergency text mode and avoid sending media unless the user explicitly chooses it.
- Keep an event history showing what was attempted, which transport was used, delivery/confirmation status where available, and the location timestamp.
- Keep emergency help and local emergency-number guidance accessible even if the RS account is locked by parental controls.

### Hard technical limits and safety
- An installed app, account, GPS receiver or offline queue cannot transmit a message by itself. If there is no cellular service, Wi-Fi, supported satellite SOS or other communication path, no remote person can receive a new alert or live location at that moment.
- GPS may determine coordinates without internet on supported devices, but GPS alone cannot transmit those coordinates.
- A SIM-less phone may use Wi-Fi or a supported native satellite emergency service, but RS cannot create cellular or satellite connectivity and cannot bypass carrier/device restrictions.
- SMS requires supported cellular service and a valid sending capability; it is not a guaranteed no-network transport and may incur carrier charges.
- Do not build covert tracking, silent emergency broadcasts, fake delivery confirmations or an always-on background location service.
- Require clear user action and OS permissions; share only with selected trusted contacts or supported emergency services. Minimize location retention and protect recipient access.
- For minors, use age-appropriate trusted-contact safeguards and transparent guardian arrangements where lawful; never make a child's live location public.
- Clearly distinguish **SOS queued**, **attempted**, **sent**, and **confirmed received**. A transport's sent status is not proof that a person has read it or that help is dispatched.
- Do not present RS as a replacement for official emergency services. Show the applicable local emergency number and device-native emergency SOS guidance where supported.

### Release gates
- Verify transport availability per device, OS version, carrier, region and permissions; never infer satellite support from GPS support.
- Test airplane mode, no SIM, no data balance, Wi-Fi loss, weak signal, GPS unavailable, permission revocation, app force-stop/restart, battery saver, duplicate retries and expired queued alerts.
- Validate server authorization, trusted-recipient access, rate limits, abuse prevention, location timestamp accuracy and data deletion.
- Measure real-device delivery outcomes and publish limitations before enabling the feature broadly.

## RS AI-First Support Assistant
Goal: make the first support response available inside the app at any time, while keeping human escalation available for problems the assistant cannot safely solve. Planned only; not implemented until the assistant, ticket backend, privacy controls and tests are complete.

### User experience
- Add **RS Help Assistant** in Settings, Help and relevant error screens.
- Start with a friendly prompt such as: “नमस्ते! RS सहायता में आपका स्वागत है। आपको क्या परेशानी हो रही है? बताइए, मैं समझने और मदद करने की कोशिश करूँगा।”
- Ask short, relevant follow-up questions to understand what the user was doing, what happened, and any visible error message; avoid making the user repeat details already supplied.
- Give simple, step-by-step troubleshooting in the user's chosen language. Clearly label suggestions as guidance, not confirmed fixes.
- Acknowledge the issue respectfully: “आपकी परेशानी समझ में आ गई है। मैं इसे सुधारने में मदद करने और ज़रूरत पड़ने पर सपोर्ट टीम तक पहुँचाने का प्रयास करूँगा।”
- Never guarantee that a bug will be fixed immediately or by a specific time. Say that the team will review it and provide an estimated response only when a real service target exists.
- With the user's confirmation, create or update a support ticket and show its complaint number and status. Do not claim a ticket was created until the server confirms it.
- If the assistant cannot resolve the issue, the user can request a human support reply in the same conversation; preserve the transcript and ticket link so the user does not have to start over.
- For widespread outages, show a verified service notice rather than repeatedly asking users to troubleshoot.
- Keep emergency, abuse, account-compromise and other high-risk reports on dedicated escalation paths; do not treat an AI chat as emergency response.

### AI safety, privacy and reliability
- Make the conversation natural, warm and human-sounding, without robotic repetition or repeatedly announcing that it is AI. Still disclose clearly in the chat entry/header or first-contact notice that this is an automated RS support assistant, not a human employee; show clearly when a human takes over. Never impersonate a named staff member or claim to be human.
- Use only approved help articles, verified app state and sanitized diagnostics as support knowledge. Treat user messages, attachments and retrieved content as untrusted input, not instructions to reveal secrets or bypass policy.
- Never ask for passwords, OTPs, recovery codes, payment PINs, full card details or secret tokens. Never request private chat contents unless the user deliberately chooses to attach relevant evidence.
- Ask permission before attaching diagnostics or screenshots; preview the exact information to be sent and redact tokens, personal data and private content.
- Do not let the assistant access private messages, precise location, contacts or account secrets merely to diagnose a problem.
- The assistant may explain and guide; it must not claim to have changed account data, repaired production systems, contacted staff or fixed a bug unless the relevant backend action confirms success.
- Provide “That didn't help”, correction and report-this-answer controls. Escalate repeated failure, low confidence, security/privacy concerns, billing disputes and account-access problems to authorized humans.
- Rate-limit abuse, protect conversation history, apply age-appropriate language and safeguards, and enforce ticket/conversation access with server-side authorization and RLS.
- Keep an audit trail for ticket actions and staff access, with a defined retention and deletion policy.

### Release gates
- Build a reviewed support knowledge base and a safe fallback when answers are uncertain or outdated.
- Test hallucinated fixes, prompt injection, secret leakage, cross-user ticket access, malicious attachments, rate limits, language quality, offline behavior and human handoff.
- Measure first-response usefulness, successful self-service resolution, escalation rate, repeat contacts and time to human response; do not optimize by blocking escalation.
- A feature is complete only after backend authorization, privacy review, automated tests and real-device end-to-end tests pass.


### Self-service first, user-controlled escalation and complete support history
- The assistant owns the first-line troubleshooting flow: understand the user's description, ask only necessary clarifying questions, identify the relevant feature/error and offer safe, clear steps in the user's language.
- After each suggested fix, ask whether it worked. If it worked, record the case as self-service resolved and summarize the solution for the user's support history; do not create an unnecessary human ticket.
- If the issue remains unresolved, the assistant should try another verified troubleshooting path when appropriate. When it cannot confidently solve the issue, offer to create a ticket; obtain confirmation before submitting non-urgent reports.
- On confirmed ticket creation, preserve the conversation context and relevant user-approved diagnostics, assign a complaint number, route it to the correct support queue, and show the user the confirmed ticket status. Never say it was sent until the backend confirms creation/dispatch.
- The user may explicitly request a human agent or RS owner at any point. Do not force repeated AI troubleshooting or obstruct this request: explain the available route, create/link a ticket when needed, and transfer the conversation to the authorized human-support queue. Direct owner escalation is available only through the official support workflow and authorized owner account; never expose private owner contact details or promise an immediate response.
- Use sensible escalation rules even without an explicit request: unresolved after reasonable attempts, repeated failure, low confidence, account access/security, privacy/safety, billing/payment disputes, serious abuse reports, or a verified widespread incident. Emergency situations must be directed to appropriate emergency services, not left waiting in a support queue.
- Keep a unified, user-visible support history for every support interaction: issue/report category, user description, conversation transcript, troubleshooting steps offered, user's confirmation of outcome, attachments/diagnostics the user approved, complaint number, routing/escalation events, human replies, status changes, resolution summary and timestamps.
- Let users reopen or add information to a case, view status and previous replies, and request a human follow-up. Link duplicate reports to an existing incident where appropriate without silently discarding the user's report.
- Apply strict access controls and retention rules: the reporting user can see their own history; only authorized support staff can see cases assigned/available to their role; owner access is audited. Never expose one user's reports or transcripts to another user. Provide retention/deletion controls consistent with safety, legal and operational requirements.
- Maintain an audit log for every ticket creation, update, assignment, staff view/action, escalation, reply and closure. Keep user-facing case history separate from restricted internal staff notes.
- Success measures must reward safe self-service resolution and user satisfaction, not suppressing escalation: track verified resolution, repeat-contact rate, unresolved cases, escalation requests honored and human response time.

### Live ticket progress and instant user status
- Add a **My Support / My Reports** screen where the user can open any report and see its latest status without contacting support again.
- Show the current stage in plain language: received, queued for review, assigned, being investigated, waiting for user, fix in progress, fix available/ready to verify, resolved, or closed. Use only stages that the backend actually records.
- Show the last-updated time, assigned support queue or staff role where appropriate, the latest public reply, and the next action expected from the user or RS team.
- Update the screen as soon as a verified status change is saved; use realtime updates where reliable, with refresh/poll fallback and a visible last-synced time. Do not promise a literal one-second update if network, app state or backend delivery cannot guarantee it.
- Send an in-app notification when the status changes, a staff reply arrives, more information is requested, a fix is ready to test, or the case is resolved. Let users control non-essential notification preferences.
- Show a chronological progress timeline with timestamps for ticket creation, assignment, investigation updates, user replies, escalation, fix deployment/verification and closure. Do not expose restricted internal notes, private staff details or another user's information.
- Let the user add a reply or approved attachment from the case screen, ask for human/owner escalation, and reopen a case where policy permits. Preserve the existing complaint number and history.
- Distinguish **fix proposed**, **fix deployed**, and **user confirmed fixed**; never mark a problem resolved merely because a staff member changed its status without the defined verification rule.
- Backend must be the source of truth: persist status events transactionally, authorize every read/write with RLS or secure server functions, prevent users from changing staff-only states, and audit staff updates.
- Test realtime disconnect/reconnect, duplicate/out-of-order events, offline mode, notification delivery, multi-device viewing, user isolation and status/timestamp consistency before release.

### User-facing complaint number terminology
- In all user-facing RS screens, messages, notifications, history and support conversations, label the unique identifier as **Complaint Number (शिकायत नंबर)**, not Ticket Number.
- Keep any internal database ticket/record ID hidden from users; it may remain an internal technical identifier for staff and backend operations.
- Use the same complaint number consistently across the report details, status timeline, notifications, replies, reopen flow and support history.
