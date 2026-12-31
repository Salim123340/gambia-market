-- Migration: Add role column to profiles and update grants
alter table public.profiles
  add column if not exists role public.app_role not null default 'user';

-- Sync role from user_roles
update public.profiles p
set role = ur.role
from public.user_roles ur
where ur.user_id = p.id;

-- Update handle_new_user function to set role in profiles as well
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  assigned_role public.app_role;
begin
  select role into assigned_role
  from public.user_roles
  where user_id = new.id;

  if assigned_role is null then
    assigned_role := 'user';
    insert into public.user_roles (user_id, role)
    values (new.id, assigned_role)
    on conflict (user_id) do nothing;
  end if;

  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    assigned_role
  )
  on conflict (id) do update
  set role = coalesce(excluded.role, public.profiles.role);

  return new;
end;
$$;

-- Grant select permissions on profiles including role to anon and authenticated
drop policy if exists "Profiles are publicly readable" on public.profiles;

revoke select on public.profiles from anon, authenticated;

grant select (
  id,
  full_name,
  avatar_url,
  role,
  is_verified,
  created_at
) on public.profiles to anon, authenticated;

create policy "Profiles are publicly readable"
on public.profiles for select
to authenticated, anon
using (true);
