-- TokenTrim / Meterline LLM Cost Optimizer schema
-- Enable pgcrypto for gen_random_uuid() if not already enabled
create extension if not exists pgcrypto;

create table if not exists public.reports (
  id text primary key,
  workload_json jsonb not null,
  results_json jsonb not null,
  assumptions_json jsonb not null,
  prices_version text not null,
  monthly_savings_usd numeric(14, 2) not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_reports_prices_version
  on public.reports (prices_version);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  report_id text not null references public.reports(id) on delete cascade,
  email text not null,
  company text,
  role text,
  spend_band text,
  lead_type text not null default 'save_report'
    check (lead_type in ('save_report', 'price_alert', 'meterline_call')),
  consent boolean not null default false check (consent = true),
  unsubscribed boolean not null default false,
  last_alerted_version text,
  created_at timestamptz not null default now(),
  constraint leads_report_email_unique unique (report_id, email)
);

create index if not exists idx_leads_report_id
  on public.leads (report_id);

create index if not exists idx_leads_price_alerts
  on public.leads (lead_type, unsubscribed)
  where lead_type = 'price_alert' and unsubscribed = false;

-- Deny-by-default Row Level Security
alter table public.reports enable row level security;
alter table public.leads enable row level security;

-- Explicitly revoke direct access from anon and authenticated roles.
-- All reads/writes go through server-side routes using the service_role key,
-- which return strictly allowlisted public report projections without lead PII.
revoke all on table public.reports from anon, authenticated;
revoke all on table public.leads from anon, authenticated;
grant all on table public.reports, public.leads to service_role;
