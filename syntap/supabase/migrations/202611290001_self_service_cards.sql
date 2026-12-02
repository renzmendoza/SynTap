create extension if not exists pgcrypto;

alter table public.digital_cards
  add column if not exists card_identifier text,
  add column if not exists management_type text not null default 'admin-managed'
    check (management_type in ('admin-managed', 'self-service')),
  add column if not exists inventory_status text not null default 'active'
    check (inventory_status in ('unclaimed', 'pending_activation', 'active', 'suspended', 'retired')),
  add column if not exists owner_account_id uuid references auth.users (id) on delete set null,
  add column if not exists claimed_at timestamptz;

create unique index if not exists digital_cards_card_identifier_uidx
  on public.digital_cards (card_identifier)
  where card_identifier is not null;
create index if not exists digital_cards_owner_idx
  on public.digital_cards (owner_account_id);
create index if not exists digital_cards_inventory_status_idx
  on public.digital_cards (inventory_status, updated_at desc);

create table if not exists public.card_activation_codes (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.digital_cards (id) on delete cascade,
  code_hash text not null,
  expires_at timestamptz,
  used boolean not null default false,
  used_at timestamptz,
  used_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists card_activation_codes_card_idx
  on public.card_activation_codes (card_id, used, created_at desc);

create table if not exists public.card_ownership_events (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.digital_cards (id) on delete cascade,
  action text not null,
  from_owner uuid references auth.users (id) on delete set null,
  to_owner uuid references auth.users (id) on delete set null,
  performed_by uuid references auth.users (id) on delete set null,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists card_ownership_events_card_idx
  on public.card_ownership_events (card_id, created_at desc);

alter table public.card_activation_codes enable row level security;
alter table public.card_ownership_events enable row level security;

create or replace function public.is_card_owner(target_card_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.digital_cards
    where id = target_card_id
      and owner_account_id = (select auth.uid())
  );
$$;

revoke all on function public.is_card_owner(uuid) from public;
grant execute on function public.is_card_owner(uuid) to authenticated;

drop policy if exists "Customers can view owned cards" on public.digital_cards;
create policy "Customers can view owned cards"
  on public.digital_cards for select to authenticated
  using (owner_account_id = (select auth.uid()));

drop policy if exists "Customers can update owned self-service cards" on public.digital_cards;
create policy "Customers can update owned self-service cards"
  on public.digital_cards for update to authenticated
  using (
    owner_account_id = (select auth.uid())
    and management_type = 'self-service'
  )
  with check (
    owner_account_id = (select auth.uid())
    and management_type = 'self-service'
    and inventory_status = 'active'
  );

create or replace function public.activation_card_preview(profile_slug text)
returns table (
  card_id uuid,
  slug text,
  card_identifier text,
  inventory_status text,
  management_type text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  return query
  select c.id, c.slug, c.card_identifier, c.inventory_status, c.management_type
  from public.digital_cards c
  where c.slug = profile_slug
  limit 1;
end;
$$;

revoke all on function public.activation_card_preview(text) from public;
grant execute on function public.activation_card_preview(text) to anon, authenticated;

create or replace function public.create_self_service_card(
  profile_slug text,
  identifier text,
  activation_code text
)
returns table (card_id uuid, public_url text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  safe_slug text;
  target_id uuid;
  crypto_schema text;
  activation_hash text;
begin
  if not (select public.is_admin()) then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  safe_slug := lower(regexp_replace(trim(profile_slug), '[^a-zA-Z0-9]+', '-', 'g'));
  safe_slug := trim(both '-' from safe_slug);
  if safe_slug = '' or length(safe_slug) > 120 then
    raise exception 'A valid permanent card slug is required';
  end if;
  if length(coalesce(activation_code, '')) < 8 then
    raise exception 'Activation code must contain at least 8 characters';
  end if;

  select ns.nspname into crypto_schema
  from pg_catalog.pg_extension ext
  join pg_catalog.pg_namespace ns on ns.oid = ext.extnamespace
  where ext.extname = 'pgcrypto';

  if crypto_schema is null then
    raise exception 'The pgcrypto extension is not installed';
  end if;

  execute pg_catalog.format(
    'select %I.crypt($1, %I.gen_salt(''bf''))',
    crypto_schema,
    crypto_schema
  )
  into activation_hash
  using activation_code;

  insert into public.digital_cards (
    slug, full_name, status, management_type, inventory_status, card_identifier
  )
  values (safe_slug, 'Unnamed card', 'draft', 'self-service', 'unclaimed', trim(identifier))
  returning id into target_id;

  insert into public.card_activation_codes (card_id, code_hash)
  values (target_id, activation_hash);

  insert into public.card_ownership_events (card_id, action, performed_by, notes)
  values (target_id, 'created', (select auth.uid()), 'Self-service card created');

  return query select target_id, safe_slug;
end;
$$;

revoke all on function public.create_self_service_card(text, text, text) from public;
grant execute on function public.create_self_service_card(text, text, text) to authenticated;

create or replace function public.claim_self_service_card(
  profile_slug text,
  activation_code text
)
returns table (card_id uuid, public_slug text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_card public.digital_cards%rowtype;
  target_code public.card_activation_codes%rowtype;
  owner_user_id uuid;
  crypto_schema text;
  code_valid boolean;
begin
  owner_user_id := (select auth.uid());
  if owner_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select * into target_card
  from public.digital_cards
  where slug = profile_slug
  for update;

  if target_card.id is null then
    raise exception 'Card not found';
  end if;
  if target_card.management_type <> 'self-service'
    or target_card.inventory_status in ('active', 'suspended', 'retired') then
    raise exception 'This card cannot be claimed';
  end if;
  if target_card.owner_account_id is not null then
    raise exception 'This card is already claimed';
  end if;

  select activation.* into target_code
  from public.card_activation_codes as activation
  where activation.card_id = target_card.id
    and activation.used = false
    and (activation.expires_at is null or activation.expires_at > now())
  order by activation.created_at desc
  limit 1
  for update;

  if target_code.id is null then
    raise exception 'Activation code is invalid or expired';
  end if;

  select ns.nspname into crypto_schema
  from pg_catalog.pg_extension ext
  join pg_catalog.pg_namespace ns on ns.oid = ext.extnamespace
  where ext.extname = 'pgcrypto';

  if crypto_schema is null then
    raise exception 'The pgcrypto extension is not installed';
  end if;

  execute pg_catalog.format(
    'select %I.crypt($1, $2) = $2',
    crypto_schema
  )
  into code_valid
  using coalesce(activation_code, ''), target_code.code_hash;

  if not code_valid then
    raise exception 'Activation code is invalid';
  end if;

  update public.card_activation_codes
  set used = true, used_at = now(), used_by = owner_user_id
  where id = target_code.id;

  update public.digital_cards
  set owner_account_id = owner_user_id,
      inventory_status = 'active',
      claimed_at = now()
  where id = target_card.id;

  insert into public.card_ownership_events (
    card_id, action, to_owner, performed_by, notes
  )
  values (target_card.id, 'claimed', owner_user_id, owner_user_id, 'Activated by account owner');

  return query select target_card.id, target_card.slug;
end;
$$;

revoke all on function public.claim_self_service_card(text, text) from public;
grant execute on function public.claim_self_service_card(text, text) to authenticated;

create or replace function public.admin_set_card_inventory_status(
  target_card_id uuid,
  next_status text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select public.is_admin()) then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if next_status not in ('unclaimed', 'pending_activation', 'active', 'suspended', 'retired') then
    raise exception 'Invalid inventory status';
  end if;

  update public.digital_cards
  set inventory_status = next_status
  where id = target_card_id;

  insert into public.card_ownership_events (
    card_id, action, from_owner, to_owner, performed_by, notes
  )
  select target_card_id, 'inventory_status_changed', owner_account_id, owner_account_id,
         (select auth.uid()), 'Status changed to ' || next_status
  from public.digital_cards
  where id = target_card_id;

  return found;
end;
$$;

revoke all on function public.admin_set_card_inventory_status(uuid, text) from public;
grant execute on function public.admin_set_card_inventory_status(uuid, text) to authenticated;

drop policy if exists "Activation codes are never readable" on public.card_activation_codes;
create policy "Activation codes are never readable"
  on public.card_activation_codes for select to authenticated
  using ((select public.is_admin()));

drop policy if exists "Admins can manage activation codes" on public.card_activation_codes;
create policy "Admins can manage activation codes"
  on public.card_activation_codes for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admin and owners can read card events" on public.card_ownership_events;
create policy "Admin and owners can read card events"
  on public.card_ownership_events for select to authenticated
  using ((select public.is_admin()) or (select public.is_card_owner(card_id)));

drop policy if exists "Customers can upload owned card media" on storage.objects;
create policy "Customers can upload owned card media"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'card-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Customers can update owned card media" on storage.objects;
create policy "Customers can update owned card media"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'card-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'card-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Customers can delete owned card media" on storage.objects;
create policy "Customers can delete owned card media"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'card-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Customers can read owned card media" on storage.objects;
create policy "Customers can read owned card media"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'card-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
