# Uniwave Logistics 2.0 — Production Deployment & Cutover Checklist

> **Security Notice:** This document lists environment variable **names only**. Never commit real credentials, tokens, or API keys to Git. Configure all secret values exclusively in the Render and Vercel dashboards.

---

## 1. Backend Deployment — Render (`uniwave-logistics-server/`)

### Build & Start Configuration
| Setting | Value |
|---|---|
| **Root Directory** | `uniwave-logistics-server` |
| **Runtime** | Python 3.12+ |
| **Build Command** | `pip install --upgrade pip && pip install -e .` |
| **Pre-Deploy Command** | `alembic upgrade head && app-seed` |
| **Start Command** | `uvicorn main:app --host 0.0.0.0 --port $PORT` |
| **Health Check Path** | `/health` |

### Required & Optional Environment Variables (Render)
| Variable Name | Required | Purpose / Notes |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL async connection string (`postgresql+asyncpg://...`) |
| `ENVIRONMENT` | Yes | Set to `production` |
| `DOCS_ENABLED` | Yes | Set to `false` in production to disable public `/docs` & `/openapi.json` |
| `JWT_SECRET_KEY` | Yes | High-entropy 256-bit secret for signing JWTs |
| `JWT_ALGORITHM` | No | Default `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | No | Default `30` |
| `REFRESH_TOKEN_EXPIRE_DAYS` | No | Default `7` |
| `CORS_ALLOWED_ORIGINS` | Yes | Comma-separated origins: `https://www.uniwave-logistics.com,https://uniwave-logistics.com` |
| `SMTP_HOST` | Yes | Transactional SMTP server host |
| `SMTP_PORT` | Yes | Transactional SMTP port (e.g. `587`) |
| `SMTP_USER` | Yes | SMTP username |
| `SMTP_PASSWORD` | Yes | SMTP password / app password |
| `SMTP_FROM_EMAIL` | Yes | Verified sender email address |
| `CLOUDINARY_CLOUD_NAME` | Yes | Cloudinary cloud name for Admin blog image uploads |
| `CLOUDINARY_API_KEY` | Yes | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Yes | Cloudinary API secret |
| `GEMINI_API_KEY` | Optional | Google Gemini API key for Laboon AI Command Bridge (graceful keyword fallback activates if omitted) |
| `GEMINI_MODEL` | Optional | Default `gemini-2.5-flash` |
| `SEED_ADMIN_EMAIL` | Bootstrap only | Initial Admin email seeded by `app-seed` (remove or keep idempotent after bootstrap) |
| `SEED_ADMIN_PASSWORD` | Bootstrap only | Initial Admin password seeded by `app-seed` (rotate immediately after first login) |

### Render Free / Starter Keep-Alive Cron
To eliminate cold-start latency on Render Free/Starter instances, configure an external uptime monitor (e.g. **cron-job.org** or **UptimeRobot**):
- **Method & URL:** `GET https://<your-render-service>.onrender.com/ping`
- **Schedule:** Every **12 minutes** (`*/12 * * * *`)
- **Expected Response:** `200 OK` (`{"status":"awake",...}`)

---

## 2. Frontend Deployment — Vercel (`uniwave-web/`)

### Project Settings
| Setting | Value |
|---|---|
| **Framework Preset** | Next.js (App Router) |
| **Root Directory** | `uniwave-web` |
| **Node.js Version** | 20.x |
| **Build Command** | `npm run build` |
| **Install Command** | `npm ci` |

### Required & Optional Environment Variables (Vercel)
| Variable Name | Required | Scope | Purpose / Notes |
|---|---|---|---|
| `BACKEND_API_URL` | Yes | Server-only | Full origin of Render FastAPI service (e.g. `https://<service>.onrender.com`), no trailing slash |
| `NEXT_PUBLIC_SITE_URL` | Yes | Public | Canonical frontend URL (`https://www.uniwave-logistics.com`) for SEO canonicals, hreflang, sitemap, and OpenGraph |
| `REVALIDATION_SECRET` | Yes | Server-only | Shared high-entropy secret protecting `POST /api/revalidate` for Admin Blog ISR purges |
| `LOCATIONIQ_API_KEY` | Optional | Server-only | Rotated LocationIQ key for `/api/geocode` domestic address autocomplete (never expose as `NEXT_PUBLIC_*`) |

### DNS & Domains
- Bind primary domain `www.uniwave-logistics.com` to Vercel production branch.
- Redirect apex `uniwave-logistics.com` → `https://www.uniwave-logistics.com` (308/301).

---

## 3. Pre-Cutover Security Checklist
- [ ] Confirm legacy exposed LocationIQ key (removed in Phase 0) has been rotated/revoked in the LocationIQ dashboard.
- [ ] Confirm `ENVIRONMENT=production` and `DOCS_ENABLED=false` on Render.
- [ ] Confirm `CORS_ALLOWED_ORIGINS` on Render contains both `https://www.uniwave-logistics.com` and `https://uniwave-logistics.com` (no wildcard `*`).
- [ ] Confirm `alembic upgrade head && app-seed` succeeds cleanly against production PostgreSQL (Migrations `007` and `008` applied; 10 Logistics Hubs, 3 Ocean Containers `CONT_20DC`/`CONT_40DC`/`CONT_40HC`, and 11 International Rate Cards seeded).
- [ ] Confirm Admin password has been rotated from any bootstrap default.

---

## 4. Post-Cutover Verification Matrix

### SEO & 301 Redirects
- [ ] `GET /index.html` → `301` → `/vi`
- [ ] `GET /en/tracking-shipment?code=TEST` → `301` → `/en/tracking?code=TEST`
- [ ] `GET /en/price-check` → `301` → `/en/quote`
- [ ] `GET /en/authentication` → `301` → `/en/auth`
- [ ] `GET /reset-password?token=SAMPLE` preserves `?token=SAMPLE`
- [ ] `GET /image/license/VLA.pdf` serves or redirects cleanly to `VLA.pdf`
- [ ] `GET /sitemap.xml` and `GET /robots.txt` return `200 OK`

### Public 3D & Laboon AI Command Bridge
- [ ] Homepage (`/vi` and `/en`): Hero 3D Global Corridors Globe renders cleanly with real Natural Earth coastlines, zero Drei `<Html>` overlays, and 60fps interaction.
- [ ] Homepage 350vh Industrial Scrollytelling transitions smoothly across all 4 chapters (`01` → `04`) with studio-lit CAD lighting.
- [ ] Laboon AI FAB opens drawer, responds to Vietnamese & English queries, and executes `FOCUS_CORRIDOR`, `PREFILL_QUOTE` (hydrating `/quote` automatically), and `LOAD_TRACKING`.
- [ ] `/quote` & `/en/quote`: 3D Container Visualizer renders packed SKUs inside `CONT_20DC`/`CONT_40DC`/`CONT_40HC` and domestic trucks, updates volume/weight telemetry bars, switches containers live, and submits Official Quote requests.
- [ ] `/tracking` & `/en/tracking`: Guest lookup masks receiver PII (`***` / `****`) and renders 3D Route Globe for hub-assigned orders (or 2D editorial milestone view for legacy domestic orders); signed-in owner/Admin sees unmasked PII.

### Native Admin Panel v2 (`/admin`)
- [ ] Unauthenticated visit to `/admin` redirects cleanly to `/vi/auth` (or refreshes expired access token transparently via `/api/session/refresh-redirect`).
- [ ] Light / Dark / System theme toggle works strictly inside `/admin` and does NOT alter the public Obsidian `#07090D` theme.
- [ ] Admin Orders (`/admin/orders/new` & `/admin/orders/[id]`): create/update order with Service Mode, Origin Hub, Destination Hub, Carrier Name, and Checkpoint Hub; verify order renders on `/en/tracking?code=<ORDER_CODE>`.
- [ ] Admin Blogs (`/admin/blogs`): upload cover image, publish post, and verify public `/vi/blog` updates via ISR revalidation.
- [ ] Admin Vehicles & Pricing (`/admin/vehicles` & `/admin/pricing`): verify CRUD persistence and live parity on `/quote`.
