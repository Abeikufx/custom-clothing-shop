-- MARS & CO. v3: shareable studio designs, bulk quotes, lookbook visuals,
-- gift-card / newsletter RLS, and admin RPC execute lockdown.
-- Idempotent and safe to re-run.

-- ---------------------------------------------------------------------------
-- Shareable custom studio designs
-- ---------------------------------------------------------------------------
alter table public.custom_designs
  add column if not exists share_token text;

alter table public.custom_designs
  alter column user_id drop not null;

create unique index if not exists custom_designs_share_token_idx
  on public.custom_designs (share_token)
  where share_token is not null;

drop policy if exists "Anyone can view shared studio designs" on public.custom_designs;
create policy "Anyone can view shared studio designs"
on public.custom_designs
for select
to anon, authenticated
using (share_token is not null);

grant select on public.custom_designs to anon;

create or replace function public.create_shared_design(
  p_name text,
  p_payload jsonb
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_token text;
  v_user uuid := auth.uid();
begin
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'A design payload is required.';
  end if;

  v_token := replace(gen_random_uuid()::text, '-', '');

  insert into public.custom_designs (user_id, name, payload, share_token)
  values (
    v_user,
    coalesce(nullif(btrim(p_name), ''), 'Shared studio design'),
    p_payload,
    v_token
  );

  return v_token;
end;
$$;

revoke all on function public.create_shared_design(text, jsonb) from public;
grant execute on function public.create_shared_design(text, jsonb) to anon, authenticated;

create or replace function public.get_shared_design(p_token text)
returns table (
  name text,
  payload jsonb,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select design.name, design.payload, design.created_at
  from public.custom_designs as design
  where design.share_token = btrim(p_token)
  limit 1;
$$;

revoke all on function public.get_shared_design(text) from public;
grant execute on function public.get_shared_design(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Campus and event bulk quotes
-- ---------------------------------------------------------------------------
create table if not exists public.bulk_quotes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  organisation text not null,
  contact_name text not null,
  phone text not null,
  email text,
  campus text,
  garment_type text not null,
  fabric text not null,
  print_method text not null,
  quantity integer not null check (quantity >= 10),
  unit_price numeric(10, 2) not null,
  discount_rate numeric(5, 4) not null default 0,
  estimated_total numeric(10, 2) not null,
  notes text not null default '',
  status text not null default 'new'
    check (status in ('new', 'quoted', 'won', 'lost')),
  created_at timestamptz not null default now()
);

alter table public.bulk_quotes enable row level security;

drop policy if exists "Anyone can submit a bulk quote" on public.bulk_quotes;
create policy "Anyone can submit a bulk quote"
on public.bulk_quotes
for insert
to anon, authenticated
with check (
  quantity >= 10
  and char_length(organisation) between 2 and 120
  and char_length(contact_name) between 2 and 80
  and char_length(phone) between 7 and 24
);

drop policy if exists "Customers view their bulk quotes" on public.bulk_quotes;
create policy "Customers view their bulk quotes"
on public.bulk_quotes
for select
to authenticated
using (user_id = (select auth.uid()) or (select public.is_staff()));

drop policy if exists "Staff manage bulk quotes" on public.bulk_quotes;
create policy "Staff manage bulk quotes"
on public.bulk_quotes
for all
to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));

grant insert on public.bulk_quotes to anon, authenticated;
grant select, update, delete on public.bulk_quotes to authenticated;

-- ---------------------------------------------------------------------------
-- Gift cards: owner reads + staff manage. Public lookup stays on RPC.
-- ---------------------------------------------------------------------------
alter table public.gift_cards
  add column if not exists purchaser_user_id uuid references auth.users(id) on delete set null;

alter table public.gift_cards
  add column if not exists redeemed_by uuid references auth.users(id) on delete set null;

drop policy if exists "Owners read their gift cards" on public.gift_cards;
create policy "Owners read their gift cards"
on public.gift_cards
for select
to authenticated
using (
  purchaser_user_id = (select auth.uid())
  or redeemed_by = (select auth.uid())
  or lower(coalesce(purchaser_email, '')) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
  or lower(coalesce(recipient_email, '')) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
  or (select public.is_staff())
);

drop policy if exists "Staff manage gift cards" on public.gift_cards;
create policy "Staff manage gift cards"
on public.gift_cards
for all
to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));

grant select on public.gift_cards to authenticated;
grant insert, update, delete on public.gift_cards to authenticated;

create or replace function public.lookup_gift_card(p_code text)
returns table (
  code text,
  amount numeric,
  balance numeric,
  status text
)
language sql
stable
security definer
set search_path = public
as $$
  select card.code, card.amount, card.balance, card.status
  from public.gift_cards as card
  where upper(card.code) = upper(btrim(p_code))
    and card.payment_status = 'paid'
    and card.status in ('active', 'redeemed')
  limit 1;
$$;

revoke all on function public.lookup_gift_card(text) from public;
grant execute on function public.lookup_gift_card(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Newsletter: public insert, staff-only read/update/delete
-- ---------------------------------------------------------------------------
drop policy if exists "Anyone can subscribe to the newsletter" on public.newsletter_subscribers;
create policy "Anyone can subscribe to the newsletter"
on public.newsletter_subscribers
for insert
to anon, authenticated
with check (
  email ~* '^[^@]+@[^@]+\.[^@]+$'
  and char_length(email) <= 254
);

drop policy if exists "Staff read newsletter subscribers" on public.newsletter_subscribers;
create policy "Staff read newsletter subscribers"
on public.newsletter_subscribers
for select
to authenticated
using ((select public.is_staff()));

drop policy if exists "Staff update newsletter subscribers" on public.newsletter_subscribers;
create policy "Staff update newsletter subscribers"
on public.newsletter_subscribers
for update
to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));

drop policy if exists "Staff delete newsletter subscribers" on public.newsletter_subscribers;
create policy "Staff delete newsletter subscribers"
on public.newsletter_subscribers
for delete
to authenticated
using ((select public.is_staff()));

grant insert on public.newsletter_subscribers to anon, authenticated;
grant select, update, delete on public.newsletter_subscribers to authenticated;

-- ---------------------------------------------------------------------------
-- Admin RPCs: staff check internally, no anonymous execute
-- ---------------------------------------------------------------------------
create or replace function public.get_admin_dashboard_stats()
returns table (
  orders_today bigint,
  revenue_this_month numeric,
  products_listed bigint,
  customers bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    (
      select count(*)
      from public.orders
      where created_at >= (
        date_trunc('day', now() at time zone 'utc') at time zone 'utc'
      )
    ),
    (
      select coalesce(sum(total), 0)
      from public.orders
      where payment_status = 'paid'
        and created_at >= (
          date_trunc('month', now() at time zone 'utc') at time zone 'utc'
        )
    ),
    (
      select count(*)
      from public.products
      where is_active
    ),
    (
      select count(*)
      from public.profiles
      where role = 'customer'
    )
  where (select public.is_staff());
$$;

revoke all on function public.get_admin_dashboard_stats() from public;
revoke execute on function public.get_admin_dashboard_stats() from anon;
grant execute on function public.get_admin_dashboard_stats() to authenticated;

create or replace function public.get_admin_custom_orders()
returns table (
  id uuid,
  user_id uuid,
  customer_name text,
  phone text,
  email text,
  garment_type text,
  print_placement text,
  print_text text,
  print_size text,
  artwork_path text,
  preview_path text,
  status text,
  admin_notes text,
  created_at timestamptz,
  proof_status text,
  proof_url text,
  quote_amount numeric,
  design_payload jsonb,
  measurements jsonb,
  revision_notes text,
  payment_status text,
  paid_amount numeric,
  paid_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    custom_order.id,
    custom_order.user_id,
    custom_order.customer_name,
    custom_order.phone,
    custom_order.email,
    custom_order.garment_type,
    custom_order.print_placement,
    custom_order.print_text,
    custom_order.print_size,
    custom_order.artwork_path,
    custom_order.preview_path,
    custom_order.status,
    custom_order.admin_notes,
    custom_order.created_at,
    custom_order.proof_status,
    custom_order.proof_url,
    custom_order.quote_amount,
    custom_order.design_payload,
    custom_order.measurements,
    custom_order.revision_notes,
    custom_order.payment_status,
    custom_order.paid_amount,
    custom_order.paid_at
  from public.custom_orders as custom_order
  where (select public.is_staff())
  order by custom_order.created_at desc;
$$;

revoke all on function public.get_admin_custom_orders() from public;
revoke execute on function public.get_admin_custom_orders() from anon;
grant execute on function public.get_admin_custom_orders() to authenticated;

do $$
declare
  fn record;
begin
  for fn in
    select p.oid::regprocedure as sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname like 'get_admin_%'
  loop
    execute format('revoke all on function %s from public', fn.sig);
    execute format('revoke execute on function %s from anon', fn.sig);
    execute format('grant execute on function %s to authenticated', fn.sig);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Lookbook slides from live Graphic & Artist Merch product photos
-- ---------------------------------------------------------------------------
insert into public.lookbook_slides (story_id, image_url, caption, sort_order)
select story.id, product.image_url, product.name, row_number() over (partition by story.id order by product.created_at desc)
from public.lookbook_stories as story
join public.products as product
  on product.is_active
 and product.image_url <> ''
 and product.category in ('Graphic Tees', 'Artist Merch')
where story.slug in ('harmattan-coast', 'artist-floor')
  and not exists (
    select 1 from public.lookbook_slides existing where existing.story_id = story.id
  );

update public.lookbook_stories as story
set cover_url = product.image_url
from public.products as product
where story.slug = 'artist-floor'
  and product.name = 'Blacko Vintage Collage Tee'
  and product.image_url <> '';

update public.lookbook_stories as story
set cover_url = product.image_url
from public.products as product
where story.slug = 'harmattan-coast'
  and product.name = 'SZA Retro Collage Tee'
  and product.image_url <> '';

notify pgrst, 'reload schema';
