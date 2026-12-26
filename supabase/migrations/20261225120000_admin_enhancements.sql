alter table public.listing_reports
add column if not exists admin_reply text;

create policy "Admins can delete commission receipts"
on public.commission_receipts for delete
to authenticated
using (public.has_role('admin'));

create policy "Admins can delete storage commission receipts"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'commission-receipts'
  and public.has_role('admin')
);
