-- Wave 3: Ghana-focused scale features for MARS & CO.
-- Safe to re-run. No international shipping, customs, diaspora, or cross-border objects.

-- ---------------------------------------------------------------------------
-- Catalog, orders, profiles, settings
-- ---------------------------------------------------------------------------

alter table public.products add column if not exists members_only boolean not null default false;
alter table public.products add column if not exists publish_at timestamptz;
alter table public.products add column if not exists unpublish_at timestamptz;
alter table public.products add column if not exists royalty_percent numeric(5, 2) not null default 0;
alter table public.products add column if not exists is_mystery_box boolean not null default false;
alter table public.products add column if not exists secret_colourway text;

alter table public.profiles add column if not exists store_credit_balance numeric(10, 2) not null default 0;
alter table public.profiles add column if not exists greeting_locale text not null default 'en';
alter table public.profiles add column if not exists sms_opt_in boolean not null default false;
alter table public.profiles add column if not exists handle text;

alter table public.orders add column if not exists delivery_proof_url text;
alter table public.orders add column if not exists store_credit_used numeric(10, 2) not null default 0;
alter table public.orders add column if not exists sms_fallback boolean not null default false;

alter table public.store_settings add column if not exists holiday_mode boolean not null default false;
alter table public.store_settings add column if not exists holiday_message text not null default 'Studio holiday: processing takes a little longer across Ghana.';
alter table public.store_settings add column if not exists holiday_lead_days integer not null default 3;
alter table public.store_settings add column if not exists sms_fallback_enabled boolean not null default false;

alter table public.aftercare_requests add column if not exists exchange_slip text;
alter table public.aftercare_requests add column if not exists exchange_instructions text;

alter table public.community_photos add column if not exists social_handle text;
alter table public.community_photos add column if not exists social_network text;
alter table public.community_photos add column if not exists imported boolean not null default false;
drop policy if exists "Staff import community photos" on public.community_photos;
create policy "Staff import community photos"
on public.community_photos for insert to authenticated
with check ((select public.is_staff()));
drop policy if exists "Staff update community photos" on public.community_photos;
create policy "Staff update community photos"
on public.community_photos for update to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_greeting_locale_check') then
    alter table public.profiles
      add constraint profiles_greeting_locale_check
      check (greeting_locale in ('en', 'tw', 'gaa', 'ee'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'profiles_store_credit_balance_check') then
    alter table public.profiles
      add constraint profiles_store_credit_balance_check
      check (store_credit_balance >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_royalty_percent_check') then
    alter table public.products
      add constraint products_royalty_percent_check
      check (royalty_percent >= 0 and royalty_percent <= 80);
  end if;
end;
$$;

create index if not exists products_publish_window_idx on public.products (is_active, publish_at, unpublish_at);
create index if not exists products_members_only_idx on public.products (members_only) where members_only = true;

drop policy if exists "Anyone can view active products" on public.products;
create policy "Anyone can view active products"
on public.products
for select
to anon, authenticated
using (
  (
    is_active
    and (publish_at is null or publish_at <= now())
    and (unpublish_at is null or unpublish_at > now())
  )
  or (select public.is_staff())
);

-- ---------------------------------------------------------------------------
-- Artist royalties, collab splits, authenticity, digital perks
-- ---------------------------------------------------------------------------

create table if not exists public.artist_collab_splits (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete cascade,
  bundle_id uuid references public.merch_bundles(id) on delete cascade,
  artist_id uuid not null references public.artists(id) on delete cascade,
  split_percent numeric(5, 2) not null check (split_percent > 0 and split_percent <= 100),
  created_at timestamptz not null default now(),
  check (product_id is not null or bundle_id is not null)
);
alter table public.artist_collab_splits enable row level security;
drop policy if exists "Staff manage collab splits" on public.artist_collab_splits;
create policy "Staff manage collab splits"
on public.artist_collab_splits for all to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));
grant select, insert, update, delete on public.artist_collab_splits to authenticated;
create index if not exists artist_collab_splits_product_idx on public.artist_collab_splits (product_id);

create table if not exists public.artist_royalties (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.artists(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  order_item_id uuid references public.order_items(id) on delete set null,
  gross_amount numeric(10, 2) not null check (gross_amount >= 0),
  royalty_amount numeric(10, 2) not null check (royalty_amount >= 0),
  split_percent numeric(5, 2) not null default 100,
  status text not null default 'accrued' check (status in ('accrued', 'exported', 'paid')),
  created_at timestamptz not null default now(),
  unique (order_id, artist_id, product_id)
);
alter table public.artist_royalties enable row level security;
drop policy if exists "Staff manage artist royalties" on public.artist_royalties;
create policy "Staff manage artist royalties"
on public.artist_royalties for all to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));
drop policy if exists "Creators view their royalties" on public.artist_royalties;
create policy "Creators view their royalties"
on public.artist_royalties for select to authenticated
using (
  exists (
    select 1 from public.artists
    where artists.id = artist_id
      and artists.slug = coalesce((select handle from public.profiles where id = (select auth.uid())), '')
  )
  or (select public.is_staff())
);
grant select, insert, update on public.artist_royalties to authenticated;
create index if not exists artist_royalties_artist_idx on public.artist_royalties (artist_id, created_at desc);
create index if not exists artist_royalties_order_idx on public.artist_royalties (order_id);

create table if not exists public.authenticity_tags (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  product_id uuid references public.products(id) on delete set null,
  artist_id uuid references public.artists(id) on delete set null,
  edition_number integer,
  batch_code text not null default '',
  verification_count integer not null default 0 check (verification_count >= 0),
  last_verified_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.authenticity_tags enable row level security;
drop policy if exists "Staff manage authenticity tags" on public.authenticity_tags;
create policy "Staff manage authenticity tags"
on public.authenticity_tags for all to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));
grant select, insert, update, delete on public.authenticity_tags to authenticated;

create table if not exists public.digital_perks (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  title text not null,
  perk_kind text not null check (perk_kind in ('download', 'audio_code', 'vinyl_note')),
  payload text not null,
  created_at timestamptz not null default now()
);
alter table public.digital_perks enable row level security;
drop policy if exists "Staff manage digital perks" on public.digital_perks;
create policy "Staff manage digital perks"
on public.digital_perks for all to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));
grant select, insert, update, delete on public.digital_perks to authenticated;
drop policy if exists "Customers read digital perk catalog" on public.digital_perks;
create policy "Customers read digital perk catalog"
on public.digital_perks for select to authenticated
using (true);

create table if not exists public.digital_perk_unlocks (
  id uuid primary key default gen_random_uuid(),
  perk_id uuid not null references public.digital_perks(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  unique (perk_id, user_id, order_id)
);
alter table public.digital_perk_unlocks enable row level security;
drop policy if exists "Customers view their perk unlocks" on public.digital_perk_unlocks;
create policy "Customers view their perk unlocks"
on public.digital_perk_unlocks for select to authenticated
using (user_id = (select auth.uid()) or (select public.is_staff()));
grant select on public.digital_perk_unlocks to authenticated;

-- ---------------------------------------------------------------------------
-- Group buy, SMS, drop Q&A, store credit, fit, badges, gifts, mystery, merch box
-- ---------------------------------------------------------------------------

create table if not exists public.group_buys (
  id uuid primary key default gen_random_uuid(),
  token text unique not null,
  creator_id uuid references auth.users(id) on delete set null,
  title text not null default 'Campus group order',
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  unit_price numeric(10, 2) not null check (unit_price > 0),
  status text not null default 'open' check (status in ('open', 'locked', 'closed')),
  created_at timestamptz not null default now()
);
alter table public.group_buys enable row level security;
drop policy if exists "Anyone can view open group buys" on public.group_buys;
create policy "Anyone can view open group buys"
on public.group_buys for select to anon, authenticated
using (true);
drop policy if exists "Signed-in shoppers create group buys" on public.group_buys;
create policy "Signed-in shoppers create group buys"
on public.group_buys for insert to authenticated
with check (creator_id = (select auth.uid()));
drop policy if exists "Creators update their group buys" on public.group_buys;
create policy "Creators update their group buys"
on public.group_buys for update to authenticated
using (creator_id = (select auth.uid()) or (select public.is_staff()))
with check (creator_id = (select auth.uid()) or (select public.is_staff()));
grant select on public.group_buys to anon, authenticated;
grant insert, update on public.group_buys to authenticated;

create table if not exists public.group_buy_participants (
  id uuid primary key default gen_random_uuid(),
  group_buy_id uuid not null references public.group_buys(id) on delete cascade,
  display_name text not null,
  size text not null,
  quantity integer not null default 1 check (quantity > 0 and quantity <= 20),
  share_amount numeric(10, 2) not null default 0,
  created_at timestamptz not null default now()
);
alter table public.group_buy_participants enable row level security;
drop policy if exists "Anyone can view group buy participants" on public.group_buy_participants;
create policy "Anyone can view group buy participants"
on public.group_buy_participants for select to anon, authenticated
using (true);
drop policy if exists "Anyone can join a group buy" on public.group_buy_participants;
create policy "Anyone can join a group buy"
on public.group_buy_participants for insert to anon, authenticated
with check (length(btrim(display_name)) >= 2 and length(btrim(size)) >= 1);
grant select, insert on public.group_buy_participants to anon, authenticated;
create index if not exists group_buy_participants_group_idx on public.group_buy_participants (group_buy_id);

create table if not exists public.sms_notification_queue (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete cascade,
  phone text not null,
  message text not null,
  status text not null default 'queued' check (status in ('queued', 'sent', 'failed', 'skipped')),
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
alter table public.sms_notification_queue enable row level security;
drop policy if exists "Staff manage SMS queue" on public.sms_notification_queue;
create policy "Staff manage SMS queue"
on public.sms_notification_queue for all to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));
grant select, insert, update on public.sms_notification_queue to authenticated;

create table if not exists public.drop_qa_messages (
  id uuid primary key default gen_random_uuid(),
  drop_id uuid references public.mars_drops(id) on delete cascade,
  author_name text not null default 'Shopper',
  question text not null,
  answer text,
  answered_at timestamptz,
  published boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.drop_qa_messages enable row level security;
drop policy if exists "Anyone can view published drop Q&A" on public.drop_qa_messages;
create policy "Anyone can view published drop Q&A"
on public.drop_qa_messages for select to anon, authenticated
using (published or (select public.is_staff()));
drop policy if exists "Anyone can ask a drop question" on public.drop_qa_messages;
create policy "Anyone can ask a drop question"
on public.drop_qa_messages for insert to anon, authenticated
with check (length(btrim(question)) between 4 and 280);
drop policy if exists "Staff answer drop Q&A" on public.drop_qa_messages;
create policy "Staff answer drop Q&A"
on public.drop_qa_messages for update to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));
grant select, insert on public.drop_qa_messages to anon, authenticated;
grant update on public.drop_qa_messages to authenticated;

create table if not exists public.store_credit_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  amount numeric(10, 2) not null,
  reason text not null,
  created_at timestamptz not null default now()
);
alter table public.store_credit_ledger enable row level security;
drop policy if exists "Customers view their store credit ledger" on public.store_credit_ledger;
create policy "Customers view their store credit ledger"
on public.store_credit_ledger for select to authenticated
using (user_id = (select auth.uid()) or (select public.is_staff()));
grant select on public.store_credit_ledger to authenticated;

create table if not exists public.fit_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  fit text not null check (fit in ('runs_small', 'true_to_size', 'runs_large')),
  created_at timestamptz not null default now(),
  unique (user_id, order_id, product_id)
);
alter table public.fit_feedback enable row level security;
drop policy if exists "Customers manage their fit feedback" on public.fit_feedback;
create policy "Customers manage their fit feedback"
on public.fit_feedback for all to authenticated
using (user_id = (select auth.uid()) or (select public.is_staff()))
with check (user_id = (select auth.uid()) or (select public.is_staff()));
drop policy if exists "Anyone can read fit feedback aggregates via rows" on public.fit_feedback;
create policy "Anyone can read fit feedback aggregates via rows"
on public.fit_feedback for select to anon, authenticated
using (true);
grant select on public.fit_feedback to anon, authenticated;
grant insert, update on public.fit_feedback to authenticated;

create table if not exists public.collector_badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  badge_key text not null check (badge_key in (
    'first_order', 'three_order_streak', 'artist_merch_collector', 'central_region_vip', 'custom_studio_creator'
  )),
  earned_at timestamptz not null default now(),
  unique (user_id, badge_key)
);
alter table public.collector_badges enable row level security;
drop policy if exists "Customers view their badges" on public.collector_badges;
create policy "Customers view their badges"
on public.collector_badges for select to authenticated
using (user_id = (select auth.uid()) or (select public.is_staff()));
grant select on public.collector_badges to authenticated;

create table if not exists public.loyalty_gifts (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  points integer not null check (points > 0),
  created_at timestamptz not null default now()
);
alter table public.loyalty_gifts enable row level security;
drop policy if exists "Members view their loyalty gifts" on public.loyalty_gifts;
create policy "Members view their loyalty gifts"
on public.loyalty_gifts for select to authenticated
using (sender_id = (select auth.uid()) or recipient_id = (select auth.uid()) or (select public.is_staff()));
grant select on public.loyalty_gifts to authenticated;

create table if not exists public.mystery_boxes (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text not null default '',
  price numeric(10, 2) not null check (price > 0),
  vibe text not null default 'mixed' check (vibe in ('streetwear', 'artist_merch', 'mixed')),
  published boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.mystery_boxes enable row level security;
drop policy if exists "Anyone can view published mystery boxes" on public.mystery_boxes;
create policy "Anyone can view published mystery boxes"
on public.mystery_boxes for select to anon, authenticated
using (published or (select public.is_staff()));
drop policy if exists "Admins manage mystery boxes" on public.mystery_boxes;
create policy "Admins manage mystery boxes"
on public.mystery_boxes for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));
grant select on public.mystery_boxes to anon, authenticated;
grant insert, update, delete on public.mystery_boxes to authenticated;

create table if not exists public.merch_box_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  size text not null,
  style_preference text not null default 'mixed',
  delivery_zone text not null default 'accra',
  status text not null default 'active' check (status in ('active', 'paused', 'skipped', 'cancelled')),
  skip_month text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id)
);
alter table public.merch_box_subscriptions enable row level security;
drop policy if exists "Customers manage their merch box" on public.merch_box_subscriptions;
create policy "Customers manage their merch box"
on public.merch_box_subscriptions for all to authenticated
using (user_id = (select auth.uid()) or (select public.is_staff()))
with check (user_id = (select auth.uid()) or (select public.is_staff()));
grant select, insert, update on public.merch_box_subscriptions to authenticated;

create table if not exists public.blank_garment_stock (
  id uuid primary key default gen_random_uuid(),
  garment_type text not null check (garment_type in ('tee', 'hoodie', 'other')),
  gsm integer not null check (gsm > 0),
  colour text not null,
  size text not null,
  supplier text not null default 'Accra blanks',
  quantity integer not null default 0 check (quantity >= 0),
  reorder_point integer not null default 8 check (reorder_point >= 0),
  updated_at timestamptz not null default now()
);
alter table public.blank_garment_stock enable row level security;
drop policy if exists "Staff manage blank garment stock" on public.blank_garment_stock;
create policy "Staff manage blank garment stock"
on public.blank_garment_stock for all to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));
grant select, insert, update, delete on public.blank_garment_stock to authenticated;

create table if not exists public.ab_experiments (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  variant_a text not null,
  variant_b text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.ab_experiments enable row level security;
drop policy if exists "Anyone can read active experiments" on public.ab_experiments;
create policy "Anyone can read active experiments"
on public.ab_experiments for select to anon, authenticated
using (active or (select public.is_staff()));
drop policy if exists "Admins manage experiments" on public.ab_experiments;
create policy "Admins manage experiments"
on public.ab_experiments for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));
grant select on public.ab_experiments to anon, authenticated;
grant insert, update, delete on public.ab_experiments to authenticated;

create table if not exists public.ab_assignments (
  id uuid primary key default gen_random_uuid(),
  experiment_id uuid not null references public.ab_experiments(id) on delete cascade,
  session_id text not null,
  variant text not null check (variant in ('A', 'B')),
  converted boolean not null default false,
  created_at timestamptz not null default now(),
  unique (experiment_id, session_id)
);
alter table public.ab_assignments enable row level security;
drop policy if exists "Anyone can record experiment assignment" on public.ab_assignments;
create policy "Anyone can record experiment assignment"
on public.ab_assignments for insert to anon, authenticated
with check (variant in ('A', 'B'));
drop policy if exists "Anyone can update own conversion flag" on public.ab_assignments;
create policy "Anyone can update own conversion flag"
on public.ab_assignments for update to anon, authenticated
using (true)
with check (true);
drop policy if exists "Staff read experiment assignments" on public.ab_assignments;
create policy "Staff read experiment assignments"
on public.ab_assignments for select to authenticated
using ((select public.is_staff()));
grant insert, update on public.ab_assignments to anon, authenticated;
grant select on public.ab_assignments to authenticated;

create table if not exists public.image_scan_reports (
  id uuid primary key default gen_random_uuid(),
  source_type text not null,
  source_id text not null,
  url text not null,
  issue text not null,
  created_at timestamptz not null default now()
);
alter table public.image_scan_reports enable row level security;
drop policy if exists "Staff manage image scan reports" on public.image_scan_reports;
create policy "Staff manage image scan reports"
on public.image_scan_reports for all to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));
grant select, insert, delete on public.image_scan_reports to authenticated;

create table if not exists public.saved_cart_links (
  id uuid primary key default gen_random_uuid(),
  token text unique not null,
  bag jsonb not null default '[]'::jsonb,
  email text,
  phone text,
  created_at timestamptz not null default now()
);
alter table public.saved_cart_links enable row level security;
drop policy if exists "Anyone can save a cart link" on public.saved_cart_links;
create policy "Anyone can save a cart link"
on public.saved_cart_links for insert to anon, authenticated
with check (jsonb_typeof(bag) = 'array');
drop policy if exists "Anyone can read a cart link by token via select" on public.saved_cart_links;
create policy "Anyone can read a cart link by token via select"
on public.saved_cart_links for select to anon, authenticated
using (true);
grant select, insert on public.saved_cart_links to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Functions
-- ---------------------------------------------------------------------------

create or replace function public.product_is_live(p_product public.products)
returns boolean
language sql
stable
set search_path = public
as $$
  select p_product.is_active
    and (p_product.publish_at is null or p_product.publish_at <= now())
    and (p_product.unpublish_at is null or p_product.unpublish_at > now());
$$;
grant execute on function public.product_is_live(public.products) to anon, authenticated;

create or replace function public.public_storefront_flags()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'holiday_mode', coalesce(holiday_mode, false),
    'holiday_message', coalesce(holiday_message, ''),
    'holiday_lead_days', coalesce(holiday_lead_days, 0),
    'sms_fallback_enabled', coalesce(sms_fallback_enabled, false)
  )
  from public.store_settings
  where id = 1;
$$;
revoke all on function public.public_storefront_flags() from public;
grant execute on function public.public_storefront_flags() to anon, authenticated;

create or replace function public.recent_social_proof()
returns table (city text, product_name text)
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce(nullif(btrim(orders.city), ''), 'Accra') as city,
    order_items.product_name
  from public.orders
  join public.order_items on order_items.order_id = orders.id
  where orders.payment_status = 'paid'
  order by orders.created_at desc
  limit 8;
$$;
revoke all on function public.recent_social_proof() from public;
grant execute on function public.recent_social_proof() to anon, authenticated;

create or replace function public.verify_authenticity_tag(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tag public.authenticity_tags%rowtype;
  v_product_name text;
  v_artist_name text;
begin
  select * into v_tag
  from public.authenticity_tags
  where upper(code) = upper(btrim(p_code))
    and active = true;
  if not found then
    return jsonb_build_object('valid', false);
  end if;

  update public.authenticity_tags
  set verification_count = verification_count + 1,
      last_verified_at = now()
  where id = v_tag.id
  returning * into v_tag;

  select name into v_product_name from public.products where id = v_tag.product_id;
  select name into v_artist_name from public.artists where id = v_tag.artist_id;

  return jsonb_build_object(
    'valid', true,
    'code', v_tag.code,
    'edition_number', v_tag.edition_number,
    'batch_code', v_tag.batch_code,
    'verification_count', v_tag.verification_count,
    'product_name', v_product_name,
    'artist_name', v_artist_name
  );
end;
$$;
revoke all on function public.verify_authenticity_tag(text) from public;
grant execute on function public.verify_authenticity_tag(text) to anon, authenticated;

create or replace function public.record_paid_order_wave3(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
  v_split record;
  v_percent numeric(5, 2);
  v_has_split boolean;
begin
  select * into v_order from public.orders where id = p_order_id;
  if not found or v_order.payment_status <> 'paid' then
    return;
  end if;

  for v_item in
    select order_items.*, products.artist_id, products.royalty_percent, products.category
    from public.order_items
    left join public.products on products.id = order_items.product_id
    where order_items.order_id = p_order_id
  loop
    v_has_split := exists (
      select 1 from public.artist_collab_splits where product_id = v_item.product_id
    );

    if v_has_split then
      for v_split in
        select * from public.artist_collab_splits where product_id = v_item.product_id
      loop
        insert into public.artist_royalties (
          artist_id, order_id, product_id, order_item_id, gross_amount, royalty_amount, split_percent
        ) values (
          v_split.artist_id,
          p_order_id,
          v_item.product_id,
          v_item.id,
          v_item.unit_price * v_item.quantity,
          round((v_item.unit_price * v_item.quantity) * (v_split.split_percent / 100.0) * (coalesce(v_item.royalty_percent, 0) / 100.0), 2),
          v_split.split_percent
        )
        on conflict (order_id, artist_id, product_id) do nothing;
      end loop;
    elsif v_item.artist_id is not null then
      v_percent := coalesce(nullif(v_item.royalty_percent, 0), 15);
      insert into public.artist_royalties (
        artist_id, order_id, product_id, order_item_id, gross_amount, royalty_amount, split_percent
      ) values (
        v_item.artist_id,
        p_order_id,
        v_item.product_id,
        v_item.id,
        v_item.unit_price * v_item.quantity,
        round((v_item.unit_price * v_item.quantity) * (v_percent / 100.0), 2),
        100
      )
      on conflict (order_id, artist_id, product_id) do nothing;
    end if;

    if v_order.user_id is not null and v_item.product_id is not null then
      insert into public.digital_perk_unlocks (perk_id, user_id, order_id)
      select digital_perks.id, v_order.user_id, p_order_id
      from public.digital_perks
      where digital_perks.product_id = v_item.product_id
      on conflict (perk_id, user_id, order_id) do nothing;
    end if;
  end loop;

  if v_order.user_id is not null then
    perform public.refresh_collector_badges(v_order.user_id);
  end if;
end;
$$;
revoke all on function public.record_paid_order_wave3(uuid) from public, anon, authenticated;
grant execute on function public.record_paid_order_wave3(uuid) to service_role;

create or replace function public.refresh_collector_badges(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_paid integer;
  v_artist integer;
  v_central integer;
  v_studio integer;
begin
  if p_user_id is null then
    return;
  end if;

  select count(*) into v_paid
  from public.orders
  where user_id = p_user_id and payment_status = 'paid';

  if v_paid >= 1 then
    insert into public.collector_badges (user_id, badge_key)
    values (p_user_id, 'first_order')
    on conflict (user_id, badge_key) do nothing;
  end if;
  if v_paid >= 3 then
    insert into public.collector_badges (user_id, badge_key)
    values (p_user_id, 'three_order_streak')
    on conflict (user_id, badge_key) do nothing;
  end if;

  select count(*) into v_artist
  from public.orders
  join public.order_items on order_items.order_id = orders.id
  join public.products on products.id = order_items.product_id
  where orders.user_id = p_user_id
    and orders.payment_status = 'paid'
    and (products.artist_id is not null or products.category ilike '%artist%');
  if v_artist >= 1 then
    insert into public.collector_badges (user_id, badge_key)
    values (p_user_id, 'artist_merch_collector')
    on conflict (user_id, badge_key) do nothing;
  end if;

  select count(*) into v_central
  from public.orders
  where user_id = p_user_id
    and payment_status = 'paid'
    and (region ilike '%central%' or delivery_zone = 'central');
  if v_central >= 1 then
    insert into public.collector_badges (user_id, badge_key)
    values (p_user_id, 'central_region_vip')
    on conflict (user_id, badge_key) do nothing;
  end if;

  select count(*) into v_studio
  from public.custom_orders
  where user_id = p_user_id;
  if v_studio >= 1 then
    insert into public.collector_badges (user_id, badge_key)
    values (p_user_id, 'custom_studio_creator')
    on conflict (user_id, badge_key) do nothing;
  end if;
end;
$$;
revoke all on function public.refresh_collector_badges(uuid) from public, anon;
grant execute on function public.refresh_collector_badges(uuid) to authenticated;

create or replace function public.gift_loyalty_points(p_recipient text, p_points integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sender uuid := auth.uid();
  v_recipient uuid;
  v_balance integer;
begin
  if v_sender is null then
    raise exception 'Sign in to gift points.';
  end if;
  if p_points is null or p_points < 10 then
    raise exception 'Gift at least 10 points.';
  end if;

  select id into v_recipient
  from auth.users
  where lower(email) = lower(btrim(p_recipient))
  limit 1;

  if v_recipient is null then
    select id into v_recipient
    from public.profiles
    where lower(coalesce(handle, '')) = lower(btrim(p_recipient))
       or lower(coalesce(referral_code, '')) = lower(btrim(p_recipient))
    limit 1;
  end if;

  if v_recipient is null or v_recipient = v_sender then
    raise exception 'Recipient was not found.';
  end if;

  perform public.ensure_loyalty_account();
  select points into v_balance from public.loyalty_accounts where user_id = v_sender;
  if coalesce(v_balance, 0) < p_points then
    raise exception 'Not enough points.';
  end if;

  update public.loyalty_accounts
  set points = points - p_points, updated_at = now()
  where user_id = v_sender;

  insert into public.loyalty_accounts (user_id, points, lifetime_points)
  values (v_recipient, p_points, p_points)
  on conflict (user_id) do update
    set points = public.loyalty_accounts.points + excluded.points,
        lifetime_points = public.loyalty_accounts.lifetime_points + excluded.lifetime_points,
        updated_at = now();

  insert into public.loyalty_ledger (user_id, points, reason)
  values
    (v_sender, -p_points, 'Gifted points'),
    (v_recipient, p_points, 'Received gifted points');

  insert into public.loyalty_gifts (sender_id, recipient_id, points)
  values (v_sender, v_recipient, p_points);
end;
$$;
revoke all on function public.gift_loyalty_points(text, integer) from public, anon;
grant execute on function public.gift_loyalty_points(text, integer) to authenticated;

create or replace function public.claim_anniversary_reward()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_created timestamptz;
  v_first_order timestamptz;
  v_anchor timestamptz;
begin
  if v_user is null then
    raise exception 'Sign in to claim an anniversary reward.';
  end if;
  select created_at into v_created from public.profiles where id = v_user;
  select min(created_at) into v_first_order
  from public.orders
  where user_id = v_user and payment_status = 'paid';
  v_anchor := coalesce(v_first_order, v_created);
  if v_anchor is null or v_anchor > now() - interval '360 days' then
    return jsonb_build_object('eligible', false);
  end if;
  if exists (
    select 1 from public.loyalty_ledger
    where user_id = v_user
      and reason = 'Anniversary reward'
      and created_at > now() - interval '300 days'
  ) then
    return jsonb_build_object('eligible', true, 'claimed', true);
  end if;
  perform public.award_loyalty_points(v_user, 80, 'Anniversary reward');
  return jsonb_build_object('eligible', true, 'claimed', true, 'points', 80);
end;
$$;
revoke all on function public.claim_anniversary_reward() from public, anon;
grant execute on function public.claim_anniversary_reward() to authenticated;

create or replace function public.issue_store_credit(p_user_id uuid, p_amount numeric, p_reason text, p_order_id uuid default null)
returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance numeric(10, 2);
begin
  if not (select public.is_staff()) then
    raise exception 'Staff only.';
  end if;
  if p_user_id is null or p_amount is null or p_amount <= 0 then
    raise exception 'Enter a customer and a positive GHS amount.';
  end if;
  update public.profiles
  set store_credit_balance = store_credit_balance + p_amount
  where id = p_user_id
  returning store_credit_balance into v_balance;
  insert into public.store_credit_ledger (user_id, order_id, amount, reason)
  values (p_user_id, p_order_id, p_amount, coalesce(nullif(btrim(p_reason), ''), 'Instant store credit refund'));
  return v_balance;
end;
$$;
revoke all on function public.issue_store_credit(uuid, numeric, text, uuid) from public, anon;
grant execute on function public.issue_store_credit(uuid, numeric, text, uuid) to authenticated;

create or replace function public.redeem_store_credit(p_order_id uuid, p_amount numeric)
returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_balance numeric(10, 2);
  v_apply numeric(10, 2);
  v_order public.orders%rowtype;
begin
  if v_user is null then
    raise exception 'Sign in to use store credit.';
  end if;
  select * into v_order from public.orders where id = p_order_id and user_id = v_user;
  if not found then
    raise exception 'Order not found.';
  end if;
  select store_credit_balance into v_balance from public.profiles where id = v_user;
  v_apply := least(coalesce(v_balance, 0), greatest(coalesce(p_amount, 0), 0), v_order.total);
  if v_apply <= 0 then
    return 0;
  end if;
  update public.profiles
  set store_credit_balance = store_credit_balance - v_apply
  where id = v_user;
  update public.orders
  set store_credit_used = v_apply,
      total = greatest(total - v_apply, 0)
  where id = p_order_id;
  insert into public.store_credit_ledger (user_id, order_id, amount, reason)
  values (v_user, p_order_id, -v_apply, 'Redeemed at checkout');
  return v_apply;
end;
$$;
revoke all on function public.redeem_store_credit(uuid, numeric) from public, anon;
grant execute on function public.redeem_store_credit(uuid, numeric) to authenticated;

create or replace function public.generate_exchange_slip(p_request_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.aftercare_requests%rowtype;
  v_slip text;
  v_instructions text;
begin
  if not (select public.is_staff()) then
    raise exception 'Staff only.';
  end if;
  select * into v_request from public.aftercare_requests where id = p_request_id;
  if not found then
    raise exception 'Request not found.';
  end if;
  v_slip := 'MARS-EX-' || upper(substr(replace(v_request.id::text, '-', ''), 1, 8));
  v_instructions :=
    'Exchange slip ' || v_slip || E'\n' ||
    '1. Pack the garment unworn with tags if possible.' || E'\n' ||
    '2. Drop off at the Accra studio or hand to your assigned rider.' || E'\n' ||
    '3. Quote this slip on WhatsApp +233 53 361 1142.' || E'\n' ||
    '4. Central Region studio drop-off stays GHS 0 delivery on the replacement when eligible.';
  update public.aftercare_requests
  set exchange_slip = v_slip,
      exchange_instructions = v_instructions,
      updated_at = now()
  where id = p_request_id;
  return v_slip;
end;
$$;
revoke all on function public.generate_exchange_slip(uuid) from public, anon;
grant execute on function public.generate_exchange_slip(uuid) to authenticated;

create or replace function public.fit_meter(p_product_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'runs_small', count(*) filter (where fit = 'runs_small'),
    'true_to_size', count(*) filter (where fit = 'true_to_size'),
    'runs_large', count(*) filter (where fit = 'runs_large'),
    'total', count(*)
  )
  from public.fit_feedback
  where product_id = p_product_id;
$$;
revoke all on function public.fit_meter(uuid) from public;
grant execute on function public.fit_meter(uuid) to anon, authenticated;

create or replace function public.campus_rep_leaderboard()
returns table (code text, name text, campus text, referrals bigint, revenue numeric)
language sql
stable
security definer
set search_path = public
as $$
  select
    ambassador_codes.code,
    ambassador_codes.name,
    ambassador_codes.campus,
    count(orders.id) filter (where orders.payment_status = 'paid') as referrals,
    coalesce(sum(orders.total) filter (where orders.payment_status = 'paid'), 0) as revenue
  from public.ambassador_codes
  left join public.orders
    on upper(coalesce(orders.referral_code, '')) = upper(ambassador_codes.code)
  where ambassador_codes.active = true
  group by ambassador_codes.code, ambassador_codes.name, ambassador_codes.campus
  order by referrals desc, revenue desc;
$$;
revoke all on function public.campus_rep_leaderboard() from public;
grant execute on function public.campus_rep_leaderboard() to anon, authenticated;

create or replace function public.assign_ab_variant(p_slug text, p_session_id text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_experiment public.ab_experiments%rowtype;
  v_variant text;
begin
  select * into v_experiment from public.ab_experiments where slug = p_slug and active = true;
  if not found then
    return 'A';
  end if;
  select variant into v_variant
  from public.ab_assignments
  where experiment_id = v_experiment.id and session_id = p_session_id;
  if found then
    return v_variant;
  end if;
  v_variant := case when abs(hashtext(p_session_id || p_slug)) % 2 = 0 then 'A' else 'B' end;
  insert into public.ab_assignments (experiment_id, session_id, variant)
  values (v_experiment.id, p_session_id, v_variant)
  on conflict (experiment_id, session_id) do nothing;
  return v_variant;
end;
$$;
revoke all on function public.assign_ab_variant(text, text) from public;
grant execute on function public.assign_ab_variant(text, text) to anon, authenticated;

create or replace function public.record_ab_conversion(p_slug text, p_session_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.ab_assignments
  set converted = true
  where session_id = p_session_id
    and experiment_id = (select id from public.ab_experiments where slug = p_slug);
end;
$$;
revoke all on function public.record_ab_conversion(text, text) from public;
grant execute on function public.record_ab_conversion(text, text) to anon, authenticated;

create or replace function public.backup_health_snapshot()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not (select public.is_staff()) then
    raise exception 'Staff only.';
  end if;
  return jsonb_build_object(
    'migration', '20261227020000_wave3_scale_ghana_features',
    'products', (select count(*) from public.products),
    'orders', (select count(*) from public.orders),
    'artists', (select count(*) from public.artists),
    'royalties', (select count(*) from public.artist_royalties),
    'checked_at', now()
  );
end;
$$;
revoke all on function public.backup_health_snapshot() from public, anon;
grant execute on function public.backup_health_snapshot() to authenticated;

create or replace function public.quarterly_store_report(p_year integer, p_quarter integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_start timestamptz;
  v_end timestamptz;
begin
  if not (select public.is_staff()) then
    raise exception 'Staff only.';
  end if;
  if p_quarter < 1 or p_quarter > 4 then
    raise exception 'Quarter must be 1 to 4.';
  end if;
  v_start := make_timestamptz(p_year, ((p_quarter - 1) * 3) + 1, 1, 0, 0, 0, 'UTC');
  v_end := v_start + interval '3 months';
  return jsonb_build_object(
    'year', p_year,
    'quarter', p_quarter,
    'revenue_ghs', (
      select coalesce(sum(total), 0) from public.orders
      where payment_status = 'paid' and created_at >= v_start and created_at < v_end
    ),
    'orders', (
      select count(*) from public.orders
      where payment_status = 'paid' and created_at >= v_start and created_at < v_end
    ),
    'custom_orders', (
      select count(*) from public.custom_orders
      where created_at >= v_start and created_at < v_end
    ),
    'artist_royalties_ghs', (
      select coalesce(sum(royalty_amount), 0) from public.artist_royalties
      where created_at >= v_start and created_at < v_end
    )
  );
end;
$$;
revoke all on function public.quarterly_store_report(integer, integer) from public, anon;
grant execute on function public.quarterly_store_report(integer, integer) to authenticated;

create or replace function public.clv_breakdown()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not (select public.is_staff()) then
    raise exception 'Staff only.';
  end if;
  return jsonb_build_object(
    'by_tier', (
      select coalesce(jsonb_agg(jsonb_build_object('tier', tier, 'customers', customers, 'revenue', revenue)), '[]'::jsonb)
      from (
        select coalesce(loyalty_accounts.tier, 'Wave') as tier,
               count(distinct orders.user_id) as customers,
               coalesce(sum(orders.total), 0) as revenue
        from public.orders
        left join public.loyalty_accounts on loyalty_accounts.user_id = orders.user_id
        where orders.payment_status = 'paid'
        group by 1
      ) tiers
    ),
    'by_source', (
      select coalesce(jsonb_agg(jsonb_build_object('source', source, 'customers', customers, 'revenue', revenue)), '[]'::jsonb)
      from (
        select coalesce(nullif(utm_source, ''), nullif(referral_code, ''), 'direct') as source,
               count(distinct coalesce(user_id::text, phone)) as customers,
               coalesce(sum(total), 0) as revenue
        from public.orders
        where payment_status = 'paid'
        group by 1
      ) sources
    )
  );
end;
$$;
revoke all on function public.clv_breakdown() from public, anon;
grant execute on function public.clv_breakdown() to authenticated;

-- Keep fraud checks off the public anon API; checkout still works for signed-in and guest orders via trigger.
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
revoke execute on function public.flag_order_risk(uuid) from anon;
grant execute on function public.flag_order_risk(uuid) to authenticated;

create or replace function public.flag_order_risk_trigger()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.flag_order_risk(new.id);
  return new;
end;
$$;
revoke all on function public.flag_order_risk_trigger() from public, anon, authenticated;
drop trigger if exists orders_flag_risk on public.orders;
create trigger orders_flag_risk
after insert on public.orders
for each row execute function public.flag_order_risk_trigger();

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
    'delivery_proof_url', v_order.delivery_proof_url,
    'shipments', v_shipments
  );
end;
$$;
revoke all on function public.track_order(uuid, text) from public;
grant execute on function public.track_order(uuid, text) to anon, authenticated;

-- Award helpers from Wave 2 stay internal.
revoke all on function public.award_loyalty_points(uuid, integer, text) from public, anon, authenticated;

insert into public.mystery_boxes (slug, title, description, price, vibe, published)
values
  ('harmattan-street-box', 'Harmattan Street Box', 'A surprise Accra streetwear box. Pick size and vibe at checkout.', 220, 'streetwear', true),
  ('artist-night-box', 'Artist Night Box', 'Creator merch mystery box packed in the studio.', 260, 'artist_merch', true),
  ('coast-mixed-box', 'Coast Mixed Box', 'Mixed MARS pieces for campus crews and weekend fits.', 240, 'mixed', true)
on conflict (slug) do nothing;

insert into public.ab_experiments (slug, name, variant_a, variant_b, active)
values ('homepage-hero-cta', 'Homepage hero CTA', 'Shop Collection', 'Shop Ghana Drops', true)
on conflict (slug) do nothing;

insert into public.blank_garment_stock (garment_type, gsm, colour, size, supplier, quantity, reorder_point)
values
  ('tee', 180, 'Black', 'M', 'Accra blanks', 24, 8),
  ('tee', 220, 'White', 'L', 'Tema heavyweight', 6, 8),
  ('hoodie', 320, 'Navy', 'M', 'Accra blanks', 10, 6)
;

insert into public.digital_perks (product_id, title, perk_kind, payload)
select products.id, 'Studio liner notes', 'vinyl_note', 'Includes a numbered vinyl edition note from the Accra studio.'
from public.products
where products.category ilike '%artist%'
  and not exists (
    select 1 from public.digital_perks where digital_perks.product_id = products.id
  )
limit 4;

notify pgrst, 'reload schema';
