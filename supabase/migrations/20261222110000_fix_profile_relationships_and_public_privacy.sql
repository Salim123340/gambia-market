alter table public.listings
drop constraint if exists listings_seller_id_fkey;

alter table public.listings
add constraint listings_seller_id_fkey
foreign key (seller_id)
references public.profiles(id)
on delete cascade;

alter table public.listing_comments
drop constraint if exists listing_comments_user_id_fkey;

alter table public.listing_comments
add constraint listing_comments_user_id_fkey
foreign key (user_id)
references public.profiles(id)
on delete cascade;

alter table public.commission_receipts
drop constraint if exists commission_receipts_seller_id_fkey;

alter table public.commission_receipts
add constraint commission_receipts_seller_id_fkey
foreign key (seller_id)
references public.profiles(id)
on delete cascade;

alter table public.listing_reports
drop constraint if exists listing_reports_reporter_id_fkey;

alter table public.listing_reports
add constraint listing_reports_reporter_id_fkey
foreign key (reporter_id)
references public.profiles(id)
on delete cascade;

revoke select on public.profiles from anon;

grant select (
  id,
  full_name,
  is_verified,
  created_at
) on public.profiles to anon;
