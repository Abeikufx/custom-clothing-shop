create table if not exists public.custom_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  phone text not null,
  email text,
  garment_type text not null,
  print_placement text not null,
  print_text text,
  print_size text not null,
  artwork_path text,
  preview_path text,
  status text not null default 'new',
  admin_notes text,
  created_at timestamptz not null default now()
);

alter table public.custom_orders enable row level security;

create policy "Users can create their custom orders"
on public.custom_orders
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can view their custom orders"
on public.custom_orders
for select
to authenticated
using (
  (select auth.uid()) = user_id
  or exists (
    select 1 from public.profiles
    where profiles.id = (select auth.uid())
      and profiles.role = 'admin'
  )
);

create policy "Admins can update custom orders"
on public.custom_orders
for update
to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = (select auth.uid())
      and profiles.role = 'admin'
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = (select auth.uid())
      and profiles.role = 'admin'
  )
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'custom-orders',
  'custom-orders',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Users can upload custom order artwork"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'custom-orders'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "Users and admins can view custom order artwork"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'custom-orders'
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or exists (
      select 1 from public.profiles
      where profiles.id = (select auth.uid())
        and profiles.role = 'admin'
    )
  )
);
