-- Wave 1: Custom Studio v2, measurement profiles, stock alerts, announcement bar,
-- bundle discounts, and custom-quote Paystack payment fields.
-- Safe to re-run. Storefront falls back locally when these objects are missing.

alter table public.store_settings add column if not exists announcement_message text not null default 'Nationwide delivery from Accra — Accra 1–2 business days, other Ghana regions 3–7 business days';
alter table public.store_settings add column if not exists announcement_href text not null default '/delivery-returns';
alter table public.store_settings add column if not exists announcement_active boolean not null default true;

alter table public.custom_orders add column if not exists payment_status text not null default 'unpaid';
alter table public.custom_orders add column if not exists payment_reference text;
alter table public.custom_orders add column if not exists payment_authorization_url text;
alter table public.custom_orders add column if not exists paid_amount numeric(10, 2);
alter table public.custom_orders add column if not exists paid_at timestamptz;
alter table public.custom_orders add column if not exists deposit_percent integer not null default 50;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'custom_orders_payment_status_check'
  ) then
    alter table public.custom_orders
      add constraint custom_orders_payment_status_check
      check (payment_status in ('unpaid', 'pending', 'deposit_paid', 'paid', 'failed'));
  end if;
end;
$$;

grant select (
  proof_status, proof_url, quote_amount, design_payload, measurements, revision_notes,
  payment_status, payment_reference, paid_amount, paid_at, deposit_percent
) on public.custom_orders to authenticated;
grant insert (
  proof_status, quote_amount, design_payload, measurements
) on public.custom_orders to authenticated;
grant update (
  proof_status, proof_url, quote_amount, revision_notes, status, admin_notes
) on public.custom_orders to authenticated;

create table if not exists public.measurement_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  unit text not null default 'cm' check (unit in ('cm', 'in')),
  measurements jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

alter table public.measurement_profiles enable row level security;
drop policy if exists "Customers manage their measurement profiles" on public.measurement_profiles;
create policy "Customers manage their measurement profiles"
on public.measurement_profiles for all to authenticated
using (user_id = (select auth.uid()) or (select public.is_admin()))
with check (user_id = (select auth.uid()) or (select public.is_admin()));
grant select, insert, update, delete on public.measurement_profiles to authenticated;

create table if not exists public.stock_alerts (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size text,
  email text,
  whatsapp text,
  user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  check (
    (email is not null and length(btrim(email)) > 3)
    or (whatsapp is not null and length(btrim(whatsapp)) > 6)
  )
);

create unique index if not exists stock_alerts_unique_contact_idx
  on public.stock_alerts (product_id, coalesce(size, ''), coalesce(lower(email), ''), coalesce(whatsapp, ''));

alter table public.stock_alerts enable row level security;
drop policy if exists "Anyone can request a back-in-stock alert" on public.stock_alerts;
create policy "Anyone can request a back-in-stock alert"
on public.stock_alerts for insert to anon, authenticated
with check (true);
drop policy if exists "Customers view their stock alerts" on public.stock_alerts;
create policy "Customers view their stock alerts"
on public.stock_alerts for select to authenticated
using (user_id = (select auth.uid()) or (select public.is_staff()));
grant insert on public.stock_alerts to anon, authenticated;
grant select on public.stock_alerts to authenticated;

create table if not exists public.custom_order_events (
  id uuid primary key default gen_random_uuid(),
  custom_order_id uuid not null references public.custom_orders(id) on delete cascade,
  actor text not null default 'system' check (actor in ('customer', 'admin', 'system')),
  event_type text not null,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists custom_order_events_order_idx
  on public.custom_order_events (custom_order_id, created_at);

alter table public.custom_order_events enable row level security;
drop policy if exists "Customers and staff view proof events" on public.custom_order_events;
create policy "Customers and staff view proof events"
on public.custom_order_events for select to authenticated
using (
  exists (
    select 1 from public.custom_orders as custom_order
    where custom_order.id = custom_order_id
      and (
        custom_order.user_id = (select auth.uid())
        or (select public.is_staff())
      )
  )
);
grant select on public.custom_order_events to authenticated;

create or replace function public.log_custom_order_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.custom_order_events (custom_order_id, actor, event_type, notes)
    values (new.id, 'customer', coalesce(new.proof_status, 'Quote Requested'), 'Quote requested from Custom Studio.');
    return new;
  end if;

  if new.proof_status is distinct from old.proof_status
     or new.revision_notes is distinct from old.revision_notes
     or new.proof_url is distinct from old.proof_url
     or new.payment_status is distinct from old.payment_status then
    insert into public.custom_order_events (custom_order_id, actor, event_type, notes)
    values (
      new.id,
      case
        when auth.uid() is not null and auth.uid() = new.user_id then 'customer'
        when auth.uid() is not null then 'admin'
        else 'system'
      end,
      coalesce(new.proof_status, new.status, 'updated'),
      trim(both from concat_ws(
        ' · ',
        case when new.proof_status is distinct from old.proof_status then 'Status: ' || coalesce(new.proof_status, '') end,
        case when coalesce(new.revision_notes, '') <> '' and new.revision_notes is distinct from old.revision_notes then new.revision_notes end,
        case when new.payment_status is distinct from old.payment_status then 'Payment: ' || coalesce(new.payment_status, '') end
      ))
    );
  end if;
  return new;
end;
$$;

drop trigger if exists custom_orders_log_event on public.custom_orders;
create trigger custom_orders_log_event
after insert or update on public.custom_orders
for each row execute procedure public.log_custom_order_event();

revoke all on function public.log_custom_order_event() from public, anon, authenticated;

create or replace function public.get_storefront_announcement()
returns table (
  message text,
  href text,
  active boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce(nullif(btrim(store_settings.announcement_message), ''), 'Nationwide delivery from Accra'),
    coalesce(nullif(btrim(store_settings.announcement_href), ''), '/delivery-returns'),
    coalesce(store_settings.announcement_active, true)
  from public.store_settings
  where store_settings.id = 1;
$$;

revoke all on function public.get_storefront_announcement() from public;
grant execute on function public.get_storefront_announcement() to anon, authenticated;

create or replace function public.apply_bundle_discount(
  p_order_id uuid,
  p_guest_token text default null
)
returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_order public.orders%rowtype;
  v_distinct integer;
  v_subtotal numeric(10, 2);
  v_discount numeric(10, 2);
begin
  select * into v_order
  from public.orders
  where id = p_order_id
    and (
      (v_user_id is not null and user_id = v_user_id)
      or (
        p_guest_token is not null
        and guest_access_token = p_guest_token
      )
    )
  for update;

  if not found then
    raise exception 'This bundle discount is not available for the order.';
  end if;

  if v_order.payment_status = 'paid' then
    raise exception 'This order is already paid.';
  end if;

  if coalesce(v_order.discount_amount, 0) > 0 then
    return v_order.discount_amount;
  end if;

  select count(distinct product_id), coalesce(sum(unit_price * quantity), 0)
  into v_distinct, v_subtotal
  from public.order_items
  where order_id = p_order_id
    and product_id is not null;

  if v_distinct < 2 then
    raise exception 'Add at least two different pieces to unlock the bundle discount.';
  end if;

  v_discount := round(v_subtotal * 0.10, 2);

  update public.orders
  set discount_amount = v_discount,
      discount_code = 'BUNDLE10',
      total = greatest(0, total - v_discount)
  where id = p_order_id;

  return v_discount;
end;
$$;

revoke all on function public.apply_bundle_discount(uuid, text) from public;
grant execute on function public.apply_bundle_discount(uuid, text) to anon, authenticated;

drop function if exists public.get_admin_custom_orders();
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
grant execute on function public.get_admin_custom_orders() to authenticated;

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
    when lower(coalesce(p_delivery_zone, '')) = 'central' then 0
    else greatest(v_product_fee, v_zone_fee)
  end;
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
  v_delivery_fee := case
    when lower(coalesce(p_delivery_zone, '')) = 'central' then 0
    else greatest(v_product_fee, v_zone_fee)
  end;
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

notify pgrst, 'reload schema';
