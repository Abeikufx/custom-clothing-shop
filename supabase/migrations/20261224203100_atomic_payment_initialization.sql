update public.orders
set
  payment_status = 'failed',
  payment_reference = null,
  payment_authorization_url = null
where payment_status = 'pending'
  and payment_reference is not null
  and payment_authorization_url is null;

drop function if exists public.set_order_payment_reference(uuid, text);
drop function if exists public.set_order_payment_authorization_url(uuid, text, text);
drop function if exists public.mark_order_payment_attempt_failed(uuid, text);

create or replace function public.set_order_payment_details(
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
    or p_payment_reference is null
    or length(btrim(p_payment_reference)) = 0
    or length(p_payment_reference) > 255
    or p_payment_authorization_url is null
    or p_payment_authorization_url not like 'https://checkout.paystack.com/%' then
    return false;
  end if;

  update public.orders
  set
    payment_reference = p_payment_reference,
    payment_authorization_url = p_payment_authorization_url,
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

revoke all on function public.set_order_payment_details(uuid, text, text)
from public;
grant execute on function public.set_order_payment_details(uuid, text, text)
to authenticated;

notify pgrst, 'reload schema';
