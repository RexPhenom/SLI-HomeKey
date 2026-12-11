-- SLI HomeKey database reference.
-- This documents what is deployed on the Supabase project (all tables are prefixed hk_).
-- It is safe to read; run it on a fresh project only if you need to recreate the backend.

create table if not exists public.hk_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.hk_is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.hk_admins where user_id = (select auth.uid())) $$;

create table if not exists public.hk_crafts (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  slug text not null unique,
  description text check (char_length(description) <= 500),
  icon text, image_url text,
  phase text not null check (phase in ('pre-build','structure','services','finishing','furniture','exterior','handover')),
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.hk_craftsmen (
  id uuid primary key default gen_random_uuid(),
  craft_id uuid not null references public.hk_crafts(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 100),
  city text, state text,
  bio text check (char_length(bio) <= 600),
  years_experience int check (years_experience between 0 and 70),
  photo_url text,
  is_verified boolean not null default false,
  is_active boolean not null default true,
  rating numeric not null default 0 check (rating between 0 and 5),
  created_at timestamptz not null default now()
);
create index if not exists hk_craftsmen_craft_idx on public.hk_craftsmen (craft_id);
create index if not exists hk_craftsmen_active_craft_idx on public.hk_craftsmen (craft_id, is_active);

-- Phone numbers and private notes live in their own table so the public can never read them.
create table if not exists public.hk_craftsmen_private (
  craftsman_id uuid primary key references public.hk_craftsmen(id) on delete cascade,
  phone text, id_note text
);

create table if not exists public.hk_packages (
  id uuid primary key default gen_random_uuid(),
  name text not null, slug text not null unique, tagline text,
  features jsonb not null default '[]',
  sort_order int not null default 0, is_active boolean not null default true
);

create table if not exists public.hk_banners (
  id uuid primary key default gen_random_uuid(),
  message text not null check (char_length(message) between 3 and 200),
  cta_label text, link_url text,
  position text not null check (position in ('top','bottom','floating')),
  starts_at timestamptz, ends_at timestamptz,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.hk_requests (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 2 and 100),
  email text not null check (char_length(email) between 5 and 160),
  whatsapp text check (char_length(whatsapp) <= 30),
  country text check (char_length(country) <= 80),
  package text check (char_length(package) <= 60),
  site_location text check (char_length(site_location) <= 160),
  budget text check (char_length(budget) <= 60),
  details text check (char_length(details) <= 2000),
  status text not null default 'new' check (status in ('new','contacted','quoted','in_progress','completed','closed')),
  admin_note text,
  created_at timestamptz not null default now()
);
create index if not exists hk_requests_created_idx on public.hk_requests (created_at desc);

-- Fast per craft counts for the home page.
create or replace function public.hk_craft_counts() returns table(craft_id uuid, total bigint)
language sql stable security invoker set search_path = ''
as $$ select m.craft_id, count(*)::bigint from public.hk_craftsmen m where m.is_active group by m.craft_id $$;
revoke all on function public.hk_craft_counts() from public;
grant execute on function public.hk_craft_counts() to anon, authenticated;

-- Row Level Security: the public reads only what is active; admins manage everything.
alter table public.hk_admins enable row level security;
alter table public.hk_crafts enable row level security;
alter table public.hk_craftsmen enable row level security;
alter table public.hk_craftsmen_private enable row level security;
alter table public.hk_packages enable row level security;
alter table public.hk_banners enable row level security;
alter table public.hk_requests enable row level security;

create policy hk_admins_self_read on public.hk_admins for select to authenticated using (user_id = (select auth.uid()));
create policy hk_crafts_public_read on public.hk_crafts for select to anon, authenticated using (is_active);
create policy hk_crafts_admin_all on public.hk_crafts for all to authenticated using (public.hk_is_admin()) with check (public.hk_is_admin());
create policy hk_craftsmen_public_read on public.hk_craftsmen for select to anon, authenticated using (is_active);
create policy hk_craftsmen_admin_all on public.hk_craftsmen for all to authenticated using (public.hk_is_admin()) with check (public.hk_is_admin());
create policy hk_private_admin_all on public.hk_craftsmen_private for all to authenticated using (public.hk_is_admin()) with check (public.hk_is_admin());
create policy hk_packages_public_read on public.hk_packages for select to anon, authenticated using (is_active);
create policy hk_packages_admin_all on public.hk_packages for all to authenticated using (public.hk_is_admin()) with check (public.hk_is_admin());
create policy hk_banners_public_read on public.hk_banners for select to anon, authenticated
  using (is_active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at >= now()));
create policy hk_banners_admin_all on public.hk_banners for all to authenticated using (public.hk_is_admin()) with check (public.hk_is_admin());
create policy hk_requests_public_insert on public.hk_requests for insert to anon, authenticated with check (status = 'new' and admin_note is null);
create policy hk_requests_admin_read on public.hk_requests for select to authenticated using (public.hk_is_admin());
create policy hk_requests_admin_update on public.hk_requests for update to authenticated using (public.hk_is_admin()) with check (public.hk_is_admin());
create policy hk_requests_admin_delete on public.hk_requests for delete to authenticated using (public.hk_is_admin());

-- Visitors may only INSERT the form columns; they can never read requests back.
grant insert (full_name, email, whatsapp, country, package, site_location, budget, details, status) on public.hk_requests to anon, authenticated;

-- Image storage for craft and craftsmen photos (public read, admin write, 5 MB, JPG/PNG/WebP).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('hk-media','hk-media',true,5242880,array['image/jpeg','image/png','image/webp']) on conflict (id) do nothing;
create policy hk_media_admin_insert on storage.objects for insert to authenticated with check (bucket_id = 'hk-media' and public.hk_is_admin());
create policy hk_media_admin_update on storage.objects for update to authenticated using (bucket_id = 'hk-media' and public.hk_is_admin()) with check (bucket_id = 'hk-media' and public.hk_is_admin());
create policy hk_media_admin_delete on storage.objects for delete to authenticated using (bucket_id = 'hk-media' and public.hk_is_admin());

-- Make someone an admin (they must first create an account on the admin page):
-- insert into public.hk_admins (user_id) values ('<their auth user id>');

-- ===== Client portal and building types =====

-- 1. Client owned requests
create sequence if not exists public.hk_request_seq;
alter table public.hk_requests
  add column if not exists user_id uuid references auth.users(id) on delete set null,
  add column if not exists building_type text check (char_length(building_type) <= 60),
  add column if not exists crafts text[] not null default '{}' check (cardinality(crafts) <= 80),
  add column if not exists ref text not null default ('HK-' || to_char(now(),'YYMM') || '-' || lpad(nextval('public.hk_request_seq')::text,4,'0'));
create unique index if not exists hk_requests_ref_key on public.hk_requests (ref);
create index if not exists hk_requests_user_idx on public.hk_requests (user_id, created_at desc);
grant usage on sequence public.hk_request_seq to anon, authenticated;
grant insert (building_type, crafts) on public.hk_requests to anon, authenticated;
grant insert (user_id) on public.hk_requests to authenticated;

drop policy if exists hk_requests_public_insert on public.hk_requests;
create policy hk_requests_public_insert on public.hk_requests for insert to anon, authenticated
  with check (status = 'new' and admin_note is null and (user_id is null or user_id = (select auth.uid())));
drop policy if exists hk_requests_own_read on public.hk_requests;
create policy hk_requests_own_read on public.hk_requests for select to authenticated using (user_id = (select auth.uid()));

-- 2. Building types
create table if not exists public.hk_building_types (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  slug text not null unique,
  floors text check (char_length(floors) <= 60),
  description text check (char_length(description) <= 500),
  image_url text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.hk_building_crafts (
  building_id uuid not null references public.hk_building_types(id) on delete cascade,
  craft_id uuid not null references public.hk_crafts(id) on delete cascade,
  primary key (building_id, craft_id)
);
create index if not exists hk_building_crafts_craft_idx on public.hk_building_crafts (craft_id);
alter table public.hk_building_types enable row level security;
alter table public.hk_building_crafts enable row level security;
create policy hk_building_types_public_read on public.hk_building_types for select to anon, authenticated using (is_active);
create policy hk_building_types_admin_all on public.hk_building_types for all to authenticated using (public.hk_is_admin()) with check (public.hk_is_admin());
create policy hk_building_crafts_public_read on public.hk_building_crafts for select to anon, authenticated using (true);
create policy hk_building_crafts_admin_all on public.hk_building_crafts for all to authenticated using (public.hk_is_admin()) with check (public.hk_is_admin());
grant select on public.hk_building_types, public.hk_building_crafts to anon, authenticated;
grant insert, update, delete on public.hk_building_types, public.hk_building_crafts to authenticated;


-- Seed data (58 crafts, 8 building types, craft links) is generated from tools/data.py

-- ===== Craftsmen privacy: only admins read craftsmen; crafts need a signed in client =====
drop policy if exists hk_craftsmen_public_read on public.hk_craftsmen;
revoke all on public.hk_craftsmen, public.hk_craftsmen_private from anon;
drop policy if exists hk_crafts_public_read on public.hk_crafts;
create policy hk_crafts_member_read on public.hk_crafts for select to authenticated using (is_active);
revoke select on public.hk_crafts from anon;
drop policy if exists hk_building_crafts_public_read on public.hk_building_crafts;
create policy hk_building_crafts_member_read on public.hk_building_crafts for select to authenticated using (true);
revoke select on public.hk_building_crafts from anon;
create or replace function public.hk_craft_counts()
returns table(craft_id uuid, total bigint)
language sql stable security definer set search_path = ''
as $$ select m.craft_id, count(*)::bigint from public.hk_craftsmen m where m.is_active and (select auth.uid()) is not null group by m.craft_id $$;
revoke execute on function public.hk_craft_counts() from public, anon;
grant execute on function public.hk_craft_counts() to authenticated;


-- =====================================================================
-- Projects, engaged craftsmen, delivery approval, payments, snags, log
-- Clients see only their own project, their received payments and
-- approved + released craft work (via hk_my_completed_work, which hides
-- craftsman identity and amounts). Everything else is admin only.
-- =====================================================================
-- Tables: hk_projects, hk_project_stages, hk_assignments (engaged ->
-- in_progress -> delivered -> approved | rejected), hk_assignment_media,
-- hk_payments, hk_inspections, hk_snags, hk_activity.
-- Applied to the live project as migration "hk_projects_engagement_workflow".
-- Copy that migration's SQL here when rebuilding from scratch.

-- Client control (live migration "hk_client_control"): hk_client_flags
-- (suspend + private note), hk_client_messages (client_id null = broadcast),
-- hk_client_documents (shared links), hk_is_blocked(), restrictive policies
-- that hide projects, stages and payments from suspended clients, and the
-- admin only RPC hk_admin_clients() that lists portal accounts.

-- hk_settings (key/value): payment details for the client portal use keys
-- pay_bank, pay_name, pay_number, pay_note. Admin write, clients read pay_ keys.

-- Pricing: hk_building_types gains pricing_mode ('sqm' or 'perimeter'),
-- rate_main (NGN per sqm or per metre) and rate_room (NGN per room, 0 if none).
-- hk_settings keys price_fee_pct, price_buffer_pct, price_extra, price_usd_rate,
-- price_range_pct are readable by everyone (public estimator on the home page).
-- hk_settings key price_split: seven stage percentages (default 8,36,10,25,8,8,5).

-- Operations layer (live): hk_admins.role (owner or staff), hk_is_owner(), hk_my_role(),
-- hk_site_reports + hk_site_report_media, hk_checklist, hk_expenses (owner only),
-- hk_assignments.rating, restrictive owner-only policies on payments, settings and
-- client control tables, RPCs hk_admin_team, hk_admin_add_staff, hk_admin_remove_staff.
-- hk_banners gained eyebrow, subtitle, image_url, theme, effect. Floating banners now join the home banner stage loop.

-- Security and manual tools (Dec 2026), applied through execute_sql:
--   hk_admins.require_mfa boolean; hk_is_admin() and hk_is_owner() require an aal2 session when it is true;
--   hk_set_mfa_required(boolean) lets an admin turn enforcement on after verifying an authenticator code;
--   hk_requests.source text; hk_requests_guard() before insert trigger (length limits, 5 per contact per hour, 200 per hour overall; admins bypass);
--   policy hk_requests_admin_insert; policy hk_settings_site_read (anon and authenticated read keys like 'site_%').

-- Security hardening and server side honeypot (live migration "hk_security_hardening_and_honeypot"):
--   hk_set_mfa_required() now needs an authenticator session to turn enforcement OFF as well as on;
--   anon lost all grants on admin only tables; table hk_honeypot_hits (admin read only);
--   hk_requests.website (bait) and src_ip; trigger hk_requests_a_trap drops bots and limits 10 requests per address per hour.
-- Autopilot and relationships (added): hk_autopilot, hk_auto_rules, hk_auto_log, hk_client_crm,
-- hk_client_messages.auto and rule_key, hk_run_autopilot() on pg_cron every 30 minutes,
-- triggers on hk_requests insert and hk_project_stages status change. All admin only through RLS.

-- Land sellers shown on land.html: hk_land_sellers (public read of active rows, admin write)
