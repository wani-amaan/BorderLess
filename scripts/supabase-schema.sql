-- BorderLess Supabase Cache & Rate-Limit Schema (4 tables)

create table if not exists public.cached_fx_rates (
  base_currency text primary key,
  rates jsonb not null,
  source text not null,
  observation_date text not null,
  fetched_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table if not exists public.cached_fx_history (
  pair_key text primary key,
  base_currency text not null,
  quote_currency text not null,
  days integer not null,
  supported boolean not null default true,
  series jsonb not null,
  source text not null,
  observation_date text not null,
  fetched_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table if not exists public.cached_countries (
  iso3 text primary key,
  profile_data jsonb,
  profile_fetched_at timestamptz,
  profile_expires_at timestamptz,
  governance_data jsonb,
  governance_fetched_at timestamptz,
  governance_expires_at timestamptz
);

create table if not exists public.ai_rate_limits (
  ip_hash text primary key,
  window_start timestamptz not null default now(),
  request_count integer not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.cached_fx_rates enable row level security;
alter table public.cached_fx_history enable row level security;
alter table public.cached_countries enable row level security;
alter table public.ai_rate_limits enable row level security;

create index if not exists idx_cached_fx_rates_expires on public.cached_fx_rates (expires_at);
create index if not exists idx_cached_fx_history_expires on public.cached_fx_history (expires_at);
create index if not exists idx_ai_rate_limits_window on public.ai_rate_limits (window_start);
