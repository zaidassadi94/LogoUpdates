-- ============================================================================
-- LogoDeck schema: customers roster, logo overrides, saved presets, allowlist.
-- Includes RLS so authenticated + allowlisted users can read/write, while the
-- service-role key (server routes only) bypasses RLS for sync and privileged
-- queries.
-- ============================================================================

create extension if not exists pgcrypto;   -- gen_random_uuid()
create extension if not exists pg_trgm;     -- trigram search / similarity

-- ---------------------------------------------------------------------------
-- customers: the roster, synced from the team's auto-updated sheet.
-- ---------------------------------------------------------------------------
create table if not exists public.customers (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  domain      text unique not null,
  industry    text,
  segment     text,
  region      text,
  country     text,
  is_active   boolean not null default true,
  metadata    jsonb,
  synced_at   timestamptz not null default now()
);

create index if not exists customers_region_idx    on public.customers (region);
create index if not exists customers_segment_idx   on public.customers (segment);
create index if not exists customers_industry_idx  on public.customers (industry);
create index if not exists customers_country_idx   on public.customers (country);
create index if not exists customers_active_idx    on public.customers (is_active);
create index if not exists customers_name_trgm_idx on public.customers using gin (name gin_trgm_ops);

-- ---------------------------------------------------------------------------
-- logo_overrides: pin a correct image when logo.dev returns the wrong logo.
-- ---------------------------------------------------------------------------
create table if not exists public.logo_overrides (
  domain       text primary key,
  override_url text not null,
  note         text
);

-- ---------------------------------------------------------------------------
-- presets: saved slide definitions so a teammate can regenerate later against
-- fresh roster data.
-- ---------------------------------------------------------------------------
create table if not exists public.presets (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  created_by      text,
  filter          jsonb,          -- structured filter, if built via Describe-it
  manual_domains  text[],         -- if built from pasted names
  ordered_domains text[],         -- final curation order
  layout          jsonb,          -- grid dims, mono/color, background, padding
  created_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- allowlist: who may use the tool.
-- ---------------------------------------------------------------------------
create table if not exists public.allowlist (
  email text primary key
);

-- ============================================================================
-- Row Level Security
-- ============================================================================

-- Helper: is the current JWT's email present in the allowlist?
-- SECURITY DEFINER so it can read allowlist regardless of that table's RLS.
create or replace function public.is_allowlisted()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.allowlist a
    where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

alter table public.customers      enable row level security;
alter table public.logo_overrides enable row level security;
alter table public.presets        enable row level security;
alter table public.allowlist      enable row level security;

-- Authenticated + allowlisted users may read/write the working tables.
drop policy if exists "allowlisted read/write customers" on public.customers;
create policy "allowlisted read/write customers"
  on public.customers for all
  to authenticated
  using (public.is_allowlisted())
  with check (public.is_allowlisted());

drop policy if exists "allowlisted read/write overrides" on public.logo_overrides;
create policy "allowlisted read/write overrides"
  on public.logo_overrides for all
  to authenticated
  using (public.is_allowlisted())
  with check (public.is_allowlisted());

drop policy if exists "allowlisted read/write presets" on public.presets;
create policy "allowlisted read/write presets"
  on public.presets for all
  to authenticated
  using (public.is_allowlisted())
  with check (public.is_allowlisted());

-- Allowlist itself: a user may see their own row. Managing the allowlist
-- (insert/update/delete) is left to the service role, which bypasses RLS.
drop policy if exists "see own allowlist row" on public.allowlist;
create policy "see own allowlist row"
  on public.allowlist for select
  to authenticated
  using (email = lower(coalesce(auth.jwt() ->> 'email', '')));

-- NOTE: All app server routes use the service-role client, which bypasses RLS
-- entirely. These policies are defense-in-depth for any direct anon/auth-key
-- access (e.g. from the browser), so the app also works with AUTH_ENABLED=false.
