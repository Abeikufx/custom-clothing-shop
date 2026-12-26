-- Stage 2: custom studio, drops, gift cards, community, rewards.
-- Safe to re-run. Storefront falls back locally when these objects are missing.

alter table public.profiles add column if not exists birthday date;
alter table public.profiles add column if not exists referral_code text;
alter table public.profiles add column if not exists referred_by text;
alter table public.profiles add column if not exists marketing_opt_in boolean not null default false;
alter table public.profiles add column if not exists whatsapp_opt_in boolean not null default false;
alter table public.profiles add column if not exists abandoned_cart_opt_in boolean not null default false;

create unique index if not exists profiles_referral_code_idx
  on public.profiles (referral_code)
  where referral_code is not null;

alter table public.custom_orders add column if not exists proof_status text not null default 'Quote Requested';
alter table public.custom_orders add column if not exists proof_url text;
alter table public.custom_orders add column if not exists quote_amount numeric(10, 2);
alter table public.custom_orders add column if not exists design_payload jsonb not null default '{}'::jsonb;
alter table public.custom_orders add column if not exists measurements jsonb not null default '{}'::jsonb;
alter table public.custom_orders add column if not exists revision_notes text;

create table if not exists public.custom_designs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'Untitled design',
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.custom_designs enable row level security;
drop policy if exists "Customers manage their designs" on public.custom_designs;
create policy "Customers manage their designs"
on public.custom_designs for all to authenticated
using (user_id = (select auth.uid()) or (select public.is_admin()))
with check (user_id = (select auth.uid()) or (select public.is_admin()));
grant select, insert, update, delete on public.custom_designs to authenticated;

create table if not exists public.mars_drops (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text not null default '',
  launch_at timestamptz not null,
  ends_at timestamptz,
  edition_size integer,
  remaining integer,
  flash_sale boolean not null default false,
  flash_discount_percent integer,
  product_ids uuid[] not null default '{}',
  published boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.mars_drops enable row level security;
drop policy if exists "Anyone can view published drops" on public.mars_drops;
create policy "Anyone can view published drops"
on public.mars_drops for select to anon, authenticated
using (published or (select public.is_admin()));
drop policy if exists "Admins manage drops" on public.mars_drops;
create policy "Admins manage drops"
on public.mars_drops for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));
grant select on public.mars_drops to anon, authenticated;

create table if not exists public.drop_waitlist (
  id uuid primary key default gen_random_uuid(),
  drop_id uuid references public.mars_drops(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now(),
  unique (drop_id, email)
);
alter table public.drop_waitlist enable row level security;
drop policy if exists "Anyone can join a drop waitlist" on public.drop_waitlist;
create policy "Anyone can join a drop waitlist"
on public.drop_waitlist for insert to anon, authenticated
with check (true);
grant insert on public.drop_waitlist to anon, authenticated;

create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  subtitle text not null default '',
  hero_copy text not null default '',
  product_ids uuid[] not null default '{}',
  published boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.campaigns enable row level security;
drop policy if exists "Anyone can view published campaigns" on public.campaigns;
create policy "Anyone can view published campaigns"
on public.campaigns for select to anon, authenticated
using (published or (select public.is_admin()));
grant select on public.campaigns to anon, authenticated;

create table if not exists public.gift_cards (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  amount numeric(10, 2) not null check (amount > 0),
  balance numeric(10, 2) not null check (balance >= 0),
  purchaser_email text,
  recipient_name text,
  recipient_email text,
  message text not null default '',
  status text not null default 'pending'
    check (status in ('pending', 'active', 'redeemed', 'cancelled')),
  payment_reference text unique,
  payment_status text not null default 'pending'
    check (payment_status in ('pending', 'paid', 'failed')),
  created_at timestamptz not null default now()
);
alter table public.gift_cards enable row level security;
grant select on public.gift_cards to authenticated;

create table if not exists public.community_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  photo_url text not null,
  caption text not null default '',
  product_id uuid references public.products(id) on delete set null,
  consent boolean not null default false,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);
alter table public.community_photos enable row level security;
drop policy if exists "Anyone can view approved community photos" on public.community_photos;
create policy "Anyone can view approved community photos"
on public.community_photos for select to anon, authenticated
using (status = 'approved' or user_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "Customers submit community photos" on public.community_photos;
create policy "Customers submit community photos"
on public.community_photos for insert to authenticated
with check (user_id = (select auth.uid()) and consent = true);
grant select on public.community_photos to anon, authenticated;
grant insert on public.community_photos to authenticated;

create table if not exists public.loyalty_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  points integer not null default 0 check (points >= 0),
  lifetime_points integer not null default 0 check (lifetime_points >= 0),
  tier text not null default 'Wave',
  updated_at timestamptz not null default now()
);
alter table public.loyalty_accounts enable row level security;
drop policy if exists "Customers view their loyalty account" on public.loyalty_accounts;
create policy "Customers view their loyalty account"
on public.loyalty_accounts for select to authenticated
using (user_id = (select auth.uid()) or (select public.is_admin()));
grant select on public.loyalty_accounts to authenticated;

create table if not exists public.loyalty_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  points integer not null,
  reason text not null,
  created_at timestamptz not null default now()
);
alter table public.loyalty_ledger enable row level security;
drop policy if exists "Customers view their loyalty history" on public.loyalty_ledger;
create policy "Customers view their loyalty history"
on public.loyalty_ledger for select to authenticated
using (user_id = (select auth.uid()) or (select public.is_admin()));
grant select on public.loyalty_ledger to authenticated;

create table if not exists public.abandoned_carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  email text,
  phone text,
  bag jsonb not null default '[]'::jsonb,
  consent boolean not null default false,
  recovered boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.abandoned_carts enable row level security;
drop policy if exists "Customers manage their abandoned cart snapshot" on public.abandoned_carts;
create policy "Customers manage their abandoned cart snapshot"
on public.abandoned_carts for all to authenticated
using (user_id = (select auth.uid()) or (select public.is_admin()))
with check (user_id = (select auth.uid()) or (select public.is_admin()));
grant select, insert, update on public.abandoned_carts to authenticated;

alter table public.newsletter_subscribers add column if not exists consent boolean not null default true;
alter table public.newsletter_subscribers add column if not exists consented_at timestamptz default now();

create or replace function public.ensure_loyalty_account()
returns public.loyalty_accounts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_row public.loyalty_accounts;
begin
  if v_user is null then
    raise exception 'Sign in to view rewards.';
  end if;
  insert into public.loyalty_accounts (user_id) values (v_user)
  on conflict (user_id) do nothing;
  update public.profiles
  set referral_code = coalesce(referral_code, upper(substr(replace(v_user::text, '-', ''), 1, 8)))
  where id = v_user;
  select * into v_row from public.loyalty_accounts where user_id = v_user;
  return v_row;
end;
$$;
revoke all on function public.ensure_loyalty_account() from public;
grant execute on function public.ensure_loyalty_account() to authenticated;

create or replace function public.redeem_loyalty_points(p_points integer)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_code text;
begin
  if v_user is null then
    raise exception 'Sign in to redeem points.';
  end if;
  if p_points < 100 then
    raise exception 'Redeem at least 100 points.';
  end if;
  update public.loyalty_accounts
  set points = points - p_points, updated_at = now()
  where user_id = v_user and points >= p_points;
  if not found then
    raise exception 'Not enough points.';
  end if;
  v_code := 'WAVE' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
  insert into public.loyalty_ledger (user_id, points, reason)
  values (v_user, -p_points, 'Redeemed for ' || v_code);
  insert into public.discount_codes (code, kind, value, active)
  values (v_code, 'fixed', least(p_points / 10.0, 50), true)
  on conflict (code) do nothing;
  return v_code;
end;
$$;
revoke all on function public.redeem_loyalty_points(integer) from public;
grant execute on function public.redeem_loyalty_points(integer) to authenticated;

create or replace function public.gift_card_balance(p_code text)
returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance numeric(10, 2);
begin
  select balance into v_balance
  from public.gift_cards
  where upper(code) = upper(btrim(p_code))
    and status = 'active'
    and payment_status = 'paid';
  return v_balance;
end;
$$;
revoke all on function public.gift_card_balance(text) from public;
grant execute on function public.gift_card_balance(text) to anon, authenticated;

create or replace function public.customer_update_proof(
  p_order_id uuid,
  p_status text,
  p_notes text default ''
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return false;
  end if;
  if p_status not in ('Approved', 'Revision Requested') then
    raise exception 'Choose approve or request a revision.';
  end if;
  update public.custom_orders
  set proof_status = p_status,
      revision_notes = coalesce(p_notes, '')
  where id = p_order_id
    and user_id = auth.uid()
    and proof_status = 'Proof Ready';
  return found;
end;
$$;
revoke all on function public.customer_update_proof(uuid, text, text) from public;
grant execute on function public.customer_update_proof(uuid, text, text) to authenticated;

notify pgrst, 'reload schema';
