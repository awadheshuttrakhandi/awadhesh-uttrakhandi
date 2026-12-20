-- ============================================================
-- AWADHESH UTTRAKHANDI – POETRY ADMIN CMS
-- Supabase PostgreSQL Schema & Row Level Security (RLS)
-- ============================================================

-- Enable UUID extension if not already enabled
create extension if not exists "pgcrypto";

-- ── 1. POEMS TABLE ──────────────────────────────────────────
create table if not exists public.poems (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  description text default '',
  category text not null check (category in ('प्रेम', 'पहाड़', 'भक्ति', 'देश', 'यादें', 'जीवन')),
  image_url text default '',
  is_featured boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── 2. STORIES TABLE ────────────────────────────────────────
create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  description text default '',
  image_url text default '',
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── 3. AUTO-UPDATE updated_at TRIGGER ───────────────────────
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_poems_updated_at on public.poems;
create trigger set_poems_updated_at
  before update on public.poems
  for each row execute function public.handle_updated_at();

drop trigger if exists set_stories_updated_at on public.stories;
create trigger set_stories_updated_at
  before update on public.stories
  for each row execute function public.handle_updated_at();

-- ── 4. INDEXES ──────────────────────────────────────────────
create index if not exists idx_poems_status_created on public.poems (status, created_at desc);
create index if not exists idx_poems_category on public.poems (category);
create index if not exists idx_poems_featured on public.poems (is_featured) where is_featured = true;
create index if not exists idx_stories_status_created on public.stories (status, created_at desc);

-- ── 5. ROW LEVEL SECURITY (RLS) ─────────────────────────────
alter table public.poems enable row level security;
alter table public.stories enable row level security;

-- Drop existing policies if re-running
drop policy if exists "Public can read published poems" on public.poems;
drop policy if exists "Authenticated admin can read all poems" on public.poems;
drop policy if exists "Authenticated admin can insert poems" on public.poems;
drop policy if exists "Authenticated admin can update poems" on public.poems;
drop policy if exists "Authenticated admin can delete poems" on public.poems;

drop policy if exists "Public can read published stories" on public.stories;
drop policy if exists "Authenticated admin can read all stories" on public.stories;
drop policy if exists "Authenticated admin can insert stories" on public.stories;
drop policy if exists "Authenticated admin can update stories" on public.stories;
drop policy if exists "Authenticated admin can delete stories" on public.stories;

-- POEMS POLICIES
create policy "Public can read published poems"
  on public.poems
  for select
  to anon
  using (status = 'published');

create policy "Authenticated admin can read all poems"
  on public.poems
  for select
  to authenticated
  using (true);

create policy "Authenticated admin can insert poems"
  on public.poems
  for insert
  to authenticated
  with check (true);

create policy "Authenticated admin can update poems"
  on public.poems
  for update
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated admin can delete poems"
  on public.poems
  for delete
  to authenticated
  using (true);

-- STORIES POLICIES
create policy "Public can read published stories"
  on public.stories
  for select
  to anon
  using (status = 'published');

create policy "Authenticated admin can read all stories"
  on public.stories
  for select
  to authenticated
  using (true);

create policy "Authenticated admin can insert stories"
  on public.stories
  for insert
  to authenticated
  with check (true);

create policy "Authenticated admin can update stories"
  on public.stories
  for update
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated admin can delete stories"
  on public.stories
  for delete
  to authenticated
  using (true);
