-- Hotfix: studio column grants, guest order lookup column, security hygiene.
-- Already applied in production as fix_studio_grants_and_guest_order_lookup.
grant select (proof_status, proof_url, quote_amount, design_payload, measurements, revision_notes)
  on public.custom_orders to authenticated;
grant insert (proof_status, quote_amount, design_payload, measurements)
  on public.custom_orders to authenticated;

alter table public.order_items add column if not exists created_at timestamptz not null default now();

alter function public.delivery_zone_fee(text) set search_path = public;
alter function public.set_product_review_updated_at() set search_path = public;

revoke execute on function public.approve_bank_transfer(uuid) from anon;
revoke execute on function public.set_staff_role(uuid, text) from anon;
revoke execute on function public.customer_update_proof(uuid, text, text) from anon;

notify pgrst, 'reload schema';
