# Deployment Guide

## Architecture Overview

```
                 +-----------------------+
                 |   Cloudflare Pages    |
                 |   (Next.js Client)    |
                 +-----------+-----------+
                             |
                  NEXT_PUBLIC_API_URL
                             |
                 +-----------v-----------+
                 |       Heroku          |
                 |   (Fastify Server)    |
                 +-----+----------+-----+
                       |          |
              DATABASE_URL    REDIS_URL
                       |          |
               +-------v--+  +---v--------+
               | Heroku   |  | Heroku     |
               | Postgres |  | Key-Value  |
               +----------+  | (Redis)    |
                              +------------+
```

---

## Part 1: Server on Heroku

### Prerequisites

- [Heroku CLI](https://devcenter.heroku.com/articles/heroku-cli) installed
- A Heroku account with billing enabled (for add-ons)

### 1.1 Create the Heroku App

```bash
heroku create vibe-kanban-api
```

### 1.2 Provision Add-ons

**PostgreSQL:**

```bash
heroku addons:create heroku-postgresql:essential-0 --app vibe-kanban-api
```

This automatically sets the `DATABASE_URL` config var.

**Redis (Key-Value Store):**

```bash
heroku addons:create heroku-redis:mini --app vibe-kanban-api
```

This automatically sets the `REDIS_URL` config var.

> **Note:** Heroku Postgres and Redis URLs include SSL parameters. The `pg` driver handles this automatically via `DATABASE_URL`. If you run into SSL issues, you may need to set `PGSSLMODE=no-verify` or configure the pg Pool with `ssl: { rejectUnauthorized: false }`.

### 1.3 Set Environment Variables

```bash
heroku config:set \
  JWT_SECRET="$(openssl rand -base64 32)" \
  JWT_EXPIRES_IN="12h" \
  NODE_ENV="production" \
  CORS_ORIGIN="https://your-client-domain.pages.dev" \
  TASK_CLAIM_LOCK_TTL_MS="5000" \
  TASK_CLAIM_LOCK_WAIT_MS="1500" \
  LOG_LEVEL="info" \
  --app vibe-kanban-api
```

Replace `https://your-client-domain.pages.dev` with your actual Cloudflare Pages URL once deployed.

> `PORT` is set automatically by Heroku. Do **not** set it manually.

> `DATABASE_URL` and `REDIS_URL` are set automatically by the add-ons.

### 1.4 Add the Procfile

Create a `Procfile` in the **server** directory:

```
web: node dist/server.js
release: node --import tsx src/db/migrate.ts && node --import tsx src/db/seed-runner.ts
```

- **web**: Starts the Fastify server from compiled output.
- **release**: Runs database migrations and seeds on every deploy (before the web dyno starts).

### 1.5 Configure Heroku for a Monorepo Subdirectory

Since the server lives in the `server/` subdirectory, use the [Heroku Multi-Procfile](https://elements.heroku.com/buildpacks/heroku/heroku-buildpack-multi-procfile) buildpack or deploy from the subdirectory.

**Option A: Subdir buildpack (recommended)**

```bash
heroku buildpacks:clear --app vibe-kanban-api
heroku buildpacks:add https://github.com/timanovsky/subdir-heroku-buildpack --app vibe-kanban-api
heroku buildpacks:add heroku/nodejs --app vibe-kanban-api

heroku config:set PROJECT_PATH=server --app vibe-kanban-api
```

**Option B: Deploy from a subtree**

```bash
git subtree push --prefix server heroku main
```

### 1.6 Build Configuration

Add an `engines` field and `heroku-postbuild` script to `server/package.json`:

```json
{
  "engines": {
    "node": "22.x"
  },
  "scripts": {
    "heroku-postbuild": "npm run build"
  }
}
```

Heroku will:
1. Install dependencies (`npm install`)
2. Run `heroku-postbuild` (compiles TypeScript to `dist/`)
3. Run the `release` command (migrations + seeds)
4. Start the `web` process

### 1.7 Deploy

```bash
git push heroku main
```

Or with subtree:

```bash
git subtree push --prefix server heroku main
```

### 1.8 Verify

```bash
heroku logs --tail --app vibe-kanban-api

# Test the health endpoint
curl https://vibe-kanban-api-<hash>.herokuapp.com/api/health
```

### 1.9 Heroku Environment Variables Summary

| Variable                | Source             | Required |
| ----------------------- | ------------------ | -------- |
| `DATABASE_URL`          | Auto (Postgres)    | Yes      |
| `REDIS_URL`             | Auto (Redis)       | Yes      |
| `PORT`                  | Auto (Heroku)      | Yes      |
| `JWT_SECRET`            | Manual             | Yes      |
| `JWT_EXPIRES_IN`        | Manual             | No       |
| `NODE_ENV`              | Manual             | Yes      |
| `CORS_ORIGIN`           | Manual             | Yes      |
| `TASK_CLAIM_LOCK_TTL_MS`| Manual             | No       |
| `TASK_CLAIM_LOCK_WAIT_MS`| Manual            | No       |
| `LOG_LEVEL`             | Manual             | No       |
| `SEED_RESET_DEMO`       | Manual             | No       |

---

## Part 2: Client on Cloudflare Pages

The client uses Next.js with `@opennextjs/cloudflare` for Cloudflare Workers/Pages deployment.

### Prerequisites

- A [Cloudflare](https://dash.cloudflare.com/) account
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/install-and-update/) installed (`npm install -g wrangler`)
- Logged in: `wrangler login`

### 2.1 Create KV Namespace and D1 Database

The OpenNext adapter uses Cloudflare KV for caching and D1 for internal metadata.

```bash
# Create KV namespace for Next.js cache
wrangler kv namespace create NEXT_CACHE_WORKERS_KV
# Note the ID returned, e.g., "abc123..."

# Create D1 database
wrangler d1 create vibe-kanban
# Note the database_id returned, e.g., "def456..."
```

### 2.2 Update wrangler.jsonc

Edit `client/wrangler.jsonc` with the real IDs from step 2.1:

```jsonc
{
  "name": "vibe-kanban-client",
  "main": ".open-next/worker.js",
  "compatibility_date": "2024-12-01",
  "compatibility_flags": ["nodejs_compat"],
  "assets": {
    "directory": ".open-next/assets",
    "binding": "ASSETS"
  },
  "kv_namespaces": [
    {
      "binding": "NEXT_CACHE_WORKERS_KV",
      "id": "<YOUR_KV_NAMESPACE_ID>"
    }
  ],
  "d1_databases": [
    {
      "binding": "DB",
      "database_id": "<YOUR_D1_DATABASE_ID>",
      "database_name": "vibe-kanban"
    }
  ],
  "vars": {
    "NEXT_PUBLIC_API_URL": "https://vibe-kanban-api-<hash>.herokuapp.com"
  }
}
```

### 2.3 Set the API URL

The client needs to know where the API is. Set `NEXT_PUBLIC_API_URL` to your Heroku server URL.

**In `wrangler.jsonc`** (see above) add the `vars` block, or set it as a Cloudflare Pages environment variable in the dashboard.

Since `NEXT_PUBLIC_*` variables are inlined at **build time** by Next.js, you must also pass it during the build:

```bash
cd client
NEXT_PUBLIC_API_URL=https://vibe-kanban-api-<hash>.herokuapp.com npm run build
```

### 2.4 Build and Deploy

```bash
cd client

# Install dependencies
npm install

# Build the Next.js app with the API URL baked in
NEXT_PUBLIC_API_URL=https://vibe-kanban-api-<hash>.herokuapp.com npx opennextjs-cloudflare build

# Deploy to Cloudflare
wrangler deploy
```

### 2.5 Alternative: Cloudflare Pages Dashboard (Git Integration)

You can also connect your Git repo directly from the Cloudflare dashboard:

1. Go to **Cloudflare Dashboard > Workers & Pages > Create > Pages**
2. Connect your GitHub/GitLab repository
3. Configure the build:
   - **Root directory**: `client`
   - **Build command**: `npx opennextjs-cloudflare build`
   - **Build output directory**: `.open-next`
4. Add environment variable:
   - `NEXT_PUBLIC_API_URL` = `https://vibe-kanban-api-<hash>.herokuapp.com`
5. Deploy

Each push to `main` will trigger automatic deployments.

### 2.6 Custom Domain (Optional)

```bash
# Via Wrangler
wrangler pages project update vibe-kanban-client --custom-domain your-domain.com
```

Or configure in the Cloudflare Dashboard under **Workers & Pages > your project > Custom Domains**.

### 2.7 Cloudflare Environment Variables Summary

| Variable               | Where to Set                | Required |
| ---------------------- | --------------------------- | -------- |
| `NEXT_PUBLIC_API_URL`  | Build env / wrangler vars   | Yes      |
| KV Namespace ID        | `wrangler.jsonc`            | Yes      |
| D1 Database ID         | `wrangler.jsonc`            | Yes      |

---

## Part 3: Post-Deployment Checklist

### CORS Configuration

Once you know your Cloudflare Pages URL (e.g., `https://vibe-kanban-client.pages.dev`), update the Heroku server:

```bash
heroku config:set CORS_ORIGIN="https://vibe-kanban-client.pages.dev" --app vibe-kanban-api
```

If you also have a custom domain:

```bash
heroku config:set CORS_ORIGIN="https://your-domain.com,https://vibe-kanban-client.pages.dev" --app vibe-kanban-api
```

### Verify End-to-End

1. **Server health:**
   ```bash
   curl https://vibe-kanban-api-<hash>.herokuapp.com/api/health
   ```

2. **API docs:**
   Visit `https://vibe-kanban-api-<hash>.herokuapp.com/docs`

3. **Client loads:**
   Visit your Cloudflare Pages URL and confirm it loads and can register/login.

4. **Auth flow:**
   Register a user, login, create a project, and verify tasks CRUD works.

### SSL / HTTPS

- Heroku provides automatic SSL on `*.herokuapp.com` domains.
- Cloudflare Pages provides automatic SSL on `*.pages.dev` and custom domains.
- No additional SSL configuration is needed.

---

## Troubleshooting

### Heroku: "Application error" on startup

```bash
heroku logs --tail --app vibe-kanban-api
```

Common causes:
- Missing `JWT_SECRET` (must be at least 8 characters)
- Database not provisioned yet (wait for `heroku pg:wait`)
- Build failed — check that `tsc` compiles without errors locally first

### Heroku: Database SSL errors

If you see `SELF_SIGNED_CERT_IN_CHAIN` errors, the `pg` driver needs SSL configured. Add this env var:

```bash
heroku config:set PGSSLMODE=no-verify --app vibe-kanban-api
```

Or update the Kysely/pg pool configuration to accept self-signed certs:

```ts
new pg.Pool({
  connectionString: DATABASE_URL,
  ssl: { rejectUnauthorized: false }
})
```

### Cloudflare: Client shows "Failed to fetch" or CORS errors

- Confirm `CORS_ORIGIN` on Heroku matches the exact Cloudflare Pages origin (no trailing slash).
- Confirm `NEXT_PUBLIC_API_URL` was set at **build time** (not just runtime) — rebuild if changed.

### Cloudflare: KV / D1 binding errors

- Ensure `wrangler.jsonc` has real IDs (not `PLACEHOLDER_*`).
- Run `wrangler kv namespace list` and `wrangler d1 list` to verify resources exist.

### Redis connection refused on Heroku

- Heroku Redis may require TLS. Check if `REDIS_URL` starts with `rediss://` (note the double `s`).
- The `ioredis` driver supports TLS URLs natively, but you may need to pass `tls: { rejectUnauthorized: false }` in production.
