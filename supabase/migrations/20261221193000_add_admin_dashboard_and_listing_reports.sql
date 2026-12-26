alter table public.listings
add column if not exists is_hidden boolean not null default false;

create index if not exists listings_is_hidden_created_at_idx
on public.listings(is_hidden, created_at desc);

alter policy "Listings are publicly readable"
on public.listings
using (
  is_hidden = false
  or seller_id = (select auth.uid())
  or public.has_role('admin')
);

create policy "Admins can update listings"
on public.listings for update
to authenticated
using (public.has_role('admin'))
with check (public.has_role('admin'));

create policy "Admins can delete listings"
on public.listings for delete
to authenticated
using (public.has_role('admin'));

create table public.listing_reports (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason text not null
    check (reason in ('spam', 'fraud', 'misleading', 'prohibited', 'other')),
  details text not null check (char_length(details) between 1 and 1500),
  status text not null default 'pending'
    check (status in ('pending', 'reviewed', 'resolved')),
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index listing_reports_status_created_at_idx
on public.listing_reports(status, created_at desc);

create index listing_reports_listing_created_at_idx
on public.listing_reports(listing_id, created_at desc);

alter table public.listing_reports enable row level security;

create policy "Users can read their own listing reports"
on public.listing_reports for select
to authenticated
using (
  reporter_id = (select auth.uid())
  or public.has_role('admin')
);

create policy "Users can submit listing reports"
on public.listing_reports for insert
to authenticated
with check (reporter_id = (select auth.uid()));

create policy "Admins can update listing reports"
on public.listing_reports for update
to authenticated
using (public.has_role('admin'))
with check (public.has_role('admin'));

create trigger listing_reports_updated_at
before update on public.listing_reports
for each row execute function public.handle_updated_at();

create or replace function public.admin_review_commission_receipt(
  receipt_id uuid,
  decision text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  receipt_seller_id uuid;
begin
  if not public.has_role('admin') then
    raise exception 'Only administrators can review commission receipts.';
  end if;

  if decision not in ('approved', 'rejected') then
    raise exception 'Decision must be approved or rejected.';
  end if;

  select seller_id
  into receipt_seller_id
  from public.commission_receipts
  where id = receipt_id
  for update;

  if receipt_seller_id is null then
    raise exception 'Commission receipt not found.';
  end if;

  update public.commission_receipts
  set status = decision,
      reviewed_at = now()
  where id = receipt_id;

  if decision = 'approved' then
    update public.profiles
    set is_verified = true
    where id = receipt_seller_id;
  end;
end;
$$;

  if decision = 'approved' then
    update public.profiles
    set is_verified = true
    where id = receipt_seller_id;
  end if;


  create or replace function public.admin_set_seller_trusted(
    target_seller_id uuid,
    new_trusted boolean
  )
  returns void
  language plpgsql
  security definer
  set search_path = ''
  as $$
  begin
    if not public.has_role('admin') then
      raise exception 'Only administrators can update trusted seller status.';
    end if;

    update public.profiles
    set is_verified = new_trusted
    where id = target_seller_id;

    if not found then
      raise exception 'Seller profile not found.';
    end if;
  end;
  $$;
