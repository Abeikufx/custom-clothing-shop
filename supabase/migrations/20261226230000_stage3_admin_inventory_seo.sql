-- Stage 3: staff roles, inventory settings, bank-transfer approval, discount scheduling.
-- Existing role = 'admin' remains a full owner so current admins are never locked out.

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check
  check (role in ('customer', 'admin', 'owner', 'super_admin', 'manager', 'fulfilment', 'support'));

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role in ('admin', 'owner', 'super_admin', 'manager')
  );
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role in ('admin', 'owner', 'super_admin', 'manager', 'fulfilment', 'support')
  );
$$;

revoke all on function public.is_staff() from public;
grant execute on function public.is_staff() to anon, authenticated;

create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  updated_at timestamptz not null default now()
);

insert into public.store_settings (id, low_stock_threshold)
values (1, 5)
on conflict (id) do nothing;

alter table public.store_settings enable row level security;
drop policy if exists "Staff can read store settings" on public.store_settings;
create policy "Staff can read store settings"
on public.store_settings for select to authenticated
using ((select public.is_staff()));
drop policy if exists "Admins can update store settings" on public.store_settings;
create policy "Admins can update store settings"
on public.store_settings for update to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));
grant select, update on public.store_settings to authenticated;

alter table public.discount_codes add column if not exists starts_at timestamptz;
alter table public.products add column if not exists is_limited boolean not null default false;
alter table public.products add column if not exists available_sizes text;

drop policy if exists "Staff can view orders" on public.orders;
create policy "Staff can view orders"
on public.orders for select to authenticated
using ((select public.is_staff()) or user_id = (select auth.uid()));

drop policy if exists "Staff can update fulfilment" on public.orders;
create policy "Staff can update fulfilment"
on public.orders for update to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));

drop policy if exists "Staff can view aftercare" on public.aftercare_requests;
create policy "Staff can view aftercare"
on public.aftercare_requests for select to authenticated
using ((select public.is_staff()) or user_id = (select auth.uid()));

drop policy if exists "Staff can update aftercare" on public.aftercare_requests;
create policy "Staff can update aftercare"
on public.aftercare_requests for update to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));

drop policy if exists "Staff can update community photos" on public.community_photos;
create policy "Staff can update community photos"
on public.community_photos for update to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));

drop policy if exists "Staff can view community photos" on public.community_photos;
create policy "Staff can view community photos"
on public.community_photos for select to authenticated
using (status = 'approved' or user_id = (select auth.uid()) or (select public.is_staff()));

create or replace function public.approve_bank_transfer(p_order_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() and not exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('fulfilment', 'support')
  ) then
    return false;
  end if;

  update public.orders
  set payment_status = 'paid',
      paid_at = coalesce(paid_at, now())
  where id = p_order_id
    and payment_method = 'bank_transfer'
    and payment_status = 'pending';

  return found;
end;
$$;

revoke all on function public.approve_bank_transfer(uuid) from public;
grant execute on function public.approve_bank_transfer(uuid) to authenticated;

create or replace function public.set_staff_role(p_user_id uuid, p_role text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'owner', 'super_admin')
  ) then
    return false;
  end if;

  if p_role not in ('customer', 'admin', 'owner', 'super_admin', 'manager', 'fulfilment', 'support') then
    raise exception 'Unknown staff role.';
  end if;

  update public.profiles set role = p_role where id = p_user_id;
  return found;
end;
$$;

revoke all on function public.set_staff_role(uuid, text) from public;
grant execute on function public.set_staff_role(uuid, text) to authenticated;

notify pgrst, 'reload schema';
