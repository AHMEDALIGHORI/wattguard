-- WattGuard Supabase PostgreSQL Schema
-- Stores per-user LESCO meter readings, custom appliances, roommate splits, and 6-month protected history.

create table if not exists public.wattguard_meters (
  id uuid primary key default gen_random_uuid(),
  clerk_user_id text not null,
  household_name text not null,
  previous_reading integer not null default 0,
  current_reading integer not null default 0,
  days_elapsed integer not null default 1,
  billing_cycle_days integer not null default 30,
  target_slab_units integer not null default 200,
  is_protected_eligible boolean not null default true,
  roommate_count integer not null default 1,
  appliances jsonb not null default '[]'::jsonb,
  meter_log jsonb not null default '[]'::jsonb,
  six_month_history jsonb not null default '[168, 182, 175, 191, 184, 179]'::jsonb,
  updated_at timestamptz not null default now()
);

create unique index if not exists wattguard_meters_user_idx
  on public.wattguard_meters (clerk_user_id);

alter table public.wattguard_meters enable row level security;
