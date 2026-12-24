drop policy if exists "Users can create their custom orders"
on public.custom_orders;
create policy "Users can create their custom orders"
on public.custom_orders
for insert
to authenticated
with check (
  (select auth.uid()) = user_id
  and status = 'new'
  and admin_notes is null
);

revoke select on public.custom_orders from anon, authenticated;
grant select (
  id,
  user_id,
  customer_name,
  phone,
  email,
  garment_type,
  print_placement,
  print_text,
  print_size,
  artwork_path,
  preview_path,
  status,
  created_at
) on public.custom_orders to authenticated;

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
  created_at timestamptz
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
    custom_order.created_at
  from public.custom_orders as custom_order
  where (select public.is_admin())
  order by custom_order.created_at desc;
$$;

revoke all on function public.get_admin_custom_orders() from public;
grant execute on function public.get_admin_custom_orders() to authenticated;

notify pgrst, 'reload schema';
