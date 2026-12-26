-- Keep delivery pricing authoritative in PostgreSQL and preserve size per order line.
alter table public.products
  add column if not exists delivery_fee numeric(10, 2) not null default 0
  check (delivery_fee >= 0);

alter table public.orders
  add column if not exists delivery_fee numeric(10, 2) not null default 0
  check (delivery_fee >= 0);

alter table public.order_items
  add column if not exists size text;

-- Existing orders predate the separate delivery fee field. Their historic total
-- cannot be reliably split, so leave delivery_fee at zero for those records.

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
  v_subtotal numeric(10, 2);
  v_delivery_fee numeric(10, 2);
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
  into v_subtotal, v_delivery_fee
  from jsonb_to_recordset(p_items) as item(product_id uuid, quantity integer, size text)
  join public.products as product on product.id = item.product_id;

  v_total := v_subtotal + v_delivery_fee;
  if v_total <= 0 then
    raise exception 'Order total must be greater than zero.';
  end if;

  insert into public.orders (
    user_id, total, delivery_fee, customer_name, phone,
    address, city, region, delivery_notes
  ) values (
    v_user_id, v_total, v_delivery_fee, btrim(p_customer_name), btrim(p_phone),
    btrim(p_address), btrim(p_city), btrim(p_region), coalesce(p_delivery_notes, '')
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

  return v_order_id;
end;
$$;

revoke all on function public.create_order(jsonb, text, text, text, text, text, text)
from public;
grant execute on function public.create_order(jsonb, text, text, text, text, text, text)
to authenticated;

notify pgrst, 'reload schema';
