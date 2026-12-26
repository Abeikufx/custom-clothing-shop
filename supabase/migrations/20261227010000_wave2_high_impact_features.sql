-- Wave 2: Ghana-focused high-impact storefront, fulfilment, loyalty, and admin features.
-- Safe to re-run. No international / diaspora shipping, customs, or payment objects.

-- ---------------------------------------------------------------------------
-- Catalog, drops, and store settings
-- ---------------------------------------------------------------------------

alter table public.products add column if not exists cogs_blank numeric(10, 2) not null default 0;
alter table public.products add column if not exists cogs_print numeric(10, 2) not null default 0;
alter table public.products add column if not exists cogs_packaging numeric(10, 2) not null default 0;
alter table public.products add column if not exists is_accessory boolean not null default false;
alter table public.products add column if not exists artist_id uuid;

alter table public.mars_drops add column if not exists artist_id uuid;
alter table public.mars_drops add column if not exists vip_only boolean not null default false;
alter table public.mars_drops add column if not exists early_access boolean not null default false;

alter table public.drop_waitlist add column if not exists phone text;
alter table public.drop_waitlist add column if not exists whatsapp text;

alter table public.store_settings add column if not exists homepage_sections jsonb not null default '[
  {"id":"hero","label":"Hero","visible":true,"order":1},
  {"id":"trust","label":"Trust bar","visible":true,"order":2},
  {"id":"featured","label":"Featured spotlight","visible":true,"order":3},
  {"id":"categories","label":"Categories","visible":true,"order":4},
  {"id":"occasions","label":"Occasions","visible":true,"order":5},
  {"id":"arrivals","label":"New arrivals","visible":true,"order":6},
  {"id":"bestsellers","label":"Best sellers","visible":true,"order":7},
  {"id":"trending","label":"Trending","visible":true,"order":8},
  {"id":"editors","label":"Editor picks","visible":true,"order":9},
  {"id":"recently","label":"Recently viewed","visible":true,"order":10},
  {"id":"recommended","label":"Recommended","visible":true,"order":11},
  {"id":"story","label":"Studio story","visible":true,"order":12},
  {"id":"faq","label":"FAQ","visible":true,"order":13},
  {"id":"newsletter","label":"Newsletter","visible":true,"order":14}
]'::jsonb;

alter table public.abandoned_carts add column if not exists recovery_status text not null default 'open';
alter table public.abandoned_carts add column if not exists last_contacted_at timestamptz;
alter table public.abandoned_carts add column if not exists recovery_channel text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'abandoned_carts_recovery_status_check'
  ) then
    alter table public.abandoned_carts
      add constraint abandoned_carts_recovery_status_check
      check (recovery_status in ('open', 'contacted', 'recovered', 'dismissed'));
  end if;
end;
$$;

alter table public.orders add column if not exists rider_name text;
alter table public.orders add column if not exists rider_phone text;
alter table public.orders add column if not exists rider_eta_start timestamptz;
alter table public.orders add column if not exists rider_eta_end timestamptz;
alter table public.orders add column if not exists fulfilment_method text not null default 'delivery';
alter table public.orders add column if not exists delivery_slot_date date;
alter table public.orders add column if not exists delivery_slot_window text;
alter table public.orders add column if not exists utm_source text;
alter table public.orders add column if not exists utm_medium text;
alter table public.orders add column if not exists utm_campaign text;
alter table public.orders add column if not exists referral_code text;
alter table public.orders add column if not exists split_shipment boolean not null default false;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'orders_fulfilment_method_check'
  ) then
    alter table public.orders
      add constraint orders_fulfilment_method_check
      check (fulfilment_method in ('delivery', 'pickup'));
  end if;
  if not exists (
    select 1 from pg_constraint where conname = 'orders_delivery_slot_window_check'
  ) then
    alter table public.orders
      add constraint orders_delivery_slot_window_check
      check (
        delivery_slot_window is null
        or delivery_slot_window in ('morning', 'afternoon', 'evening')
      );
  end if;
end;
$$;

create index if not exists orders_referral_code_idx on public.orders (referral_code) where referral_code is not null;
create index if not exists orders_utm_campaign_idx on public.orders (utm_campaign) where utm_campaign is not null;
create index if not exists orders_phone_created_idx on public.orders (phone, created_at desc);

-- ---------------------------------------------------------------------------
-- Artists, bundles, preorders, lookbook, access codes
-- ---------------------------------------------------------------------------

create table if not exists public.artists (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  bio text not null default '',
  image_url text,
  instagram text,
  twitter text,
  tiktok text,
  featured boolean not null default true,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.artists enable row level security;
drop policy if exists "Anyone can view published artists" on public.artists;
create policy "Anyone can view published artists"
on public.artists for select to anon, authenticated
using (published or (select public.is_staff()));
drop policy if exists "Admins manage artists" on public.artists;
create policy "Admins manage artists"
on public.artists for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));
grant select on public.artists to anon, authenticated;
grant insert, update, delete on public.artists to authenticated;

create table if not exists public.artist_products (
  artist_id uuid not null references public.artists(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  primary key (artist_id, product_id)
);
alter table public.artist_products enable row level security;
drop policy if exists "Anyone can view artist product links" on public.artist_products;
create policy "Anyone can view artist product links"
on public.artist_products for select to anon, authenticated
using (true);
drop policy if exists "Admins manage artist product links" on public.artist_products;
create policy "Admins manage artist product links"
on public.artist_products for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));
grant select on public.artist_products to anon, authenticated;
grant insert, update, delete on public.artist_products to authenticated;

create table if not exists public.merch_bundles (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text not null default '',
  artist_id uuid references public.artists(id) on delete set null,
  product_ids uuid[] not null default '{}',
  price numeric(10, 2) not null check (price > 0),
  edition_size integer,
  remaining integer,
  published boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.merch_bundles enable row level security;
drop policy if exists "Anyone can view published merch bundles" on public.merch_bundles;
create policy "Anyone can view published merch bundles"
on public.merch_bundles for select to anon, authenticated
using (published or (select public.is_staff()));
drop policy if exists "Admins manage merch bundles" on public.merch_bundles;
create policy "Admins manage merch bundles"
on public.merch_bundles for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));
grant select on public.merch_bundles to anon, authenticated;
grant insert, update, delete on public.merch_bundles to authenticated;

create table if not exists public.preorder_campaigns (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text not null default '',
  artist_id uuid references public.artists(id) on delete set null,
  product_id uuid references public.products(id) on delete set null,
  goal integer not null default 50 check (goal > 0),
  current_count integer not null default 0 check (current_count >= 0),
  ends_at timestamptz,
  published boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.preorder_campaigns enable row level security;
drop policy if exists "Anyone can view published preorder campaigns" on public.preorder_campaigns;
create policy "Anyone can view published preorder campaigns"
on public.preorder_campaigns for select to anon, authenticated
using (published or (select public.is_staff()));
drop policy if exists "Admins manage preorder campaigns" on public.preorder_campaigns;
create policy "Admins manage preorder campaigns"
on public.preorder_campaigns for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));
grant select on public.preorder_campaigns to anon, authenticated;
grant insert, update, delete on public.preorder_campaigns to authenticated;

create table if not exists public.lookbook_stories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  season text not null default 'Coastal',
  artist_id uuid references public.artists(id) on delete set null,
  cover_url text,
  published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.lookbook_stories enable row level security;
drop policy if exists "Anyone can view published lookbook stories" on public.lookbook_stories;
create policy "Anyone can view published lookbook stories"
on public.lookbook_stories for select to anon, authenticated
using (published or (select public.is_staff()));
drop policy if exists "Admins manage lookbook stories" on public.lookbook_stories;
create policy "Admins manage lookbook stories"
on public.lookbook_stories for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));
grant select on public.lookbook_stories to anon, authenticated;
grant insert, update, delete on public.lookbook_stories to authenticated;

create table if not exists public.lookbook_slides (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.lookbook_stories(id) on delete cascade,
  image_url text not null,
  caption text not null default '',
  sort_order integer not null default 0
);
alter table public.lookbook_slides enable row level security;
drop policy if exists "Anyone can view lookbook slides" on public.lookbook_slides;
create policy "Anyone can view lookbook slides"
on public.lookbook_slides for select to anon, authenticated
using (
  exists (
    select 1 from public.lookbook_stories story
    where story.id = story_id
      and (story.published or (select public.is_staff()))
  )
);
drop policy if exists "Admins manage lookbook slides" on public.lookbook_slides;
create policy "Admins manage lookbook slides"
on public.lookbook_slides for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));
grant select on public.lookbook_slides to anon, authenticated;
grant insert, update, delete on public.lookbook_slides to authenticated;
create index if not exists lookbook_slides_story_idx on public.lookbook_slides (story_id, sort_order);

create table if not exists public.lookbook_hotspots (
  id uuid primary key default gen_random_uuid(),
  slide_id uuid not null references public.lookbook_slides(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  x_percent numeric(5, 2) not null check (x_percent >= 0 and x_percent <= 100),
  y_percent numeric(5, 2) not null check (y_percent >= 0 and y_percent <= 100)
);
alter table public.lookbook_hotspots enable row level security;
drop policy if exists "Anyone can view lookbook hotspots" on public.lookbook_hotspots;
create policy "Anyone can view lookbook hotspots"
on public.lookbook_hotspots for select to anon, authenticated
using (true);
drop policy if exists "Admins manage lookbook hotspots" on public.lookbook_hotspots;
create policy "Admins manage lookbook hotspots"
on public.lookbook_hotspots for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));
grant select on public.lookbook_hotspots to anon, authenticated;
grant insert, update, delete on public.lookbook_hotspots to authenticated;

create table if not exists public.early_access_codes (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  label text not null default 'Fan club',
  drop_id uuid references public.mars_drops(id) on delete cascade,
  artist_id uuid references public.artists(id) on delete set null,
  max_uses integer,
  use_count integer not null default 0,
  active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.early_access_codes enable row level security;
drop policy if exists "Admins manage early access codes" on public.early_access_codes;
create policy "Admins manage early access codes"
on public.early_access_codes for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));
grant select, insert, update, delete on public.early_access_codes to authenticated;

-- ---------------------------------------------------------------------------
-- Wishlist shares, WhatsApp reminders, shipping events, referrals
-- ---------------------------------------------------------------------------

create table if not exists public.wishlist_shares (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  token text unique not null,
  title text not null default 'MARS & CO. wishlist',
  product_ids uuid[] not null default '{}',
  created_at timestamptz not null default now()
);
alter table public.wishlist_shares enable row level security;
drop policy if exists "Customers manage their wishlist shares" on public.wishlist_shares;
create policy "Customers manage their wishlist shares"
on public.wishlist_shares for all to authenticated
using (user_id = (select auth.uid()) or (select public.is_staff()))
with check (user_id = (select auth.uid()) or (select public.is_staff()));
grant select, insert, update, delete on public.wishlist_shares to authenticated;
create index if not exists wishlist_shares_user_idx on public.wishlist_shares (user_id);

create table if not exists public.whatsapp_reminders (
  id uuid primary key default gen_random_uuid(),
  drop_id uuid references public.mars_drops(id) on delete cascade,
  phone text not null,
  consent boolean not null default false,
  created_at timestamptz not null default now(),
  check (consent = true and length(btrim(phone)) >= 9)
);
alter table public.whatsapp_reminders enable row level security;
drop policy if exists "Anyone can opt in to WhatsApp drop reminders" on public.whatsapp_reminders;
create policy "Anyone can opt in to WhatsApp drop reminders"
on public.whatsapp_reminders for insert to anon, authenticated
with check (consent = true);
drop policy if exists "Staff can view WhatsApp reminders" on public.whatsapp_reminders;
create policy "Staff can view WhatsApp reminders"
on public.whatsapp_reminders for select to authenticated
using ((select public.is_staff()));
grant insert on public.whatsapp_reminders to anon, authenticated;
grant select on public.whatsapp_reminders to authenticated;

create table if not exists public.shipping_update_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  milestone text not null check (milestone in ('packed', 'dispatched', 'out_for_delivery', 'delivered')),
  message text not null,
  sent_via text not null default 'whatsapp',
  actor_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.shipping_update_events enable row level security;
drop policy if exists "Staff manage shipping update events" on public.shipping_update_events;
create policy "Staff manage shipping update events"
on public.shipping_update_events for all to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));
drop policy if exists "Customers view shipping updates for their orders" on public.shipping_update_events;
create policy "Customers view shipping updates for their orders"
on public.shipping_update_events for select to authenticated
using (
  exists (
    select 1 from public.orders
    where orders.id = order_id
      and orders.user_id = (select auth.uid())
  )
);
grant select, insert on public.shipping_update_events to authenticated;
create index if not exists shipping_update_events_order_idx on public.shipping_update_events (order_id, created_at desc);

create table if not exists public.ambassador_codes (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  campus text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.ambassador_codes enable row level security;
drop policy if exists "Anyone can read active ambassador codes" on public.ambassador_codes;
create policy "Anyone can read active ambassador codes"
on public.ambassador_codes for select to anon, authenticated
using (active or (select public.is_staff()));
drop policy if exists "Admins manage ambassador codes" on public.ambassador_codes;
create policy "Admins manage ambassador codes"
on public.ambassador_codes for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));
grant select on public.ambassador_codes to anon, authenticated;
grant insert, update, delete on public.ambassador_codes to authenticated;

create table if not exists public.order_shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  kind text not null check (kind in ('ready_to_wear', 'custom')),
  status text not null default 'pending',
  tracking_note text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.order_shipments enable row level security;
drop policy if exists "Staff manage order shipments" on public.order_shipments;
create policy "Staff manage order shipments"
on public.order_shipments for all to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));
drop policy if exists "Customers view their order shipments" on public.order_shipments;
create policy "Customers view their order shipments"
on public.order_shipments for select to authenticated
using (
  exists (
    select 1 from public.orders
    where orders.id = order_id
      and orders.user_id = (select auth.uid())
  )
);
grant select, insert, update on public.order_shipments to authenticated;
create index if not exists order_shipments_order_idx on public.order_shipments (order_id);

-- ---------------------------------------------------------------------------
-- Analytics, fraud, audit, webhooks
-- ---------------------------------------------------------------------------

create table if not exists public.funnel_events (
  id uuid primary key default gen_random_uuid(),
  event_name text not null check (event_name in ('product_view', 'add_to_cart', 'checkout_start', 'order_paid')),
  session_id text,
  product_id uuid,
  order_id uuid,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  referral_code text,
  created_at timestamptz not null default now()
);
alter table public.funnel_events enable row level security;
drop policy if exists "Anyone can record funnel events" on public.funnel_events;
create policy "Anyone can record funnel events"
on public.funnel_events for insert to anon, authenticated
with check (event_name in ('product_view', 'add_to_cart', 'checkout_start', 'order_paid'));
drop policy if exists "Staff can read funnel events" on public.funnel_events;
create policy "Staff can read funnel events"
on public.funnel_events for select to authenticated
using ((select public.is_staff()));
grant insert on public.funnel_events to anon, authenticated;
grant select on public.funnel_events to authenticated;
create index if not exists funnel_events_name_created_idx on public.funnel_events (event_name, created_at desc);

create table if not exists public.fraud_flags (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete cascade,
  reason text not null,
  severity text not null default 'medium' check (severity in ('low', 'medium', 'high')),
  status text not null default 'open' check (status in ('open', 'reviewed', 'cleared')),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.fraud_flags enable row level security;
drop policy if exists "Staff manage fraud flags" on public.fraud_flags;
create policy "Staff manage fraud flags"
on public.fraud_flags for all to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));
grant select, insert, update on public.fraud_flags to authenticated;

create table if not exists public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  actor_email text,
  action text not null,
  target_type text not null,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.admin_audit_log enable row level security;
drop policy if exists "Staff read audit log" on public.admin_audit_log;
create policy "Staff read audit log"
on public.admin_audit_log for select to authenticated
using ((select public.is_staff()));
drop policy if exists "Staff write audit log" on public.admin_audit_log;
create policy "Staff write audit log"
on public.admin_audit_log for insert to authenticated
with check ((select public.is_staff()) and actor_id = (select auth.uid()));
grant select, insert on public.admin_audit_log to authenticated;
create index if not exists admin_audit_log_created_idx on public.admin_audit_log (created_at desc);

create table if not exists public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'paystack',
  event_name text,
  reference text,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'received' check (status in ('received', 'processed', 'failed', 'replayed')),
  error_message text,
  created_at timestamptz not null default now(),
  processed_at timestamptz
);
alter table public.webhook_events enable row level security;
drop policy if exists "Staff manage webhook events" on public.webhook_events;
create policy "Staff manage webhook events"
on public.webhook_events for all to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));
grant select, insert, update on public.webhook_events to authenticated;
create index if not exists webhook_events_created_idx on public.webhook_events (created_at desc);

drop policy if exists "Staff can view abandoned carts" on public.abandoned_carts;
create policy "Staff can view abandoned carts"
on public.abandoned_carts for select to authenticated
using ((select public.is_staff()) or user_id = (select auth.uid()));
drop policy if exists "Staff can update abandoned carts" on public.abandoned_carts;
create policy "Staff can update abandoned carts"
on public.abandoned_carts for update to authenticated
using ((select public.is_staff()) or user_id = (select auth.uid()))
with check ((select public.is_staff()) or user_id = (select auth.uid()));
grant select, insert, update on public.abandoned_carts to authenticated;

-- ---------------------------------------------------------------------------
-- Functions
-- ---------------------------------------------------------------------------

create or replace function public.delivery_zone_fee(p_zone text)
returns numeric
language sql
immutable
set search_path = public
as $$
  select case lower(coalesce(p_zone, ''))
    when 'accra' then 25
    when 'tema' then 30
    when 'kumasi' then 45
    when 'takoradi' then 50
    when 'central' then 0
    when 'pickup' then 0
    else 60
  end;
$$;
grant execute on function public.delivery_zone_fee(text) to anon, authenticated;

create or replace function public.create_order(
  p_items jsonb,
  p_customer_name text,
  p_phone text,
  p_address text,
  p_city text,
  p_region text,
  p_delivery_notes text default '',
  p_delivery_zone text default null,
  p_digital_address text default null,
  p_payment_method text default 'paystack'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_order_id uuid;
  v_subtotal numeric(10, 2);
  v_product_fee numeric(10, 2);
  v_zone_fee numeric(10, 2);
  v_delivery_fee numeric(10, 2);
  v_total numeric(10, 2);
  v_method text := lower(coalesce(nullif(btrim(p_payment_method), ''), 'paystack'));
  v_zone text := lower(coalesce(p_delivery_zone, ''));
begin
  if v_user_id is null then
    raise exception 'You must be signed in to place an order.';
  end if;
  if v_method not in ('paystack', 'bank_transfer') then
    raise exception 'Choose Paystack or bank transfer.';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Order items must be a non-empty array.';
  end if;
  if jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 100 then
    raise exception 'Order must contain between 1 and 100 item lines.';
  end if;
  if nullif(btrim(p_customer_name), '') is null
    or nullif(btrim(p_phone), '') is null
    or nullif(btrim(p_address), '') is null
    or nullif(btrim(p_city), '') is null
    or nullif(btrim(p_region), '') is null then
    raise exception 'Complete all required delivery details.';
  end if;
  if exists (
    select 1
    from jsonb_to_recordset(p_items) as item(product_id uuid, quantity integer, size text)
    where item.product_id is null
      or item.quantity is null
      or item.quantity < 1
      or item.quantity > 100
      or nullif(btrim(item.size), '') is null
      or length(btrim(item.size)) > 32
  ) then
    raise exception 'Order item IDs, sizes and quantities are invalid.';
  end if;
  if exists (
    select 1
    from jsonb_to_recordset(p_items) as item(product_id uuid, quantity integer, size text)
    left join public.products as product on product.id = item.product_id
    where product.id is null or not product.is_active
  ) then
    raise exception 'One or more products are no longer available.';
  end if;

  select
    coalesce(sum(product.price * item.quantity), 0),
    coalesce(max(product.delivery_fee), 0)
  into v_subtotal, v_product_fee
  from jsonb_to_recordset(p_items) as item(product_id uuid, quantity integer, size text)
  join public.products as product on product.id = item.product_id;

  v_zone_fee := case
    when nullif(btrim(p_delivery_zone), '') is null then v_product_fee
    else public.delivery_zone_fee(p_delivery_zone)
  end;
  v_delivery_fee := case
    when v_zone in ('central', 'pickup') then 0
    else greatest(v_product_fee, v_zone_fee)
  end;
  v_total := v_subtotal + v_delivery_fee;
  if v_total <= 0 then
    raise exception 'Order total must be greater than zero.';
  end if;

  insert into public.orders (
    user_id, total, delivery_fee, customer_name, phone,
    address, city, region, delivery_notes, payment_method,
    delivery_zone, digital_address, payment_status, fulfilment_method
  ) values (
    v_user_id, v_total, v_delivery_fee, btrim(p_customer_name), btrim(p_phone),
    btrim(p_address), btrim(p_city), btrim(p_region), coalesce(p_delivery_notes, ''),
    v_method, nullif(btrim(p_delivery_zone), ''), nullif(btrim(p_digital_address), ''),
    'pending', case when v_zone = 'pickup' then 'pickup' else 'delivery' end
  ) returning id into v_order_id;

  insert into public.order_items (
    order_id, product_id, product_name, unit_price, quantity, size
  )
  select
    v_order_id, product.id, product.name, product.price,
    sum(item.quantity)::integer, btrim(item.size)
  from jsonb_to_recordset(p_items) as item(product_id uuid, quantity integer, size text)
  join public.products as product on product.id = item.product_id
  group by product.id, product.name, product.price, btrim(item.size);

  if v_method = 'bank_transfer' then
    update public.orders
    set bank_transfer_reference = 'MC-' || upper(substr(replace(v_order_id::text, '-', ''), 1, 10))
    where id = v_order_id;
  end if;

  return v_order_id;
end;
$$;
revoke all on function public.create_order(jsonb, text, text, text, text, text, text, text, text, text) from public;
grant execute on function public.create_order(jsonb, text, text, text, text, text, text, text, text, text) to authenticated;

create or replace function public.create_guest_order(
  p_items jsonb,
  p_customer_name text,
  p_phone text,
  p_email text,
  p_address text,
  p_city text,
  p_region text,
  p_delivery_notes text default '',
  p_delivery_zone text default null,
  p_digital_address text default null,
  p_payment_method text default 'paystack'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  v_subtotal numeric(10, 2);
  v_product_fee numeric(10, 2);
  v_zone_fee numeric(10, 2);
  v_delivery_fee numeric(10, 2);
  v_total numeric(10, 2);
  v_method text := lower(coalesce(nullif(btrim(p_payment_method), ''), 'paystack'));
  v_zone text := lower(coalesce(p_delivery_zone, ''));
begin
  if nullif(btrim(p_email), '') is null or position('@' in p_email) = 0 then
    raise exception 'Enter a valid email address for guest checkout.';
  end if;
  if v_method not in ('paystack', 'bank_transfer') then
    raise exception 'Choose Paystack or bank transfer.';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Order items must be a non-empty array.';
  end if;
  if jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 100 then
    raise exception 'Order must contain between 1 and 100 item lines.';
  end if;
  if nullif(btrim(p_customer_name), '') is null
    or nullif(btrim(p_phone), '') is null
    or nullif(btrim(p_address), '') is null
    or nullif(btrim(p_city), '') is null
    or nullif(btrim(p_region), '') is null then
    raise exception 'Complete all required delivery details.';
  end if;
  if exists (
    select 1
    from jsonb_to_recordset(p_items) as item(product_id uuid, quantity integer, size text)
    where item.product_id is null
      or item.quantity is null
      or item.quantity < 1
      or item.quantity > 100
      or nullif(btrim(item.size), '') is null
  ) then
    raise exception 'Order item IDs, sizes and quantities are invalid.';
  end if;
  if exists (
    select 1
    from jsonb_to_recordset(p_items) as item(product_id uuid, quantity integer, size text)
    left join public.products as product on product.id = item.product_id
    where product.id is null or not product.is_active
  ) then
    raise exception 'One or more products are no longer available.';
  end if;

  select
    coalesce(sum(product.price * item.quantity), 0),
    coalesce(max(product.delivery_fee), 0)
  into v_subtotal, v_product_fee
  from jsonb_to_recordset(p_items) as item(product_id uuid, quantity integer, size text)
  join public.products as product on product.id = item.product_id;

  v_zone_fee := case
    when nullif(btrim(p_delivery_zone), '') is null then v_product_fee
    else public.delivery_zone_fee(p_delivery_zone)
  end;
  v_delivery_fee := case
    when v_zone in ('central', 'pickup') then 0
    else greatest(v_product_fee, v_zone_fee)
  end;
  v_total := v_subtotal + v_delivery_fee;

  insert into public.orders (
    user_id, guest_email, guest_access_token, total, delivery_fee,
    customer_name, phone, address, city, region, delivery_notes,
    payment_method, delivery_zone, digital_address, payment_status, fulfilment_method
  ) values (
    null, lower(btrim(p_email)), v_token, v_total, v_delivery_fee,
    btrim(p_customer_name), btrim(p_phone), btrim(p_address), btrim(p_city),
    btrim(p_region), coalesce(p_delivery_notes, ''), v_method,
    nullif(btrim(p_delivery_zone), ''), nullif(btrim(p_digital_address), ''),
    'pending', case when v_zone = 'pickup' then 'pickup' else 'delivery' end
  ) returning id into v_order_id;

  insert into public.order_items (
    order_id, product_id, product_name, unit_price, quantity, size
  )
  select
    v_order_id, product.id, product.name, product.price,
    sum(item.quantity)::integer, btrim(item.size)
  from jsonb_to_recordset(p_items) as item(product_id uuid, quantity integer, size text)
  join public.products as product on product.id = item.product_id
  group by product.id, product.name, product.price, btrim(item.size);

  if v_method = 'bank_transfer' then
    update public.orders
    set bank_transfer_reference = 'MC-' || upper(substr(replace(v_order_id::text, '-', ''), 1, 10))
    where id = v_order_id;
  end if;

  return jsonb_build_object('order_id', v_order_id, 'guest_token', v_token);
end;
$$;
revoke all on function public.create_guest_order(jsonb, text, text, text, text, text, text, text, text, text, text) from public;
grant execute on function public.create_guest_order(jsonb, text, text, text, text, text, text, text, text, text, text) to anon, authenticated;

create or replace function public.attach_order_ops(
  p_order_id uuid,
  p_guest_token text default null,
  p_slot_date date default null,
  p_slot_window text default null,
  p_utm_source text default null,
  p_utm_medium text default null,
  p_utm_campaign text default null,
  p_referral_code text default null
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
begin
  select * into v_order from public.orders where id = p_order_id;
  if not found then
    return false;
  end if;
  if v_order.user_id is not null then
    if auth.uid() is distinct from v_order.user_id and not public.is_staff() then
      return false;
    end if;
  elsif coalesce(p_guest_token, '') = '' or v_order.guest_access_token is distinct from p_guest_token then
    return false;
  end if;

  update public.orders
  set delivery_slot_date = coalesce(p_slot_date, delivery_slot_date),
      delivery_slot_window = case
        when p_slot_window in ('morning', 'afternoon', 'evening') then p_slot_window
        else delivery_slot_window
      end,
      utm_source = coalesce(nullif(btrim(p_utm_source), ''), utm_source),
      utm_medium = coalesce(nullif(btrim(p_utm_medium), ''), utm_medium),
      utm_campaign = coalesce(nullif(btrim(p_utm_campaign), ''), utm_campaign),
      referral_code = coalesce(nullif(upper(btrim(p_referral_code)), ''), referral_code)
  where id = p_order_id;

  return true;
end;
$$;
revoke all on function public.attach_order_ops(uuid, text, date, text, text, text, text, text) from public;
grant execute on function public.attach_order_ops(uuid, text, date, text, text, text, text, text) to anon, authenticated;

create or replace function public.track_order(
  p_order_id uuid,
  p_phone text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_shipments jsonb;
begin
  select * into v_order
  from public.orders
  where id = p_order_id
    and regexp_replace(phone, '\D', '', 'g') = regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');

  if not found then
    return null;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'kind', kind,
    'status', status,
    'tracking_note', tracking_note
  ) order by kind), '[]'::jsonb)
  into v_shipments
  from public.order_shipments
  where order_id = v_order.id;

  return jsonb_build_object(
    'id', v_order.id,
    'status', v_order.status,
    'payment_status', v_order.payment_status,
    'payment_method', v_order.payment_method,
    'created_at', v_order.created_at,
    'city', v_order.city,
    'region', v_order.region,
    'delivery_zone', v_order.delivery_zone,
    'fulfilment_method', v_order.fulfilment_method,
    'rider_name', v_order.rider_name,
    'rider_phone', v_order.rider_phone,
    'rider_eta_start', v_order.rider_eta_start,
    'rider_eta_end', v_order.rider_eta_end,
    'delivery_slot_date', v_order.delivery_slot_date,
    'delivery_slot_window', v_order.delivery_slot_window,
    'split_shipment', v_order.split_shipment,
    'shipments', v_shipments
  );
end;
$$;
revoke all on function public.track_order(uuid, text) from public;
grant execute on function public.track_order(uuid, text) to anon, authenticated;

create or replace function public.public_homepage_sections()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(homepage_sections, '[]'::jsonb)
  from public.store_settings
  where id = 1;
$$;
revoke all on function public.public_homepage_sections() from public;
grant execute on function public.public_homepage_sections() to anon, authenticated;

create or replace function public.redeem_early_access_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.early_access_codes%rowtype;
begin
  select * into v_row
  from public.early_access_codes
  where upper(code) = upper(btrim(p_code))
    and active
    and (expires_at is null or expires_at > now())
    and (max_uses is null or use_count < max_uses);

  if not found then
    raise exception 'That early-access code is not valid.';
  end if;

  update public.early_access_codes
  set use_count = use_count + 1
  where id = v_row.id;

  return jsonb_build_object(
    'code', v_row.code,
    'label', v_row.label,
    'drop_id', v_row.drop_id,
    'artist_id', v_row.artist_id
  );
end;
$$;
revoke all on function public.redeem_early_access_code(text) from public;
grant execute on function public.redeem_early_access_code(text) to anon, authenticated;

create or replace function public.create_wishlist_share(p_title text default 'MARS & CO. wishlist')
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_token text := replace(gen_random_uuid()::text, '-', '');
  v_ids uuid[];
begin
  if v_user is null then
    raise exception 'Sign in to share a wishlist.';
  end if;
  select coalesce(array_agg(product_id), '{}') into v_ids
  from public.wishlist_items
  where user_id = v_user;
  insert into public.wishlist_shares (user_id, token, title, product_ids)
  values (v_user, v_token, coalesce(nullif(btrim(p_title), ''), 'MARS & CO. wishlist'), v_ids);
  return v_token;
end;
$$;
revoke all on function public.create_wishlist_share(text) from public, anon;
grant execute on function public.create_wishlist_share(text) to authenticated;

create or replace function public.get_shared_wishlist(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_share public.wishlist_shares%rowtype;
  v_products jsonb;
begin
  select * into v_share
  from public.wishlist_shares
  where token = btrim(p_token);
  if not found then
    return null;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', product.id,
    'name', product.name,
    'price', product.price,
    'image_url', product.image_url,
    'category', product.category
  )), '[]'::jsonb)
  into v_products
  from public.products product
  where product.id = any (v_share.product_ids)
    and product.is_active;
  return jsonb_build_object(
    'title', v_share.title,
    'products', v_products
  );
end;
$$;
revoke all on function public.get_shared_wishlist(text) from public;
grant execute on function public.get_shared_wishlist(text) to anon, authenticated;

create or replace function public.award_loyalty_points(
  p_user_id uuid,
  p_points integer,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_user_id is null or p_points <= 0 then
    return;
  end if;
  insert into public.loyalty_accounts (user_id, points, lifetime_points)
  values (p_user_id, p_points, p_points)
  on conflict (user_id) do update
    set points = public.loyalty_accounts.points + excluded.points,
        lifetime_points = public.loyalty_accounts.lifetime_points + excluded.lifetime_points,
        updated_at = now();
  insert into public.loyalty_ledger (user_id, points, reason)
  values (p_user_id, p_points, p_reason);
end;
$$;
revoke all on function public.award_loyalty_points(uuid, integer, text) from public, anon, authenticated;
revoke all on function public.award_review_loyalty() from public, anon, authenticated;
revoke all on function public.award_community_loyalty() from public, anon, authenticated;

create or replace function public.award_review_loyalty()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.verified_purchase then
    perform public.award_loyalty_points(new.user_id, 25, 'Verified review');
  end if;
  return new;
end;
$$;
drop trigger if exists product_reviews_award_loyalty on public.product_reviews;
create trigger product_reviews_award_loyalty
after insert on public.product_reviews
for each row execute function public.award_review_loyalty();

create or replace function public.award_community_loyalty()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'approved' and old.status is distinct from 'approved' and new.user_id is not null then
    perform public.award_loyalty_points(new.user_id, 40, 'Approved community photo');
  end if;
  return new;
end;
$$;
drop trigger if exists community_photos_award_loyalty on public.community_photos;
create trigger community_photos_award_loyalty
after update on public.community_photos
for each row execute function public.award_community_loyalty();

create or replace function public.record_funnel_event(
  p_event_name text,
  p_session_id text default null,
  p_product_id uuid default null,
  p_order_id uuid default null,
  p_utm_source text default null,
  p_utm_medium text default null,
  p_utm_campaign text default null,
  p_referral_code text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_event_name not in ('product_view', 'add_to_cart', 'checkout_start', 'order_paid') then
    raise exception 'Unknown funnel event.';
  end if;
  insert into public.funnel_events (
    event_name, session_id, product_id, order_id,
    utm_source, utm_medium, utm_campaign, referral_code
  ) values (
    p_event_name, p_session_id, p_product_id, p_order_id,
    p_utm_source, p_utm_medium, p_utm_campaign, p_referral_code
  );
end;
$$;
revoke all on function public.record_funnel_event(text, text, uuid, uuid, text, text, text, text) from public;
grant execute on function public.record_funnel_event(text, text, uuid, uuid, text, text, text, text) to anon, authenticated;

create or replace function public.flag_order_risk(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_recent integer;
  v_failed integer;
begin
  select * into v_order from public.orders where id = p_order_id;
  if not found then
    return;
  end if;

  select count(*) into v_recent
  from public.orders
  where phone = v_order.phone
    and created_at > now() - interval '2 hours';

  select count(*) into v_failed
  from public.orders
  where phone = v_order.phone
    and payment_status = 'failed'
    and created_at > now() - interval '24 hours';

  if v_recent >= 3 then
    insert into public.fraud_flags (order_id, reason, severity, details)
    values (p_order_id, 'High order velocity', 'high', jsonb_build_object('recent_orders', v_recent));
  end if;
  if v_failed >= 2 then
    insert into public.fraud_flags (order_id, reason, severity, details)
    values (p_order_id, 'Repeated failed payments', 'medium', jsonb_build_object('failed_payments', v_failed));
  end if;
  if coalesce(v_order.discount_amount, 0) > 0 and v_recent >= 2 then
    insert into public.fraud_flags (order_id, reason, severity, details)
    values (p_order_id, 'Discount abuse pattern', 'medium', jsonb_build_object('discount_amount', v_order.discount_amount));
  end if;
end;
$$;
revoke all on function public.flag_order_risk(uuid) from public;
grant execute on function public.flag_order_risk(uuid) to anon, authenticated;

-- Seed featured Ghana artists and campaign content. Product links are attached when matching merch exists.
insert into public.artists (slug, name, bio, instagram, featured, published)
values
  ('blacko', 'Blacko', 'Accra artist capsule with heavyweight tees and numbered tour pieces.', '@blacko', true, true),
  ('sza', 'SZA', 'Limited merch stories cut for late sets and coastal weekends.', '@sza', true, true),
  ('ara-the-jay', 'ARA / The Jay', 'Creator collaboration with studio graphics and small-batch drops.', '@arathejay', true, true),
  ('maname-pee', 'Maname / Pee', 'Tour merch and lookbook stories from the MARS studio floor.', '@manamepee', true, true)
on conflict (slug) do nothing;

insert into public.merch_bundles (slug, title, description, price, edition_size, remaining, published)
values
  ('blacko-tour-pack', 'Blacko Tour Pack', 'Numbered tee, tote, and sticker sheet from the Accra tour run.', 280, 40, 17, true),
  ('jay-studio-bundle', 'ARA / The Jay Studio Bundle', 'Two creator pieces with remaining edition count.', 320, 30, 11, true)
on conflict (slug) do nothing;

insert into public.preorder_campaigns (slug, title, description, goal, current_count, published)
values
  ('blacko-preorder', 'Blacko print-run preorder', 'Production starts when the Accra fan goal is reached.', 80, 46, true),
  ('pee-capsule-preorder', 'Maname / Pee capsule preorder', 'Help unlock the next small-batch print run.', 60, 28, true)
on conflict (slug) do nothing;

insert into public.lookbook_stories (slug, title, season, cover_url, published, sort_order)
values
  ('harmattan-coast', 'Harmattan Coast', 'Harmattan 2026', '/hero/campaign.PNG', true, 1),
  ('artist-floor', 'Artist Floor Stories', 'Tour 2026', '/hero/campaign.PNG', true, 2)
on conflict (slug) do nothing;

insert into public.early_access_codes (code, label, active)
values
  ('FANCLUB', 'Fan club early access', true),
  ('BLACKO', 'Blacko fan vault', true)
on conflict (code) do nothing;

insert into public.ambassador_codes (code, name, campus, active)
values
  ('UGLEGON', 'Legon studio ambassador', 'University of Ghana', true),
  ('KNUST', 'Kumasi campus ambassador', 'KNUST', true)
on conflict (code) do nothing;

notify pgrst, 'reload schema';
