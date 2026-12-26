-- ============================================================
-- SPARTANS — Supabase Schema
-- Run this entire file in Supabase SQL Editor (one shot)
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ── TRADES TABLE
create table if not exists public.trades (
  id              uuid primary key default uuid_generate_v4(),
  user_id         uuid references auth.users(id) on delete cascade not null,
  trade_ref       text not null,           -- e.g. TRD-2026-001
  asset           text not null,
  direction       text not null check (direction in ('long','short')),
  margin          numeric(12,2) not null default 0,
  risk_pct        numeric(6,2) not null default 0,
  risk_usd        numeric(12,2) not null default 0,
  reward_usd      numeric(12,2),
  rr_ratio        text,
  rationale       text,
  setup_url       text,                    -- Supabase Storage URL
  setup_path      text,                    -- Storage path for deletion
  opened_at       timestamptz not null default now(),
  -- Phase 2 fields (filled on close)
  pnl             numeric(12,2),
  result          text check (result in ('win','loss','breakeven','open')),
  result_url      text,                    -- Supabase Storage URL
  result_path     text,                    -- Storage path for deletion
  review          text,
  closed_at       timestamptz,
  duration_mins   integer,                 -- computed on close
  duration_label  text,                    -- e.g. "4h 30m"
  status          text not null default 'open' check (status in ('open','closed')),
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

-- ── ROW LEVEL SECURITY
alter table public.trades enable row level security;

-- Users can only see and modify their own trades
create policy "Users see own trades"
  on public.trades for select
  using (auth.uid() = user_id);

create policy "Users insert own trades"
  on public.trades for insert
  with check (auth.uid() = user_id);

create policy "Users update own trades"
  on public.trades for update
  using (auth.uid() = user_id);

create policy "Users delete own trades"
  on public.trades for delete
  using (auth.uid() = user_id);

-- ── AUTO-UPDATE updated_at
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trades_updated_at
  before update on public.trades
  for each row execute function update_updated_at();

-- ── INDEXES
create index trades_user_id_idx on public.trades(user_id);
create index trades_opened_at_idx on public.trades(opened_at desc);
create index trades_status_idx on public.trades(status);

-- ── STORAGE BUCKET
insert into storage.buckets (id, name, public)
values ('screenshots', 'screenshots', false)
on conflict do nothing;

-- Storage RLS: users can only access their own folder
create policy "Users upload own screenshots"
  on storage.objects for insert
  with check (
    bucket_id = 'screenshots' and
    auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users read own screenshots"
  on storage.objects for select
  using (
    bucket_id = 'screenshots' and
    auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users delete own screenshots"
  on storage.objects for delete
  using (
    bucket_id = 'screenshots' and
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- ============================================================
-- Done. Your schema is ready.
-- ============================================================
