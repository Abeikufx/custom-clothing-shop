update public.orders
set status = 'pending'
where status = 'cancelled'
  and payment_status = 'pending'
  and payment_reference is not null;

create or replace function public.guard_unpaid_order_fulfillment()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.status is distinct from old.status
    and new.status in ('processing', 'ready', 'shipped', 'delivered')
    and new.payment_status <> 'paid' then
    raise exception 'An order must be paid before fulfillment can begin.'
      using errcode = 'check_violation';
  end if;

  if new.status is distinct from old.status
    and new.status = 'cancelled'
    and new.payment_status = 'pending'
    and new.payment_reference is not null then
    raise exception 'An order with an active payment cannot be cancelled.'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;
