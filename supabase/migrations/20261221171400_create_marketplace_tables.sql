create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.cities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null,
  price_gmd numeric(12, 2) not null check (price_gmd >= 0),
  category_id uuid not null references public.categories(id),
  city_id uuid not null references public.cities(id),
  condition text not null check (condition in ('new', 'used', 'fair')),
  images text[] not null default '{}',
  phone text not null check (phone ~ '^\\+220[0-9]{7}$'),
  status text not null default 'active'
    check (status in ('active', 'sold')),
  commission_pledged boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index listings_category_id_idx on public.listings(category_id);
create index listings_city_id_idx on public.listings(city_id);
create index listings_seller_id_idx on public.listings(seller_id);
create index listings_status_created_at_idx
on public.listings(status, created_at desc);

alter table public.categories enable row level security;
alter table public.cities enable row level security;
alter table public.listings enable row level security;

create or replace function public.has_role(role_name public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = (select auth.uid())
      and role = role_name
  );
$$;

create policy "Categories are publicly readable"
on public.categories for select
to anon, authenticated
using (is_active);

create policy "Admins can insert categories"
on public.categories for insert
to authenticated
with check (public.has_role('admin'));

create policy "Admins can update categories"
on public.categories for update
to authenticated
using (public.has_role('admin'))
with check (public.has_role('admin'));

create policy "Admins can delete categories"
on public.categories for delete
to authenticated
using (public.has_role('admin'));

create policy "Cities are publicly readable"
on public.cities for select
to anon, authenticated
using (is_active);

create policy "Admins can insert cities"
on public.cities for insert
to authenticated
with check (public.has_role('admin'));

create policy "Admins can update cities"
on public.cities for update
to authenticated
using (public.has_role('admin'))
with check (public.has_role('admin'));

create policy "Admins can delete cities"
on public.cities for delete
to authenticated
using (public.has_role('admin'));

create policy "Active listings are publicly readable"
on public.listings for select
to anon, authenticated
using (
  status = 'active'
  or seller_id = (select auth.uid())
);

create policy "Users can create their own pledged listings"
on public.listings for insert
to authenticated
with check (
  seller_id = (select auth.uid())
  and commission_pledged = true
);

create policy "Users can update their own pledged listings"
on public.listings for update
to authenticated
using (seller_id = (select auth.uid()))
with check (
  seller_id = (select auth.uid())
  and commission_pledged = true
);

create trigger listings_updated_at
before update on public.listings
for each row execute function public.handle_updated_at();

insert into public.categories (name, slug)
values
  ('Vehicles', 'vehicles'),
  ('Real Estate', 'real-estate'),
  ('Electronics', 'electronics'),
  ('Furniture', 'furniture'),
  ('Jobs', 'jobs'),
  ('Services', 'services')
on conflict (slug) do update
set name = excluded.name,
    is_active = true;

insert into public.cities (name, slug)
values
  ('Banjul', 'banjul'),
  ('Serrekunda', 'serrekunda'),
  ('Brikama', 'brikama'),
  ('Bakau', 'bakau'),
  ('Brusubi', 'brusubi'),
  ('Kololi', 'kololi'),
  ('Kotu', 'kotu'),
  ('Lamin', 'lamin'),
  ('Sukuta', 'sukuta'),
  ('Farafenni', 'farafenni'),
  ('Basse', 'basse')
on conflict (slug) do update
set name = excluded.name,
    is_active = true;
