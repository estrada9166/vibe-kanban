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
heroku create agentic-manager-api
```

### 1.2 Provision Add-ons

**PostgreSQL:**

```bash
heroku addons:create heroku-postgresql:essential-0 --app agentic-manager-api
```

This automatically sets the `DATABASE_URL` config var.

**Redis (Key-Value Store):**

```bash
heroku addons:create heroku-redis:mini --app agentic-manager-api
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
  --app agentic-manager-api
```

Replace `https://your-client-domain.pages.dev` with your actual Cloudflare Pages URL once deployed.

> `PORT` is set automatically by Heroku. Do **not** set it manually.

> `DATABASE_URL` and `REDIS_URL` are set automatically by the add-ons.

### 1.4 Add the Procfile

Create a `Procfile` in the **server** directory:

```
web: node dist/server.js
release: node dist/db/migrate.js && node dist/db/seed-runner.js
```

- **web**: Starts the Fastify server from compiled output.
- **release**: Runs database migrations and seeds from compiled output on every deploy (before the web dyno starts).

> `tsx` is a devDependency and gets pruned before the release phase. Always use the compiled `dist/` files here.

### 1.5 Configure Heroku for the Monorepo Subdirectory

Since the server lives in the `server/` subdirectory, you need buildpacks that handle the monorepo layout. This configuration is required regardless of which deployment method you choose.

```bash
heroku buildpacks:clear --app agentic-manager-api
heroku buildpacks:add https://github.com/timanovsky/subdir-heroku-buildpack --app agentic-manager-api
heroku buildpacks:add heroku/nodejs --app agentic-manager-api

heroku config:set PROJECT_PATH=server --app agentic-manager-api
```

The subdir buildpack copies `server/` to the build root so the Node.js buildpack can install and build from there.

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

### 1.7 Deploy via GitHub Integration (Recommended)

GitHub integration gives you automatic deploys on every push to `main` and deploy previews for PRs — no need to manage a separate `heroku` git remote.

#### 1.7.1 Connect the Repository

1. Go to the [Heroku Dashboard](https://dashboard.heroku.com/) and open your `agentic-manager-api` app
2. Navigate to the **Deploy** tab
3. Under **Deployment method**, select **GitHub**
4. Authenticate with GitHub if prompted
5. Search for your repository (e.g., `your-org/agentic-manager`) and click **Connect**

#### 1.7.2 Enable Automatic Deploys

1. Under **Automatic deploys**, select the `main` branch
2. (Optional) Check **Wait for CI to pass before deploy** if you have CI configured
3. Click **Enable Automatic Deploys**

Every push to `main` will now trigger a build and deploy automatically.

#### 1.7.3 Trigger a Manual Deploy

For the initial deploy or to deploy a specific branch on demand:

1. Under **Manual deploy**, select the branch
2. Click **Deploy Branch**
3. Watch the build log in the Activity tab

#### 1.7.4 Review Apps (Optional)

Enable Review Apps to get a temporary deploy for each pull request:

1. Go to the **Deploy** tab and click **Enable Review Apps**
2. Check **Create new review apps for new pull requests automatically** (optional)
3. Configure an `app.json` in the repo root for review app settings:

```json
{
  "name": "agentic-manager-api",
  "buildpacks": [
    { "url": "https://github.com/timanovsky/subdir-heroku-buildpack" },
    { "url": "heroku/nodejs" }
  ],
  "env": {
    "PROJECT_PATH": { "value": "server" },
    "NODE_ENV": { "value": "production" },
    "JWT_SECRET": { "generator": "secret" },
    "JWT_EXPIRES_IN": { "value": "12h" },
    "CORS_ORIGIN": { "value": "*" },
    "LOG_LEVEL": { "value": "info" }
  },
  "addons": [
    { "plan": "heroku-postgresql:essential-0" },
    { "plan": "heroku-redis:mini" }
  ],
  "formation": {
    "web": { "quantity": 1, "size": "basic" }
  }
}
```

Each PR will get its own app with a fresh database and Redis instance.

### 1.8 Alternative: Deploy via CLI

If you prefer deploying from the command line instead of GitHub integration:

```bash
# Push to the Heroku git remote
git push heroku main

# Or deploy only the server subtree
git subtree push --prefix server heroku main
```

### 1.9 Verify

```bash
heroku logs --tail --app agentic-manager-api

# Test the health endpoint
curl https://agentic-manager-api-<hash>.herokuapp.com/api/health
```

### 1.10 Heroku Environment Variables Summary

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
| `PROJECT_PATH`          | Manual             | Yes      |
| `SEED_RESET_DEMO`       | Manual             | No       |

---

## Part 2: Client on Cloudflare Pages

Cloudflare Pages hosts **only the Next.js client**. All backend services (API, Postgres, Redis) run on Heroku (see Part 1). The client communicates with the Heroku API via `NEXT_PUBLIC_API_URL`.

The client uses `@opennextjs/cloudflare` to run Next.js on the Cloudflare Workers runtime.

### Prerequisites

- A [Cloudflare](https://dash.cloudflare.com/) account

### 2.1 Deploy via Cloudflare Pages Dashboard (Recommended)

Connect your Git repo for automatic deploys on every push to `main`.

#### 2.1.1 Connect the Repository

1. Go to **Cloudflare Dashboard > Workers & Pages > Create > Pages**
2. Connect your GitHub/GitLab repository
3. Authenticate with GitHub if prompted

#### 2.1.2 Configure the Build

| Setting                  | Value                              |
| ------------------------ | ---------------------------------- |
| **Root directory**       | `client`                           |
| **Build command**        | `npx opennextjs-cloudflare build`  |
| **Build output directory** | `.open-next`                     |

#### 2.1.3 Set Environment Variables

Add the following environment variable in the Cloudflare Pages settings (**Settings > Environment Variables**):

| Variable              | Value                                              |
| --------------------- | -------------------------------------------------- |
| `NEXT_PUBLIC_API_URL` | `https://agentic-manager-api-<hash>.herokuapp.com`     |

> Since `NEXT_PUBLIC_*` variables are inlined at **build time** by Next.js, changing this value requires a redeploy.

#### 2.1.4 Deploy

Click **Save and Deploy**. Each subsequent push to `main` will trigger automatic deployments.

### 2.2 Custom Domain (Optional)

Configure in the Cloudflare Dashboard under **Workers & Pages > your project > Custom Domains**.

### 2.3 Alternative: Deploy via Wrangler CLI

If you prefer deploying from the command line:

1. Install [Wrangler](https://developers.cloudflare.com/workers/wrangler/install-and-update/): `npm install -g wrangler`
2. Login: `wrangler login`
3. Build and deploy:

```bash
cd client
npm install
NEXT_PUBLIC_API_URL=https://agentic-manager-api-<hash>.herokuapp.com npx opennextjs-cloudflare build
wrangler deploy
```

### 2.4 Cloudflare Environment Variables Summary

| Variable              | Where to Set                          | Required |
| --------------------- | ------------------------------------- | -------- |
| `NEXT_PUBLIC_API_URL` | Pages settings / wrangler vars        | Yes      |

---

## Part 3: Post-Deployment Checklist

### CORS Configuration

Once you know your Cloudflare Pages URL (e.g., `https://agentic-manager-client.pages.dev`), update the Heroku server:

```bash
heroku config:set CORS_ORIGIN="https://agentic-manager-client.pages.dev" --app agentic-manager-api
```

If you also have a custom domain:

```bash
heroku config:set CORS_ORIGIN="https://your-domain.com,https://agentic-manager-client.pages.dev" --app agentic-manager-api
```

### Verify End-to-End

1. **Server health:**
   ```bash
   curl https://agentic-manager-api-<hash>.herokuapp.com/api/health
   ```

2. **API docs:**
   Visit `https://agentic-manager-api-<hash>.herokuapp.com/docs`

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
heroku logs --tail --app agentic-manager-api
```

Common causes:
- Missing `JWT_SECRET` (must be at least 8 characters)
- Database not provisioned yet (wait for `heroku pg:wait`)
- Build failed — check that `tsc` compiles without errors locally first

### Heroku: Database SSL errors

If you see `SELF_SIGNED_CERT_IN_CHAIN` errors, the `pg` driver needs SSL configured. Add this env var:

```bash
heroku config:set PGSSLMODE=no-verify --app agentic-manager-api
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

### Redis connection refused on Heroku

- Heroku Redis may require TLS. Check if `REDIS_URL` starts with `rediss://` (note the double `s`).
- The `ioredis` driver supports TLS URLs natively, but you may need to pass `tls: { rejectUnauthorized: false }` in production.
