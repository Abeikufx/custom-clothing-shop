create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default 'Customer',
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name)
  values (
    new.id,
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
      nullif(split_part(new.email, '@', 1), ''),
      'Customer'
    )
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

insert into public.profiles (id, name)
select
  users.id,
  coalesce(
    nullif(btrim(users.raw_user_meta_data ->> 'name'), ''),
    nullif(split_part(users.email, '@', 1), ''),
    'Customer'
  )
from auth.users as users
on conflict (id) do nothing;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  price numeric(10, 2) not null check (price >= 0),
  image_url text not null default '',
  description text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists products_created_at_idx
on public.products (created_at desc);

alter table public.products enable row level security;

drop policy if exists "Anyone can view active products"
on public.products;
create policy "Anyone can view active products"
on public.products
for select
to anon, authenticated
using (is_active or (select public.is_admin()));

drop policy if exists "Admins can add products"
on public.products;
create policy "Admins can add products"
on public.products
for insert
to authenticated
with check ((select public.is_admin()));

drop policy if exists "Admins can update products"
on public.products;
create policy "Admins can update products"
on public.products
for update
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

drop policy if exists "Admins can delete products"
on public.products;
create policy "Admins can delete products"
on public.products
for delete
to authenticated
using ((select public.is_admin()));

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'ready', 'shipped', 'delivered', 'cancelled')),
  payment_status text not null default 'pending'
    check (payment_status in ('pending', 'paid', 'failed')),
  payment_reference text unique,
  total numeric(10, 2) not null check (total >= 0),
  customer_name text not null,
  phone text not null,
  address text not null,
  city text not null,
  region text not null,
  delivery_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists orders_user_created_at_idx
on public.orders (user_id, created_at desc);

create index if not exists orders_created_at_idx
on public.orders (created_at desc);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  unit_price numeric(10, 2) not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now()
);

create index if not exists order_items_order_id_idx
on public.order_items (order_id);

alter table public.profiles enable row level security;
drop policy if exists "Users and admins can view profiles"
on public.profiles;
create policy "Users and admins can view profiles"
on public.profiles
for select
to authenticated
using (id = (select auth.uid()) or (select public.is_admin()));

alter table public.orders enable row level security;
drop policy if exists "Users and admins can view orders"
on public.orders;
create policy "Users and admins can view orders"
on public.orders
for select
to authenticated
using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Admins can update orders"
on public.orders;
create policy "Admins can update orders"
on public.orders
for update
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

alter table public.order_items enable row level security;
drop policy if exists "Users and admins can view order items"
on public.order_items;
create policy "Users and admins can view order items"
on public.order_items
for select
to authenticated
using (
  exists (
    select 1
    from public.orders
    where orders.id = order_items.order_id
      and (
        orders.user_id = (select auth.uid())
        or (select public.is_admin())
      )
  )
);

grant select on public.profiles to authenticated;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant select, update on public.orders to authenticated;
grant select on public.order_items to authenticated;

create or replace function public.create_order(
  p_items jsonb,
  p_customer_name text,
  p_phone text,
  p_address text,
  p_city text,
  p_region text,
  p_delivery_notes text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_order_id uuid;
  v_total numeric(10, 2);
begin
  if v_user_id is null then
    raise exception 'You must be signed in to place an order.';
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
    from jsonb_to_recordset(p_items) as item(product_id uuid, quantity integer)
    where item.product_id is null
      or item.quantity is null
      or item.quantity < 1
      or item.quantity > 100
  ) then
    raise exception 'Order item IDs and quantities are invalid.';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(p_items) as item(product_id uuid, quantity integer)
    left join public.products as product
      on product.id = item.product_id
    where product.id is null or not product.is_active
  ) then
    raise exception 'One or more products are no longer available.';
  end if;

  select sum(product.price * item.quantity)
  into v_total
  from jsonb_to_recordset(p_items) as item(product_id uuid, quantity integer)
  join public.products as product
    on product.id = item.product_id;

  if v_total is null or v_total <= 0 then
    raise exception 'Order total must be greater than zero.';
  end if;

  insert into public.orders (
    user_id,
    total,
    customer_name,
    phone,
    address,
    city,
    region,
    delivery_notes
  )
  values (
    v_user_id,
    v_total,
    btrim(p_customer_name),
    btrim(p_phone),
    btrim(p_address),
    btrim(p_city),
    btrim(p_region),
    coalesce(p_delivery_notes, '')
  )
  returning id into v_order_id;

  insert into public.order_items (
    order_id,
    product_id,
    product_name,
    unit_price,
    quantity
  )
  select
    v_order_id,
    product.id,
    product.name,
    product.price,
    sum(item.quantity)::integer
  from jsonb_to_recordset(p_items) as item(product_id uuid, quantity integer)
  join public.products as product
    on product.id = item.product_id
  group by product.id, product.name, product.price;

  return v_order_id;
end;
$$;

revoke all on function public.create_order(jsonb, text, text, text, text, text, text)
from public;
grant execute on function public.create_order(jsonb, text, text, text, text, text, text)
to authenticated;

create or replace function public.set_order_payment_reference(
  p_order_id uuid,
  p_payment_reference text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null
    or p_payment_reference is null
    or length(btrim(p_payment_reference)) = 0
    or length(p_payment_reference) > 255 then
    return false;
  end if;

  update public.orders
  set payment_reference = p_payment_reference
  where id = p_order_id
    and user_id = auth.uid()
    and status = 'pending'
    and payment_status <> 'paid';

  return found;
end;
$$;

revoke all on function public.set_order_payment_reference(uuid, text)
from public;
grant execute on function public.set_order_payment_reference(uuid, text)
to authenticated;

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
  where (select public.is_admin());
$$;

revoke all on function public.get_admin_dashboard_stats() from public;
grant execute on function public.get_admin_dashboard_stats() to authenticated;

notify pgrst, 'reload schema';
