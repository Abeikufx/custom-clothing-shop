create or replace function public.has_paid_product_order(p_product_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.orders as orders
    join public.order_items as order_items
      on order_items.order_id = orders.id
    where orders.user_id = (select auth.uid())
      and orders.payment_status = 'paid'
      and order_items.product_id = p_product_id
  );
$$;

revoke all on function public.has_paid_product_order(uuid) from public;
grant execute on function public.has_paid_product_order(uuid) to authenticated;

drop policy if exists "Signed-in customers can add their own reviews"
on public.product_reviews;
create policy "Verified customers can add reviews"
on public.product_reviews
for insert
to authenticated
with check (
  (select auth.uid()) = user_id
  and (select public.has_paid_product_order(product_id))
);

drop policy if exists "Customers can edit their own reviews"
on public.product_reviews;
create policy "Verified customers can edit their own reviews"
on public.product_reviews
for update
to authenticated
using ((select auth.uid()) = user_id)
with check (
  (select auth.uid()) = user_id
  and (select public.has_paid_product_order(product_id))
);

notify pgrst, 'reload schema';
