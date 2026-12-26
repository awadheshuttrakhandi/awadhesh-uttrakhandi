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

-- ── 6. VISITOR POEM SUBMISSIONS TABLE ───────────────────────
create table if not exists public.poem_submissions (
  id uuid primary key default gen_random_uuid(),
  author_name text not null,
  author_email text not null,
  title text not null,
  category text not null check (category in ('प्रेम', 'पहाड़', 'भक्ति', 'देश', 'यादें', 'जीवन')),
  content text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

alter table public.poem_submissions enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.poems, public.stories to anon;
grant all on public.poems, public.stories, public.poem_submissions to authenticated;

drop policy if exists "Signed-in visitors can submit poems" on public.poem_submissions;
drop policy if exists "Users can read own submissions or admin reads all" on public.poem_submissions;
drop policy if exists "Only admin can update submissions" on public.poem_submissions;
drop policy if exists "Only admin can delete submissions" on public.poem_submissions;

create policy "Signed-in visitors can submit poems"
  on public.poem_submissions
  for insert
  to authenticated
  with check (auth.uid() is not null);

create policy "Users can read own submissions or admin reads all"
  on public.poem_submissions
  for select
  to authenticated
  using (
    author_email = (auth.jwt() ->> 'email')
    or (auth.jwt() ->> 'email') = 'awadheshuttrakhandi@gmail.com'
  );

create policy "Only admin can update submissions"
  on public.poem_submissions
  for update
  to authenticated
  using ((auth.jwt() ->> 'email') = 'awadheshuttrakhandi@gmail.com');

create policy "Only admin can delete submissions"
  on public.poem_submissions
  for delete
  to authenticated
  using ((auth.jwt() ->> 'email') = 'awadheshuttrakhandi@gmail.com');

-- ── 7. REAL POEM STATS (VIEWS, LIKES, DISLIKES) ─────────────
create table if not exists public.poem_stats (
  poem_key text primary key,
  views integer not null default 0,
  likes integer not null default 0,
  dislikes integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.poem_stats enable row level security;
grant select on public.poem_stats to anon, authenticated;

drop policy if exists "Public can read poem stats" on public.poem_stats;
create policy "Public can read poem stats"
  on public.poem_stats
  for select
  to anon, authenticated
  using (true);

-- Secure RPC so visitors can increment views/likes/dislikes by 1 without open UPDATE
create or replace function public.increment_poem_metric(p_key text, p_field text)
returns public.poem_stats
language plpgsql
security definer
set search_path = public
as $$
declare
  res public.poem_stats;
begin
  if p_field not in ('views', 'likes', 'dislikes') then
    raise exception 'Invalid metric field: %', p_field;
  end if;

  insert into public.poem_stats (poem_key, views, likes, dislikes)
  values (
    p_key,
    case when p_field = 'views' then 1 else 0 end,
    case when p_field = 'likes' then 1 else 0 end,
    case when p_field = 'dislikes' then 1 else 0 end
  )
  on conflict (poem_key) do update set
    views = public.poem_stats.views + case when p_field = 'views' then 1 else 0 end,
    likes = public.poem_stats.likes + case when p_field = 'likes' then 1 else 0 end,
    dislikes = public.poem_stats.dislikes + case when p_field = 'dislikes' then 1 else 0 end,
    updated_at = now()
  returning * into res;

  return res;
end;
$$;

grant execute on function public.increment_poem_metric(text, text) to anon, authenticated;

-- ── 8. READER COMMENTS TABLE ────────────────────────────────
create table if not exists public.poem_comments (
  id uuid primary key default gen_random_uuid(),
  poem_key text not null,
  author_name text not null check (char_length(trim(author_name)) >= 1),
  comment text not null check (char_length(trim(comment)) >= 1),
  created_at timestamptz not null default now()
);

create index if not exists idx_poem_comments_key on public.poem_comments (poem_key, created_at desc);

alter table public.poem_comments enable row level security;
grant select, insert on public.poem_comments to anon, authenticated;
grant delete on public.poem_comments to authenticated;

drop policy if exists "Public can read comments" on public.poem_comments;
drop policy if exists "Public can post comments" on public.poem_comments;
drop policy if exists "Only admin can delete comments" on public.poem_comments;

create policy "Public can read comments"
  on public.poem_comments
  for select
  to anon, authenticated
  using (true);

create policy "Public can post comments"
  on public.poem_comments
  for insert
  to anon, authenticated
  with check (char_length(trim(author_name)) >= 1 and char_length(trim(comment)) >= 1);

create policy "Only admin can delete comments"
  on public.poem_comments
  for delete
  to authenticated
  using ((auth.jwt() ->> 'email') = 'awadheshuttrakhandi@gmail.com');

-- ── 9. LIVE SITE SETTINGS TABLE ─────────────────────────────
create table if not exists public.site_settings (
  id text primary key default 'main',
  announcement text default '',
  ambient_effect text not null default 'fireflies' check (ambient_effect in ('none', 'fireflies', 'snow', 'sparkles')),
  poem_of_day text default 'auto',
  monthly_goal integer not null default 10,
  allow_submissions boolean not null default true,
  admin_theme text not null default 'royal-gold',
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;
grant select on public.site_settings to anon, authenticated;
grant insert, update on public.site_settings to authenticated;

drop policy if exists "Public can read site settings" on public.site_settings;
drop policy if exists "Only admin can insert site settings" on public.site_settings;
drop policy if exists "Only admin can update site settings" on public.site_settings;

create policy "Public can read site settings"
  on public.site_settings
  for select
  to anon, authenticated
  using (true);

create policy "Only admin can insert site settings"
  on public.site_settings
  for insert
  to authenticated
  with check ((auth.jwt() ->> 'email') = 'awadheshuttrakhandi@gmail.com');

create policy "Only admin can update site settings"
  on public.site_settings
  for update
  to authenticated
  using ((auth.jwt() ->> 'email') = 'awadheshuttrakhandi@gmail.com');
