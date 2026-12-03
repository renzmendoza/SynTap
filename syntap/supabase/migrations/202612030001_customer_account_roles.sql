create table if not exists public.account_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'customer'
    check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.account_roles enable row level security;
grant select on public.account_roles to authenticated;

drop policy if exists "Users can read their own account role" on public.account_roles;
create policy "Users can read their own account role"
  on public.account_roles for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.sync_customer_account_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.account_roles (user_id, role)
  values (new.id, 'customer')
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists sync_customer_account_role on auth.users;
create trigger sync_customer_account_role
after insert on auth.users
for each row execute function public.sync_customer_account_role();

create or replace function public.sync_admin_account_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    update public.account_roles
    set role = 'customer', updated_at = now()
    where user_id = old.user_id;
    return old;
  end if;

  insert into public.account_roles (user_id, role)
  values (new.user_id, 'admin')
  on conflict (user_id) do update
  set role = 'admin', updated_at = now();
  return new;
end;
$$;

drop trigger if exists sync_admin_account_role_insert on public.admin_users;
create trigger sync_admin_account_role_insert
after insert on public.admin_users
for each row execute function public.sync_admin_account_role();

drop trigger if exists sync_admin_account_role_delete on public.admin_users;
create trigger sync_admin_account_role_delete
after delete on public.admin_users
for each row execute function public.sync_admin_account_role();

insert into public.account_roles (user_id, role)
select au.id,
       case when exists (
         select 1 from public.admin_users admin where admin.user_id = au.id
       ) then 'admin' else 'customer' end
from auth.users au
on conflict (user_id) do update
set role = case
  when exists (
    select 1 from public.admin_users admin
    where admin.user_id = excluded.user_id
  ) then 'admin'
  else 'customer'
end,
updated_at = now();

create or replace function public.get_account_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when exists (
      select 1
      from public.admin_users admin
      where admin.user_id = (select auth.uid())
    ) then 'admin'
    when (select auth.uid()) is null then 'unknown'
    else 'customer'
  end;
$$;

revoke all on function public.get_account_role() from public;
grant execute on function public.get_account_role() to authenticated;
