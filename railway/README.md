# Railway: modular monolith

Production services use the following monorepo configuration.

Create **three services**: PostgreSQL, `api`, and `web`. For the two app services
use this repository with Root Directory `/`, and select Config File
`/railway/api.json` or `/railway/web.json`. The PNPM workspace must be installed
from the root. Use `RAILPACK_NODE_VERSION=24` and `NODE_ENV=production`.

## API variables

Use the Railway PostgreSQL database directly; no four-database initialization is
needed for a fresh deployment:

```dotenv
PORT=8080
DB_HOST=${{Postgres.RAILWAY_PRIVATE_DOMAIN}}
DB_PORT=5432
DB_USERNAME=${{Postgres.PGUSER}}
DB_PASSWORD=${{Postgres.PGPASSWORD}}
DB_DATABASE=${{Postgres.PGDATABASE}}
JWT_ACCESS_SECRET=<unique random secret, at least 32 characters>
JWT_REFRESH_SECRET=<different random secret, at least 32 characters>
WEB_ORIGIN=https://YOUR-WEB-DOMAIN
TRUST_PROXY_HOPS=1
PROFILE_PHOTOS_DIR=/data/profile-photos
```

Replace `Postgres` with the actual PostgreSQL service name if different.
Set secrets in Railway Variables, never in Git or chat. Use least-privilege
PostgreSQL credentials for public production. Trust one proxy only for Railway's
edge topology; do not blindly copy this setting to a different host.

Attach an API persistent volume at `/data` and persist the PostgreSQL volume.
Without it photos disappear on redeploy. Take and test backups of both.
The API healthcheck includes a database query; migrations run at startup with
`synchronize: false`. Use one replica: Socket.IO rooms and throttling are local
to the process; multiple replicas require a shared Redis adapter/storage.

## Web variables

Generate public HTTPS domains for web and api, target port 8080. Web needs:

```dotenv
PORT=8080
NEXT_PUBLIC_API_URL=https://YOUR-API-DOMAIN/api/v1
NEXT_PUBLIC_CHAT_URL=https://YOUR-API-DOMAIN/chat
```

Set these **before building** web; changing NEXT_PUBLIC variables needs a rebuild.
Set API WEB_ORIGIN to the exact web origin, without a trailing slash.
No AUTH_SERVICE_URL, USERS_SERVICE_URL, COMPATIBILITY_SERVICE_URL,
CHAT_SERVICE_URL, or INTERNAL_API_SECRET is needed anymore.
Do not enable sleeping on API if persistent realtime connections are required.

## Release checks

1. Back up any existing databases/uploads; never deploy against old microservice
   databases without following the root README migration procedure.
2. Deploy PostgreSQL, API, then web. Verify green healthchecks and HTTPS.
3. Open `https://YOUR-API-DOMAIN/docs` and exercise login + Authorize.
4. On staging run:

```bash
API_URL=https://YOUR-API-DOMAIN pnpm test:swagger
SMOKE_API_URL=https://YOUR-API-DOMAIN/api/v1 pnpm smoke:full-flow
```

The smoke test derives its Socket.IO URL from the same API origin automatically.
It creates real test data. Confirm two-browser matching/chat and persistent photos
after a redeploy. Set spending limits and usage alerts before leaving it running.
No fixed cost is guaranteed by this configuration.

A course/demo release is not unrestricted public dating-service readiness:
moderation, reporting/blocking, account recovery/deletion, privacy/terms, and a
verified backup/restore procedure are still required before such a launch.

References: [Railway monorepos](https://docs.railway.com/deployments/monorepo),
[config as code](https://docs.railway.com/config-as-code/reference),
[healthchecks](https://docs.railway.com/deployments/healthchecks).
