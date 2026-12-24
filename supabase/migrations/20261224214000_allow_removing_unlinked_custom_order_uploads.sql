grant delete on storage.objects to authenticated;

create policy "Users can remove unlinked custom order uploads"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'custom-orders'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and not exists (
    select 1
    from public.custom_orders as custom_order
    where custom_order.user_id = (select auth.uid())
      and (
        custom_order.artwork_path = storage.objects.name
        or custom_order.preview_path = storage.objects.name
      )
  )
);
