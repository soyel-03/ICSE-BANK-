-- ================================================================
--  ICSE BANK 2027 — Supabase Schema
--  Run this in: Supabase Dashboard → SQL Editor → New Query
-- ================================================================

-- 1. PROFILES (linked to auth.users, auto-created on signup)
create table if not exists public.profiles (
  id           uuid references auth.users(id) on delete cascade primary key,
  display_name text not null,
  created_at   timestamptz default now() not null
);

-- 2. STUDY PLANS (one per user, upserted on save)
create table if not exists public.study_plans (
  id                     uuid default gen_random_uuid() primary key,
  user_id                uuid references public.profiles(id) on delete cascade not null unique,
  exam_date              date not null,
  physics_remaining      integer default 60 check (physics_remaining between 0 and 100),
  chemistry_remaining    integer default 60 check (chemistry_remaining between 0 and 100),
  mathematics_remaining  integer default 60 check (mathematics_remaining between 0 and 100),
  hours_per_day          numeric(4,1) default 3,
  study_days             integer default 6,
  created_at             timestamptz default now() not null,
  updated_at             timestamptz default now() not null
);

-- 3. TEST RESULTS (leaderboard)
create table if not exists public.test_results (
  id           uuid default gen_random_uuid() primary key,
  user_id      uuid references public.profiles(id) on delete cascade not null,
  display_name text not null,
  score        integer not null,
  max_marks    integer not null default 1,
  subject      text default 'Physics',
  created_at   timestamptz default now() not null
);

-- ── Row Level Security ────────────────────────────────────────────────────────
alter table public.profiles     enable row level security;
alter table public.study_plans  enable row level security;
alter table public.test_results enable row level security;

-- profiles: users manage only their own row
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);

-- study_plans: users manage only their own row
create policy "plans_all_own" on public.study_plans for all using (auth.uid() = user_id);

-- test_results: users insert own; anyone reads all (public leaderboard)
create policy "results_insert_own"  on public.test_results for insert with check (auth.uid() = user_id);
create policy "results_select_all"  on public.test_results for select using (true);

-- ── Auto-create profile on signup ─────────────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
