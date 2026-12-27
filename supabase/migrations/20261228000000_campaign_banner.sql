alter table public.store_settings
  add column if not exists campaign jsonb not null default '{}'::jsonb;

create or replace function public.public_campaign()
returns jsonb language sql stable security definer set search_path to '' as $$
  select campaign from public.store_settings where id = 1;
$$;

revoke all on function public.public_campaign() from public;
grant execute on function public.public_campaign() to anon, authenticated;
