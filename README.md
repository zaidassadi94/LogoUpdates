# LogoDeck

An internal tool for a marketing team to generate on-brand **customer logo slides**.

A marketer either **describes** the slide they want in natural language
(_"25 fintech companies in North America"_) or **pastes a list** of customer
names. LogoDeck selects the matching customers from a live roster, lets the user
curate / reorder / preview the logo grid, and exports a **PowerPoint (.pptx)**
slide on a brand template. Logos are fetched automatically from
[logo.dev](https://logo.dev) by company domain — **no logo image files are ever
stored or managed.**

- **Live demo flow:** type _"25 fintech companies in North America"_ → see the
  interpreted filter as editable chips → run it → see the logo grid → drag to
  reorder → export → get a valid `.pptx` that opens in Google Slides and
  PowerPoint.

---

## Core architecture principle

> **The AI never selects customers.**

The LLM's _only_ job is to translate natural language into a **structured
filter** (JSON). The app runs that filter as a deterministic Supabase query.
This keeps selection auditable, hallucination-free, and scalable to tens of
thousands of rows.

- `POST /api/parse-query` → returns a **filter object**, never customer rows.
- `POST /api/customers/query` → takes that filter and runs the actual database
  query.

The distinct values of `region` / `segment` / `industry` / `country` are loaded
from Supabase and given to the model so it maps fuzzy language ("luxury",
"fintech", "Europe") onto values that actually exist.

---

## Stack

| Concern            | Choice                                                        |
| ------------------ | ------------------------------------------------------------- |
| Framework          | **Next.js (App Router, TypeScript)** — deploys to Vercel      |
| Data + Auth        | **Supabase** (Postgres + Auth)                                |
| UI                 | **Tailwind CSS + shadcn/ui**                                  |
| Drag-to-reorder    | **dnd-kit**                                                   |
| PowerPoint export  | **pptxgenjs** (pure JS, Node runtime — _not_ python-pptx)     |
| NL → filter        | **groq-sdk** (`llama-3.3-70b-versatile` by default)           |
| Logos              | **logo.dev** — `https://img.logo.dev/{domain}?token=...`      |

All export/query API routes run on the **Node runtime** (`export const runtime = 'nodejs'`).

---

## Quick start

```bash
# 1. Install
npm install

# 2. Configure env
cp .env.example .env.local        # then fill in the values (see below)

# 3. Create the schema in Supabase
#    Paste supabase/migrations/0001_init.sql into the Supabase SQL Editor and run it.
#    (Or use the Supabase CLI — see "Database" below.)

# 4. Seed ~24 sample customers (real domains) so the app is testable immediately
npm run seed

# 5. Run
npm run dev                       # http://localhost:3000
```

With `AUTH_ENABLED=false` (the default in `.env.example`) the app runs with **no
login**, which is the fastest way to try it locally.

---

## Environment variables

All variables are documented in [`.env.example`](./.env.example).

| Variable                          | Where used     | Notes                                                        |
| --------------------------------- | -------------- | ------------------------------------------------------------ |
| `NEXT_PUBLIC_SUPABASE_URL`        | client+server  | Supabase project URL                                         |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`   | client+server  | Publishable anon key                                         |
| `SUPABASE_SERVICE_ROLE_KEY`       | **server only**| Bypasses RLS for sync + server queries. Never in the client. |
| `GROQ_API_KEY`                    | **server only**| Natural-language → filter                                    |
| `GROQ_MODEL`                      | server (opt.)  | Defaults to `llama-3.3-70b-versatile`                        |
| `NEXT_PUBLIC_LOGODEV_TOKEN`       | client         | **Publishable** logo.dev key — safe in the browser           |
| `ROSTER_CSV_URL`                  | server         | Published Google Sheet CSV                                   |
| `AUTH_ENABLED`                    | server         | `true` enables Google auth + allowlist; `false` for dev      |

> The **only** secret exposed to the browser is the publishable logo.dev token
> (`NEXT_PUBLIC_LOGODEV_TOKEN`) and the Supabase anon key. The service-role key,
> Groq key, and CSV URL stay server-side.

### How to get each key

**Supabase** (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`)

1. Create a project at [supabase.com](https://supabase.com).
2. Go to **Project Settings → API**.
3. Copy the **Project URL**, the **anon** public key, and the **service_role**
   secret key.

**Groq** (`GROQ_API_KEY`)

1. Sign in at [console.groq.com](https://console.groq.com).
2. **API Keys → Create API Key**, copy it.
3. The default model is `llama-3.3-70b-versatile`; confirm the current model
   list at <https://console.groq.com/docs/models> and override `GROQ_MODEL` if
   needed.

**logo.dev** (`NEXT_PUBLIC_LOGODEV_TOKEN`)

1. Sign up at [logo.dev](https://www.logo.dev).
2. In the dashboard, copy your **Publishable** key (starts with `pk_`). This key
   is designed to be used in the browser.

---

## Roster data & sync

The roster lives in an auto-updated **Google Sheet** the team already maintains.
To avoid Google service-account / OAuth complexity, the primary path is a
**published CSV**.

### Publish the sheet as CSV

1. In Google Sheets: **File → Share → Publish to web**.
2. Choose the specific sheet (tab), and format **Comma-separated values (.csv)**.
3. Click **Publish**, copy the URL, and set it as `ROSTER_CSV_URL`.

Expected columns (header row, case-insensitive; extras are preserved):

```
name, domain, industry, segment, region, country, is_active
```

- `domain` is **required** and is the unique key (used for logo.dev).
- Any **extra** columns are mapped into the customer's `metadata` JSON.
- Common aliases are handled automatically (`company`→`name`, `website`→`domain`,
  `vertical`→`industry`, `tier`→`segment`, …).

### Syncing

Open **Sync** in the app (or `POST /api/sync`) and either:

- **Sync from `ROSTER_CSV_URL`**, or
- **Paste / upload a CSV** directly.

The sync **upserts** on `domain`, maps unknown columns into `metadata`, and
**deactivates** (sets `is_active = false`) any customer missing from the latest
pull — it never hard-deletes. The response returns the upserted / deactivated /
skipped counts and a timestamp.

> A Google **service-account live read** (Sheets API) is a possible later
> upgrade if the team wants to skip the "publish to web" step — see the note in
> `src/lib/sync.ts`.

---

## Database

The full schema, indexes, and RLS policies are in
[`supabase/migrations/0001_init.sql`](./supabase/migrations/0001_init.sql).

**Tables:** `customers`, `logo_overrides`, `presets`, `allowlist`.

**RLS:** authenticated users whose email is in `allowlist` can read/write the
working tables (enforced via a `SECURITY DEFINER` `is_allowlisted()` helper).
The **service-role key** (used by all server routes) bypasses RLS for sync and
queries — which is also why the app works with `AUTH_ENABLED=false`.

### Applying the schema

Either paste the migration into the **Supabase SQL Editor** and run it, or use
the Supabase CLI:

```bash
# Option A — hosted project: run the migration SQL in the dashboard SQL editor,
#            then `npm run seed`.

# Option B — Supabase CLI (local or linked):
supabase db reset      # applies supabase/migrations/* then supabase/seed.sql
```

### Seeding

`npm run seed` upserts ~24 real companies (stripe.com, notion.so, figma.com,
ramp.com, airbnb.com, …) spanning NA / EMEA / APAC and Enterprise / SMB / Luxury
segments, so you can immediately try _"25 fintech companies in North America"_ or
_"luxury customers in EMEA"_.

Optionally seed the allowlist too:

```bash
SEED_ALLOWLIST_EMAILS="you@team.com,teammate@team.com" npm run seed
```

---

## Authentication

Auth is **toggleable** via `AUTH_ENABLED`:

- `AUTH_ENABLED=false` → no login (great for local dev). All screens are open.
- `AUTH_ENABLED=true` → **Supabase Auth (Google)**. Middleware redirects
  unauthenticated users to `/login`; after sign-in, the user's email must be in
  the `allowlist` table or they're shown an "access not granted" screen.

**Assumption (by design):** this is an internal tool, so every allowlisted user
is treated as an admin for the Sync and Overrides screens.

### Enabling Google auth in Supabase

1. **Authentication → Providers → Google** → enable, add your Google OAuth
   client ID/secret.
2. Add your site URL + `/auth/callback` to the provider's **Authorized redirect
   URLs** and to Supabase **Authentication → URL Configuration** (both
   `http://localhost:3000` for dev and your Vercel URL for prod).
3. Add allowed emails to the `allowlist` table.

---

## API routes

| Route                              | Method            | Purpose                                                     |
| ---------------------------------- | ----------------- | ----------------------------------------------------------- |
| `/api/parse-query`                 | POST              | NL prompt → **structured filter** (never rows). Groq.       |
| `/api/customers/query`             | POST              | Run a validated filter → matching rows. Deterministic.      |
| `/api/customers/resolve-names`     | POST              | Fuzzy-match pasted names → `{ resolved, unresolved }`.      |
| `/api/customers/search`            | GET               | Typeahead for "add by search".                              |
| `/api/customers/by-domains`        | POST              | Exact rows for a preset's saved domains (order preserved).  |
| `/api/export`                      | POST (Node)       | Server-fetch logos → base64 → build 16:9 `.pptx`.           |
| `/api/overrides`                   | GET/POST/DELETE   | Manage logo overrides.                                       |
| `/api/presets`                     | GET/POST/DELETE   | Save / load / delete presets.                                |
| `/api/sync`                        | GET/POST          | Roster status / admin sync.                                  |

---

## Logos & overrides

- Image URL: `https://img.logo.dev/{domain}?token={NEXT_PUBLIC_LOGODEV_TOKEN}&size=200&format=png`
  (`&greyscale=true` for the mono toggle).
- The app **always checks `logo_overrides` first** and uses `override_url` when
  present (for logos logo.dev returns wrong).
- If a logo fails to load, the grid renders a **neutral tile with the company's
  first initial** — and the `.pptx` export does the same for any logo it can't
  fetch (reported back via an `X-Missing-Logos` header / toast).

Use the **Overrides** screen to pin a correct image per domain, with a live
side-by-side preview of logo.dev vs. the override.

---

## Deploying to Vercel

1. Push this repo to GitHub and **Import** it in Vercel (framework auto-detected
   as Next.js).
2. Add every variable from `.env.example` under **Project → Settings →
   Environment Variables** (Production + Preview). Keep `SUPABASE_SERVICE_ROLE_KEY`,
   `GROQ_API_KEY`, and `ROSTER_CSV_URL` as server-side vars (do **not** prefix
   with `NEXT_PUBLIC_`).
3. Set `AUTH_ENABLED=true` for production, and add the Vercel URL to Supabase's
   Google redirect URLs (see **Authentication** above).
4. Deploy. The export route declares `maxDuration = 60` for image fetching; the
   Node runtime is used automatically.

---

## Project layout

```
src/
  app/
    page.tsx                    Builder (main screen)
    overrides/ sync/ login/     Admin + auth screens
    auth/callback|signout/      OAuth handlers
    api/…                       Route handlers (see table above)
  components/
    builder.tsx                 Orchestrates selection, layout, export
    describe-tab.tsx            NL → filter chips → query
    paste-tab.tsx               Paste names → resolve
    result-grid.tsx             dnd-kit curation grid + live preview
    layout-controls.tsx         Grid / mono / background / padding
    preset-bar.tsx  filter-chips.tsx  add-by-search.tsx  logo-tile.tsx  …
    ui/                         shadcn/ui primitives
  lib/
    supabase/{client,server,admin}.ts
    query.ts                    Deterministic customer query + facets
    filter.ts                   Defensive filter validation
    match.ts                    Fuzzy name/domain matching
    grid.ts                     Grid geometry shared by preview + export
    sync.ts  logo.ts  auth.ts  types.ts
supabase/
  migrations/0001_init.sql      Tables + indexes + RLS
  seed.sql                      Sample roster (Supabase CLI)
scripts/
  seed.ts  seed-data.ts         `npm run seed`
```

---

## Assumptions made (per the build brief)

- **Roster source** is a published-CSV Google Sheet (`ROSTER_CSV_URL`); a
  service-account live read is left as a documented future upgrade.
- **Allowlisted user == admin.** The `allowlist` table only stores emails, so
  any allowlisted user may run Sync and edit Overrides.
- **Fuzzy name resolution** runs in the app (trigram + domain/substring signals)
  and fetches up to 5,000 active candidates; `pg_trgm` is installed in the
  migration so a Postgres-side similarity RPC is a natural upgrade for very large
  rosters.
- **Grid geometry** is shared between the live preview and the export
  (`src/lib/grid.ts`) so what you see matches the generated slide. "Auto" picks a
  near-square arrangement; "Fixed columns" lets you pin the column count.
- **Mono** logos use logo.dev's `greyscale` param; overrides are used as-is.
```
