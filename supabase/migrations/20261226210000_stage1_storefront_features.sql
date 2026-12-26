-- Stage 1 storefront features. Safe to re-run: columns/tables are added only when missing.

alter table public.products add column if not exists occasion text;
alter table public.products add column if not exists colour text;
alter table public.products add column if not exists fabric text;
alter table public.products add column if not exists material text;
alter table public.products add column if not exists care_instructions text;
alter table public.products add column if not exists specs text;
alter table public.products add column if not exists model_height text;
alter table public.products add column if not exists model_size text;
alter table public.products add column if not exists video_url text;
alter table public.products add column if not exists view_360_url text;
alter table public.products add column if not exists stock_quantity integer;
alter table public.products add column if not exists stock_by_size jsonb not null default '{}'::jsonb;
alter table public.products add column if not exists is_featured boolean not null default false;
alter table public.products add column if not exists is_trending boolean not null default false;
alter table public.products add column if not exists is_editors_pick boolean not null default false;
alter table public.products add column if not exists popularity integer not null default 0;
alter table public.products add column if not exists keywords text;

alter table public.product_reviews add column if not exists photo_url text;
alter table public.product_reviews add column if not exists verified_purchase boolean not null default true;

alter table public.orders add column if not exists guest_email text;
alter table public.orders add column if not exists guest_access_token text;
alter table public.orders add column if not exists payment_method text not null default 'paystack';
alter table public.orders add column if not exists delivery_zone text;
alter table public.orders add column if not exists digital_address text;
alter table public.orders add column if not exists bank_transfer_reference text;

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'orders'
      and column_name = 'user_id'
      and is_nullable = 'NO'
  ) then
    alter table public.orders alter column user_id drop not null;
  end if;
end;
$$;

create unique index if not exists orders_guest_access_token_idx
  on public.orders (guest_access_token)
  where guest_access_token is not null;

create table if not exists public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null default 'Home',
  customer_name text not null,
  phone text not null,
  address text not null,
  city text not null,
  region text not null,
  digital_address text,
  delivery_notes text not null default '',
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.customer_addresses enable row level security;

drop policy if exists "Customers manage their addresses" on public.customer_addresses;
create policy "Customers manage their addresses"
on public.customer_addresses
for all
to authenticated
using (user_id = (select auth.uid()) or (select public.is_admin()))
with check (user_id = (select auth.uid()) or (select public.is_admin()));

grant select, insert, update, delete on public.customer_addresses to authenticated;

create table if not exists public.aftercare_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  order_id uuid references public.orders(id) on delete set null,
  guest_email text,
  request_type text not null check (request_type in ('return', 'refund', 'exchange', 'cancel')),
  reason text not null,
  status text not null default 'submitted'
    check (status in ('submitted', 'in_review', 'approved', 'declined', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.aftercare_requests enable row level security;

drop policy if exists "Customers view their aftercare requests" on public.aftercare_requests;
create policy "Customers view their aftercare requests"
on public.aftercare_requests
for select
to authenticated
using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Customers create their aftercare requests" on public.aftercare_requests;
create policy "Customers create their aftercare requests"
on public.aftercare_requests
for insert
to authenticated
with check (user_id = (select auth.uid()));

drop policy if exists "Admins update aftercare requests" on public.aftercare_requests;
create policy "Admins update aftercare requests"
on public.aftercare_requests
for update
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

grant select, insert on public.aftercare_requests to authenticated;
grant update on public.aftercare_requests to authenticated;

create or replace function public.delivery_zone_fee(p_zone text)
returns numeric
language sql
immutable
as $$
  select case lower(coalesce(p_zone, ''))
    when 'accra' then 25
    when 'tema' then 30
    when 'kumasi' then 45
    when 'takoradi' then 50
    else 60
  end;
$$;

drop function if exists public.create_order(jsonb, text, text, text, text, text, text);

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
  v_delivery_fee := greatest(v_product_fee, v_zone_fee);
  v_total := v_subtotal + v_delivery_fee;

  if v_total <= 0 then
    raise exception 'Order total must be greater than zero.';
  end if;

  insert into public.orders (
    user_id, total, delivery_fee, customer_name, phone,
    address, city, region, delivery_notes, payment_method,
    delivery_zone, digital_address, payment_status
  ) values (
    v_user_id, v_total, v_delivery_fee, btrim(p_customer_name), btrim(p_phone),
    btrim(p_address), btrim(p_city), btrim(p_region), coalesce(p_delivery_notes, ''),
    v_method, nullif(btrim(p_delivery_zone), ''), nullif(btrim(p_digital_address), ''),
    'pending'
  ) returning id into v_order_id;

  insert into public.order_items (
    order_id, product_id, product_name, unit_price, quantity, size
  )
  select
    v_order_id,
    product.id,
    product.name,
    product.price,
    sum(item.quantity)::integer,
    btrim(item.size)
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

revoke all on function public.create_order(jsonb, text, text, text, text, text, text)
from public;
revoke all on function public.create_order(jsonb, text, text, text, text, text, text, text, text, text)
from public;
grant execute on function public.create_order(jsonb, text, text, text, text, text, text, text, text, text)
to authenticated;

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
  v_delivery_fee := greatest(v_product_fee, v_zone_fee);
  v_total := v_subtotal + v_delivery_fee;

  insert into public.orders (
    user_id, guest_email, guest_access_token, total, delivery_fee,
    customer_name, phone, address, city, region, delivery_notes,
    payment_method, delivery_zone, digital_address, payment_status
  ) values (
    null, lower(btrim(p_email)), v_token, v_total, v_delivery_fee,
    btrim(p_customer_name), btrim(p_phone), btrim(p_address), btrim(p_city),
    btrim(p_region), coalesce(p_delivery_notes, ''), v_method,
    nullif(btrim(p_delivery_zone), ''), nullif(btrim(p_digital_address), ''),
    'pending'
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

revoke all on function public.create_guest_order(jsonb, text, text, text, text, text, text, text, text, text, text)
from public;
grant execute on function public.create_guest_order(jsonb, text, text, text, text, text, text, text, text, text, text)
to anon, authenticated;

create or replace function public.lookup_guest_order(
  p_order_id uuid,
  p_guest_token text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_items jsonb;
begin
  select * into v_order
  from public.orders
  where id = p_order_id
    and guest_access_token = p_guest_token;

  if not found then
    return null;
  end if;

  select coalesce(jsonb_agg(to_jsonb(item) order by item.created_at), '[]'::jsonb)
  into v_items
  from public.order_items as item
  where item.order_id = v_order.id;

  return jsonb_build_object(
    'order', to_jsonb(v_order) - 'guest_access_token',
    'items', v_items
  );
end;
$$;

revoke all on function public.lookup_guest_order(uuid, text) from public;
grant execute on function public.lookup_guest_order(uuid, text) to anon, authenticated;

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
begin
  select * into v_order
  from public.orders
  where id = p_order_id
    and regexp_replace(phone, '\D', '', 'g') = regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');

  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'id', v_order.id,
    'status', v_order.status,
    'payment_status', v_order.payment_status,
    'payment_method', v_order.payment_method,
    'created_at', v_order.created_at,
    'city', v_order.city,
    'region', v_order.region,
    'delivery_zone', v_order.delivery_zone
  );
end;
$$;

revoke all on function public.track_order(uuid, text) from public;
grant execute on function public.track_order(uuid, text) to anon, authenticated;

notify pgrst, 'reload schema';
