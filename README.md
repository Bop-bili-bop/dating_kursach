# AstroDate

Astrology-first dating app: **Next.js frontend + one modular NestJS API + PostgreSQL**.

[Open AstroDate on Railway](https://web-production-9dc998de.up.railway.app/login) · [Web client and design assets](apps/web/README.md)

## Architecture

- `apps/web` — Next.js/React UI on port 3000.
- `apps/api` — REST API, Swagger, photo uploads, and Socket.IO on port 3001.
- API feature modules: `auth`, `profiles`, `matching`, `chat`, `health`.
- One TypeORM connection and one database (`dating_app` locally). Modules use
  exported Nest providers instead of internal HTTP calls or shared service secrets.

API paths stay at `/api/v1/...`; Socket.IO namespace is `/chat` on the same server.

## Run locally

Requires Node.js 24, pinned PNPM, and Docker Desktop.

```bash
pnpm install
pnpm setup:local
pnpm dev:full
```

- App: http://localhost:3000
- Swagger: http://localhost:3001/docs
- OpenAPI: http://localhost:3001/docs-json
- API + database health: http://localhost:3001/api/v1/health

One Ctrl+C stops API and web; PostgreSQL stays available. Stop PostgreSQL with
`pnpm infra:down` (keeps its data volume). Diagnose with `pnpm dev:doctor`.

To start manually: `pnpm infra:up`, then `pnpm dev:backend` in one terminal
and `pnpm --filter web dev` in another. Do not also run `dev:full`.
TypeORM migrations run on API startup; `synchronize` remains disabled.

`setup:local` is for local defaults, not production. It writes ignored API/web
.env files, preserves existing JWT secrets, and points uploads at legacy photo
storage when that exists. Secrets are not printed. Rerun it when upgrading from
microservices so the frontend chat URL changes from port 3005 to 3001.

## Existing microservice data

The new database does not overwrite the four old databases. Before testing with
new accounts, migrate old accounts/profiles/matches/messages if you need them:

1. Stop all old backend services and back up their databases and photo directory.
2. Run `pnpm setup:local` and `pnpm dev:full` once to create `dating_app` and
   apply migrations. Do not register new users in the new database yet.
3. In another terminal run `pnpm db:import-legacy`.

Import reads `dating_auth`, `dating_users`, `dating_compatibility`, and
`dating_chat` on the configured PostgreSQL host, then copies rows into the new
empty database in one transaction. IDs, password hashes, token hashes, birth dates,
photos URLs, and timestamps are preserved. It refuses nonempty targets and never
changes source databases. Set `LEGACY_AUTH_DATABASE`, `LEGACY_USERS_DATABASE`,
`LEGACY_COMPATIBILITY_DATABASE`, `LEGACY_CHAT_DATABASE` to override source names.
Legacy services must stay stopped during import for a consistent cross-database
snapshot. The import is for course-sized data, not a large online migration.

If the new database already contains accounts, use `pnpm db:import-legacy --merge`
to add legacy records without deleting or updating anything. Any ID/email/unique
conflict aborts and rolls back the entire import; resolve conflicts explicitly
instead of silently overwriting either version.

Photo binaries are not in PostgreSQL. Keep the legacy directory or copy its files
and point `PROFILE_PHOTOS_DIR` at that location. Do not delete the old directories
or Docker volume until you have verified the imported accounts and photos.

## Verification

```bash
pnpm build
pnpm lint
pnpm check-types
pnpm test:auth-refresh
pnpm test:astrology
pnpm test:legacy-import
pnpm test:swagger
pnpm smoke:full-flow
```

Smoke tests create real test accounts, profiles, uploaded photos, a mutual match,
and a persisted realtime message. For the full manual flow, use two browser
sessions, complete profiles/photos, and like each other. Chat requires a match.

The legacy-import test needs local PostgreSQL with CREATE DATABASE permission.
It creates isolated temporary fixture databases, tests preservation/refusal/rollback,
then removes only those test databases; existing app databases are not modified.

`pnpm test:api-security` checks CORS and deliberately consumes the login rate
limit; run it on a fresh test API, not while someone is trying to log in.

In Swagger, register/login and copy `tokens.accessToken` into **Authorize**
without a Bearer prefix. Profile photos use the multipart `photo` field.

## Hosting

[Railway setup](railway/README.md): only **web + api + PostgreSQL**, not six
application services. Deployment still requires a Railway account and an approved
budget; these files do not mean a deployment has happened.

The current astrology engine uses ten planetary placements at 12:00 UTC from the
birth date plus symbolic numerology. It does not calculate birth-time/location
ascendant or houses and does not represent a scientifically validated predictor.
No coordinate-based distance filtering, Kafka, or AI is claimed as implemented.
Public-launch needs such as moderation, reporting/blocking, account recovery,
account deletion, privacy policies, and tested backups remain separate work.
