-- Keep review edits distinct from first publication.
create or replace function public.set_product_review_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists product_reviews_set_updated_at on public.product_reviews;
create trigger product_reviews_set_updated_at
before update on public.product_reviews
for each row
execute function public.set_product_review_updated_at();

-- Discount helpers currently live in the hosted database but were never
-- committed as migrations. Create them only when missing so production
-- function bodies are left unchanged.
create table if not exists public.discount_codes (
  code text primary key,
  kind text not null check (kind in ('percent', 'fixed')),
  value numeric(10, 2) not null check (value > 0),
  expires_at timestamptz,
  max_uses integer check (max_uses is null or max_uses > 0),
  active boolean not null default true,
  product_id uuid references public.products(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.discount_codes enable row level security;

drop policy if exists "Admins can manage discount codes" on public.discount_codes;
create policy "Admins can manage discount codes"
on public.discount_codes
for all
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

alter table public.orders
  add column if not exists discount_amount numeric(10, 2) not null default 0
  check (discount_amount >= 0);

alter table public.orders
  add column if not exists discount_code text;

do $$
begin
  if not exists (
    select 1
    from pg_proc as proc
    join pg_namespace as ns on ns.oid = proc.pronamespace
    where ns.nspname = 'public'
      and proc.proname = 'discount_for_bag'
  ) then
    execute $fn$
      create function public.discount_for_bag(p_code text, p_ids uuid[])
      returns numeric
      language plpgsql
      stable
      security definer
      set search_path = public
      as $body$
      declare
        v_code public.discount_codes%rowtype;
        v_subtotal numeric(10, 2);
        v_discount numeric(10, 2);
      begin
        if auth.uid() is null then
          raise exception 'Sign in to apply a discount code.';
        end if;

        select *
        into v_code
        from public.discount_codes
        where upper(code) = upper(btrim(p_code))
          and active
          and (expires_at is null or expires_at >= now());

        if not found then
          raise exception 'This discount code is not valid.';
        end if;

        if v_code.max_uses is not null and (
          select count(*)
          from public.orders
          where discount_code = v_code.code
        ) >= v_code.max_uses then
          raise exception 'This discount code is not valid.';
        end if;

        if v_code.product_id is not null
          and (p_ids is null or not (v_code.product_id = any (p_ids))) then
          raise exception 'This discount code is not valid.';
        end if;

        select coalesce(sum(product.price), 0)
        into v_subtotal
        from public.products as product
        where product.id = any (coalesce(p_ids, array[]::uuid[]))
          and product.is_active
          and (v_code.product_id is null or product.id = v_code.product_id);

        if v_subtotal <= 0 then
          raise exception 'This discount code is not valid.';
        end if;

        if v_code.kind = 'percent' then
          v_discount := round(v_subtotal * (v_code.value / 100.0), 2);
        else
          v_discount := least(v_code.value, v_subtotal);
        end if;

        return greatest(v_discount, 0);
      end;
      $body$;
    $fn$;
  end if;

  if not exists (
    select 1
    from pg_proc as proc
    join pg_namespace as ns on ns.oid = proc.pronamespace
    where ns.nspname = 'public'
      and proc.proname = 'apply_discount'
  ) then
    execute $fn$
      create function public.apply_discount(p_code text, p_order_id uuid)
      returns numeric
      language plpgsql
      security definer
      set search_path = public
      as $body$
      declare
        v_user_id uuid := auth.uid();
        v_order public.orders%rowtype;
        v_ids uuid[];
        v_discount numeric(10, 2);
      begin
        if v_user_id is null then
          raise exception 'Sign in to apply a discount code.';
        end if;

        select *
        into v_order
        from public.orders
        where id = p_order_id
          and user_id = v_user_id
        for update;

        if not found then
          raise exception 'This discount code is not valid.';
        end if;

        if v_order.discount_code is not null then
          raise exception 'This discount code is not valid.';
        end if;

        select coalesce(array_agg(product_id), array[]::uuid[])
        into v_ids
        from public.order_items
        where order_id = p_order_id
          and product_id is not null;

        v_discount := public.discount_for_bag(p_code, v_ids);

        update public.orders
        set
          discount_code = upper(btrim(p_code)),
          discount_amount = v_discount,
          total = greatest(total - v_discount, 0)
        where id = p_order_id;

        return v_discount;
      end;
      $body$;
    $fn$;
  end if;
end;
$$;

do $$
declare
  fn record;
begin
  for fn in
    select proc.oid::regprocedure as signature
    from pg_proc as proc
    join pg_namespace as ns on ns.oid = proc.pronamespace
    where ns.nspname = 'public'
      and proc.proname in ('discount_for_bag', 'apply_discount', 'discount_for')
  loop
    execute format('revoke all on function %s from public, anon', fn.signature);
    execute format('grant execute on function %s to authenticated', fn.signature);
  end loop;
end;
$$;

notify pgrst, 'reload schema';
