create or replace function public.guard_unpaid_order_fulfillment()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.status in ('processing', 'ready', 'shipped', 'delivered')
    and new.payment_status <> 'paid' then
    raise exception 'An order must be paid before fulfillment can begin.'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

drop trigger if exists guard_unpaid_order_fulfillment on public.orders;
create trigger guard_unpaid_order_fulfillment
before update of status, payment_status on public.orders
for each row
execute function public.guard_unpaid_order_fulfillment();
