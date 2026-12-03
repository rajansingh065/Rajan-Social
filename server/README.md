# Rajan Social API — foundation only

This folder is the first isolated backend scaffold. It does not replace Supabase yet and it is not a production-ready social backend.

## Included

- Fastify HTTP server with security headers and a request rate limit.
- Strict environment validation.
- PostgreSQL connection pool.
- `GET /health` liveness route.
- `GET /ready` readiness route that checks PostgreSQL.
- Browser CORS is restricted to explicitly configured origins.

## Not implemented yet

- User registration, login, email/phone verification, sessions or token signing.
- User/profile/posts/chat endpoints.
- Authorization policies and role checks.
- Media uploads, private media access, realtime, background jobs or push.
- Database migrations, data export/import or production deployment.

Do not connect the mobile app to this server until authentication, authorization, migrations, tests and deployment are complete. Existing Supabase remains the live backend for now.

## Local development

Requires Node.js 22+ and a PostgreSQL database you control.

1. Copy `.env.example` to `.env` and set a local `DATABASE_URL`.
2. Run `npm install`.
3. Run `npm run dev`.
4. Check `GET http://127.0.0.1:4100/health` and `GET http://127.0.0.1:4100/ready`.

Never commit `.env`, database passwords, signing keys or administrator credentials. A local development server on a phone is not a reliable 24/7 production host.
