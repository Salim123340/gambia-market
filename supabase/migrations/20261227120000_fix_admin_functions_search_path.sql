create or replace function public.has_role(role_name public.app_role)
returns boolean
language sql
stable
security definer
set search_path = 'public'
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = (select auth.uid())
      and role = role_name
  );
$$;

create or replace function public.prevent_profile_verification_change()
returns trigger
language plpgsql
security definer
set search_path = 'public'
as $$
begin
  if (
    old.is_verified is distinct from new.is_verified
    and not public.has_role('admin'::public.app_role)
  ) then
    raise exception 'Only administrators can change profile verification.';
  end if;

  return new;
end;
$$;

create or replace function public.admin_review_commission_receipt(
  receipt_id uuid,
  decision text
)
returns void
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  receipt_seller_id uuid;
begin
  if not public.has_role('admin'::public.app_role) then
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
  end if;
end;
$$;

create or replace function public.admin_set_seller_trusted(
  target_seller_id uuid,
  new_trusted boolean
)
returns void
language plpgsql
security definer
set search_path = 'public'
as $$
begin
  if not public.has_role('admin'::public.app_role) then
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
