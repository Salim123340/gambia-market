-- Add parent_id column to listing_comments for nested comment/reply support
alter table public.listing_comments
add column if not exists parent_id uuid references public.listing_comments(id) on delete cascade;

create index if not exists listing_comments_parent_id_idx
on public.listing_comments(parent_id);
