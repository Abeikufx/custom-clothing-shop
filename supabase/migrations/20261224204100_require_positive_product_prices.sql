update public.products
set is_active = false
where price <= 0
  and is_active;

alter table public.products
drop constraint if exists products_price_check;

alter table public.products
add constraint products_price_positive_check
check (price > 0 or not is_active);

notify pgrst, 'reload schema';
