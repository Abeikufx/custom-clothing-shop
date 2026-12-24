alter table public.orders
add column if not exists payment_authorization_url text,
add column if not exists paid_at timestamptz;

update public.orders
set paid_at = created_at
where payment_status = 'paid'
  and paid_at is null;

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
  set
    payment_reference = p_payment_reference,
    payment_authorization_url = null,
    payment_status = 'pending'
  where id = p_order_id
    and user_id = auth.uid()
    and status = 'pending'
    and (
      (payment_status = 'pending' and payment_reference is null)
      or payment_status = 'failed'
    );

  return found;
end;
$$;

create or replace function public.set_order_payment_authorization_url(
  p_order_id uuid,
  p_payment_reference text,
  p_payment_authorization_url text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null
    or p_payment_authorization_url is null
    or p_payment_authorization_url not like 'https://checkout.paystack.com/%' then
    return false;
  end if;

  update public.orders
  set payment_authorization_url = p_payment_authorization_url
  where id = p_order_id
    and user_id = auth.uid()
    and status = 'pending'
    and payment_status = 'pending'
    and payment_reference = p_payment_reference;

  return found;
end;
$$;

create or replace function public.mark_order_payment_attempt_failed(
  p_order_id uuid,
  p_payment_reference text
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

  update public.orders
  set
    payment_status = 'failed',
    payment_authorization_url = null
  where id = p_order_id
    and user_id = auth.uid()
    and status = 'pending'
    and payment_status = 'pending'
    and payment_reference = p_payment_reference;

  return found;
end;
$$;

revoke all on function public.set_order_payment_reference(uuid, text)
from public;
revoke all on function public.set_order_payment_authorization_url(uuid, text, text)
from public;
revoke all on function public.mark_order_payment_attempt_failed(uuid, text)
from public;

grant execute on function public.set_order_payment_reference(uuid, text)
to authenticated;
grant execute on function public.set_order_payment_authorization_url(uuid, text, text)
to authenticated;
grant execute on function public.mark_order_payment_attempt_failed(uuid, text)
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
        and paid_at >= (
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
