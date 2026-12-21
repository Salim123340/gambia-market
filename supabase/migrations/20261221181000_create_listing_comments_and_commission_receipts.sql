alter table public.profiles
add column if not exists is_verified boolean not null default false;

create or replace function public.prevent_profile_verification_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (
    old.is_verified is distinct from new.is_verified
    and not public.has_role('admin')
  ) then
    raise exception 'Only administrators can change profile verification.';
  end if;

  return new;
end;
$$;

create trigger profiles_verification_protection
before update on public.profiles
for each row execute function public.prevent_profile_verification_change();

drop policy if exists "Active listings are publicly readable"
on public.listings;

create policy "Listings are publicly readable"
on public.listings for select
to anon, authenticated
using (true);

create policy "Users can delete their own listings"
on public.listings for delete
to authenticated
using (seller_id = (select auth.uid()));

create table public.listing_comments (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index listing_comments_listing_created_at_idx
on public.listing_comments(listing_id, created_at desc);

alter table public.listing_comments enable row level security;

create policy "Listing comments are publicly readable"
on public.listing_comments for select
to anon, authenticated
using (true);

create policy "Users can create their own listing comments"
on public.listing_comments for insert
to authenticated
with check (user_id = (select auth.uid()));

create policy "Users can update their own listing comments"
on public.listing_comments for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "Users can delete their own listing comments"
on public.listing_comments for delete
to authenticated
using (user_id = (select auth.uid()));

create trigger listing_comments_updated_at
before update on public.listing_comments
for each row execute function public.handle_updated_at();

create table public.commission_receipts (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references auth.users(id) on delete cascade,
  listing_reference text not null check (char_length(listing_reference) between 1 and 120),
  amount_gmd numeric(12, 2) not null check (amount_gmd > 0),
  payment_method text not null
    check (payment_method in ('Wave', 'QMoney', 'Bank Transfer')),
  receipt_path text not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  admin_notes text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create index commission_receipts_seller_created_at_idx
on public.commission_receipts(seller_id, created_at desc);

create index commission_receipts_status_created_at_idx
on public.commission_receipts(status, created_at desc);

alter table public.commission_receipts enable row level security;

create policy "Sellers can read their own commission receipts"
on public.commission_receipts for select
to authenticated
using (
  seller_id = (select auth.uid())
  or public.has_role('admin')
);

create policy "Sellers can submit commission receipts"
on public.commission_receipts for insert
to authenticated
with check (seller_id = (select auth.uid()));

create policy "Admins can update commission receipts"
on public.commission_receipts for update
to authenticated
using (public.has_role('admin'))
with check (public.has_role('admin'));

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'commission-receipts',
  'commission-receipts',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Sellers and admins can read commission receipts"
on storage.objects for select
to authenticated
using (
  bucket_id = 'commission-receipts'
  and (
    (storage.foldername(name))[1] = (select auth.uid()::text)
    or public.has_role('admin')
  )
);

create policy "Sellers can upload commission receipts"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'commission-receipts'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

create policy "Sellers can delete their own commission receipts"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'commission-receipts'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);
