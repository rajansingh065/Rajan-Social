# Email OTP setup (Supabase)

This guide is for the project owner or a trusted adult helping configure the Supabase project. Do not put SMTP passwords, provider API keys, Supabase secret keys, or one-time login codes in this repository, screenshots, or chat.

## 1. Configure the Magic Link / OTP email template

1. Open the Supabase Dashboard and select the Rajan Social project.
2. Go to **Authentication → Emails → Templates → Magic Link** (the exact navigation label can vary slightly).
3. Keep the template subject short, for example: `Your Rajan Social OTP code`.
4. Set the message body to the following HTML:

```html
<h2>Rajan Social verification</h2>
<p>Enter this 6-digit code in the app:</p>
<h1>{{ .Token }}</h1>
<p>This code is for your sign-in. Do not share it with anyone.</p>
```

5. Save the template. The `{{ .Token }}` variable is required for a numeric email OTP. A template using `{{ .ConfirmationURL }}` sends a confirmation link instead.

## 2. Configure email delivery (SMTP)

Supabase's built-in email sender has strict sending limits and is not intended for production delivery. If Auth logs show HTTP 429 / rate-limit errors, stop repeatedly requesting codes and configure a supported custom SMTP provider in **Authentication → SMTP Settings**.

The project owner should:
- choose a reputable SMTP/email provider and verify the sender domain/address;
- enter the provider's SMTP host, port, username, password, and sender details directly in the Supabase Dashboard;
- keep credentials private and never commit them to source control or share them in chat;
- check the provider's sending limits and domain authentication (SPF/DKIM/DMARC) before testing.

Do not ask a minor to purchase a service or handle billing credentials. A parent/guardian or the adult account owner should manage any paid provider and its secrets.

## 3. Test carefully

1. Wait for any existing Auth rate limit to clear; do not spam the send-code button.
2. In Rajan Social, request one email code for an address you control.
3. Confirm the email contains a six-digit code and no sign-up link.
4. Enter the code in the app and verify that sign-in completes.
5. Check Supabase Auth logs for successful email delivery and absence of 429 errors.

## Troubleshooting

- **Email contains a button/link:** re-check that the Magic Link template body uses `{{ .Token }}`, not `{{ .ConfirmationURL }}`.
- **No email / 429:** check Auth logs and SMTP provider delivery logs; wait for the rate limit window, then test once.
- **Code arrives but verification fails:** confirm the app uses the email OTP verification flow and that the code has not expired or already been used.
- **Network error:** check device connectivity and the Supabase project URL/status; a browser link-opening error is not proof that email OTP verification itself failed.

## Current project status

The app's send-code UI now handles rate-limit and network errors more clearly. GitHub CI checks validate source and exports, but they do not send a real email. Email-template configuration, custom SMTP, and a successful end-to-end email OTP test must be verified separately before calling email sign-in ready.
