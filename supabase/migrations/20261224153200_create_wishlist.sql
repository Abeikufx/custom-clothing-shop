create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

alter table public.wishlist_items enable row level security;

drop policy if exists "Users can view their wishlist"
on public.wishlist_items;

create policy "Users can view their wishlist"
on public.wishlist_items
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can add to their wishlist"
on public.wishlist_items;

create policy "Users can add to their wishlist"
on public.wishlist_items
for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can remove from their wishlist"
on public.wishlist_items;

create policy "Users can remove from their wishlist"
on public.wishlist_items
for delete
to authenticated
using ((select auth.uid()) = user_id);

create index if not exists wishlist_items_user_created_at_idx
on public.wishlist_items (user_id, created_at desc);

grant select, insert, delete on public.wishlist_items to authenticated;

notify pgrst, 'reload schema';
