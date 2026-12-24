create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null default 'Customer',
  rating smallint not null check (rating between 1 and 5),
  comment text not null check (char_length(btrim(comment)) between 1 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, user_id)
);

alter table public.product_reviews enable row level security;

create policy "Anyone can read product reviews"
on public.product_reviews
for select
to anon, authenticated
using (true);

create policy "Signed-in customers can add their own reviews"
on public.product_reviews
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Customers can edit their own reviews"
on public.product_reviews
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Customers can delete their own reviews"
on public.product_reviews
for delete
to authenticated
using ((select auth.uid()) = user_id);

create index if not exists product_reviews_product_created_at_idx
on public.product_reviews (product_id, created_at desc);
