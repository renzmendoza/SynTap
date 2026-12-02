create table if not exists public.card_activation_attempts (
  card_id uuid not null references public.digital_cards (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  failed_attempts integer not null default 0,
  window_started_at timestamptz not null default now(),
  locked_until timestamptz,
  primary key (card_id, user_id)
);

alter table public.card_activation_attempts enable row level security;
revoke all on public.card_activation_attempts from anon, authenticated;

alter table public.card_activation_codes
  add column if not exists revoked_at timestamptz;

drop function if exists public.activation_card_preview(text);
create function public.activation_card_preview(profile_slug text)
returns table (
  card_id uuid,
  slug text,
  card_identifier text,
  inventory_status text,
  management_type text,
  display_name text
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.slug, c.card_identifier, c.inventory_status, c.management_type, c.full_name
  from public.digital_cards c
  where c.slug = profile_slug
  limit 1;
$$;
revoke all on function public.activation_card_preview(text) from public;
grant execute on function public.activation_card_preview(text) to anon, authenticated;

drop function if exists public.create_self_service_card(text, text, text, text);
create function public.create_self_service_card(
  profile_slug text,
  identifier text,
  activation_code text,
  display_name text
)
returns table (card_id uuid, public_url text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  safe_slug text;
  safe_name text;
  target_id uuid;
  crypto_schema text;
  activation_hash text;
  duplicate_code boolean;
begin
  if not (select public.is_admin()) then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  safe_slug := lower(regexp_replace(trim(profile_slug), '[^a-zA-Z0-9]+', '-', 'g'));
  safe_slug := trim(both '-' from safe_slug);
  safe_name := trim(display_name);
  if safe_slug = '' or length(safe_slug) > 120 then
    raise exception 'A valid permanent card slug is required';
  end if;
  if coalesce(safe_name, '') = '' or length(safe_name) > 120 then
    raise exception 'A default display name of 1 to 120 characters is required';
  end if;
  if coalesce(trim(identifier), '') = '' or length(trim(identifier)) > 120 then
    raise exception 'A physical card identifier of 1 to 120 characters is required';
  end if;
  if coalesce(upper(replace(trim(activation_code), '-', '')), '') !~ '^[A-HJ-NP-Z2-9]{8}$' then
    raise exception 'Activation code must contain eight allowed letters or numbers';
  end if;

  select ns.nspname into crypto_schema
  from pg_catalog.pg_extension ext
  join pg_catalog.pg_namespace ns on ns.oid = ext.extnamespace
  where ext.extname = 'pgcrypto';
  if crypto_schema is null then
    raise exception 'The pgcrypto extension is not installed';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(742615903217::bigint);
  execute pg_catalog.format(
    'select exists (select 1 from public.card_activation_codes c where %I.crypt($1, c.code_hash) = c.code_hash)',
    crypto_schema
  )
  into duplicate_code
  using upper(replace(trim(activation_code), '-', ''));
  if duplicate_code then
    raise exception 'Activation code collision. Please generate a new code and retry.';
  end if;

  execute pg_catalog.format(
    'select %I.crypt($1, %I.gen_salt(''bf''))',
    crypto_schema,
    crypto_schema
  )
  into activation_hash
  using upper(replace(trim(activation_code), '-', ''));

  insert into public.digital_cards (
    slug, full_name, status, management_type, inventory_status, card_identifier
  )
  values (safe_slug, safe_name, 'draft', 'self-service', 'unclaimed', trim(identifier))
  returning id into target_id;

  insert into public.card_activation_codes (card_id, code_hash)
  values (target_id, activation_hash);

  insert into public.card_ownership_events (card_id, action, performed_by, notes)
  values (target_id, 'created', (select auth.uid()), 'Self-service card created');

  return query select target_id, safe_slug;
end;
$$;

revoke all on function public.create_self_service_card(text, text, text, text) from public;
grant execute on function public.create_self_service_card(text, text, text, text) to authenticated;

drop function if exists public.create_self_service_card(text, text, text);

create or replace function public.admin_reissue_activation_code(
  target_card_id uuid,
  activation_code text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  crypto_schema text;
  activation_hash text;
  duplicate_code boolean;
  target_card public.digital_cards%rowtype;
begin
  if not (select public.is_admin()) then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if coalesce(upper(replace(trim(activation_code), '-', '')), '') !~ '^[A-HJ-NP-Z2-9]{8}$' then
    raise exception 'Activation code must contain eight allowed letters or numbers';
  end if;
  select * into target_card
  from public.digital_cards c
  where c.id = target_card_id
  for update;
  if target_card.id is null
    or target_card.management_type <> 'self-service'
    or target_card.inventory_status not in ('unclaimed', 'pending_activation')
    or target_card.owner_account_id is not null then
    raise exception 'Only unclaimed self-service cards can receive a replacement code';
  end if;

  select ns.nspname into crypto_schema
  from pg_catalog.pg_extension ext
  join pg_catalog.pg_namespace ns on ns.oid = ext.extnamespace
  where ext.extname = 'pgcrypto';
  if crypto_schema is null then
    raise exception 'The pgcrypto extension is not installed';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(742615903217::bigint);
  execute pg_catalog.format(
    'select exists (select 1 from public.card_activation_codes c where %I.crypt($1, c.code_hash) = c.code_hash)',
    crypto_schema
  )
  into duplicate_code
  using upper(replace(trim(activation_code), '-', ''));
  if duplicate_code then
    raise exception 'Activation code collision. Please generate a new code and retry.';
  end if;

  execute pg_catalog.format(
    'select %I.crypt($1, %I.gen_salt(''bf''))',
    crypto_schema,
    crypto_schema
  )
  into activation_hash
  using upper(replace(trim(activation_code), '-', ''));

  update public.card_activation_codes
  set revoked_at = now()
  where card_id = target_card_id
    and not used
    and revoked_at is null;

  insert into public.card_activation_codes (card_id, code_hash)
  values (target_card_id, activation_hash);

  insert into public.card_ownership_events (card_id, action, performed_by, notes)
  values (target_card_id, 'activation_code_reissued', (select auth.uid()), 'Previous unused codes revoked');
  return true;
end;
$$;

revoke all on function public.admin_reissue_activation_code(uuid, text) from public;
grant execute on function public.admin_reissue_activation_code(uuid, text) to authenticated;

create or replace function public.admin_card_activation_status()
returns table (card_id uuid, code_status text, expires_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (select public.is_admin()) then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  return query
  select c.id,
    case
      when code.id is null then 'none'
      when code.used then 'used'
      when code.revoked_at is not null then 'revoked'
      when code.expires_at is not null and code.expires_at <= now() then 'expired'
      else 'unused'
    end,
    code.expires_at
  from public.digital_cards c
  left join lateral (
    select ac.id, ac.used, ac.revoked_at, ac.expires_at
    from public.card_activation_codes ac
    where ac.card_id = c.id
    order by (ac.revoked_at is null) desc, ac.created_at desc, ac.id desc
    limit 1
  ) code on true
  where c.management_type = 'self-service';
end;
$$;

revoke all on function public.admin_card_activation_status() from public;
grant execute on function public.admin_card_activation_status() to authenticated;

drop function if exists public.claim_self_service_card(text, text);
create function public.claim_self_service_card(
  profile_slug text,
  activation_code text
)
returns table (card_id uuid, public_slug text, error_code text)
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
  attempt_count integer;
  existing_lock timestamptz;
  normalized_code text;
begin
  owner_user_id := (select auth.uid());
  if owner_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select * into target_card
  from public.digital_cards c
  where c.slug = profile_slug
  for update;
  if target_card.id is null then
    return query select null::uuid, null::text, 'card_not_found'::text;
    return;
  end if;
  if target_card.management_type <> 'self-service'
    or target_card.inventory_status in ('active', 'suspended', 'retired')
    or target_card.owner_account_id is not null then
    return query select null::uuid, null::text, 'card_unavailable'::text;
    return;
  end if;

  select attempts.locked_until into existing_lock
  from public.card_activation_attempts attempts
  where attempts.card_id = target_card.id
    and attempts.user_id = owner_user_id;
  if existing_lock is not null and existing_lock > now() then
    return query select null::uuid, null::text, 'rate_limited'::text;
    return;
  end if;

  select activation.* into target_code
  from public.card_activation_codes activation
  where activation.card_id = target_card.id
    and not activation.used
    and activation.revoked_at is null
    and (activation.expires_at is null or activation.expires_at > now())
  order by activation.created_at desc
  limit 1
  for update;
  if target_code.id is null then
    return query select null::uuid, null::text, 'code_invalid'::text;
    return;
  end if;

  select ns.nspname into crypto_schema
  from pg_catalog.pg_extension ext
  join pg_catalog.pg_namespace ns on ns.oid = ext.extnamespace
  where ext.extname = 'pgcrypto';
  if crypto_schema is null then
    raise exception 'The pgcrypto extension is not installed';
  end if;

  normalized_code := upper(replace(trim(coalesce(activation_code, '')), '-', ''));
  execute pg_catalog.format(
    'select %I.crypt($1, $2) = $2',
    crypto_schema
  )
  into code_valid
  using normalized_code, target_code.code_hash;

  if not coalesce(code_valid, false) then
    insert into public.card_activation_attempts as attempts (card_id, user_id, failed_attempts, window_started_at, locked_until)
    values (target_card.id, owner_user_id, 1, now(), null)
    on conflict (card_id, user_id) do update
      set failed_attempts = case
            when attempts.window_started_at < now() - interval '15 minutes' then 1
            else attempts.failed_attempts + 1
          end,
          window_started_at = case
            when attempts.window_started_at < now() - interval '15 minutes' then now()
            else attempts.window_started_at
          end,
          locked_until = case
            when (
              case
                when attempts.window_started_at < now() - interval '15 minutes' then 1
                else attempts.failed_attempts + 1
              end
            ) >= 5 then now() + interval '15 minutes'
            else null
          end
    returning failed_attempts into attempt_count;

    return query select null::uuid, null::text,
      (case when attempt_count >= 5 then 'rate_limited' else 'code_invalid' end)::text;
    return;
  end if;

  delete from public.card_activation_attempts attempts
  where attempts.card_id = target_card.id
    and attempts.user_id = owner_user_id;

  update public.card_activation_codes
  set used = true, used_at = now(), used_by = owner_user_id
  where id = target_code.id;

  update public.digital_cards
  set owner_account_id = owner_user_id,
      inventory_status = 'active',
      claimed_at = now()
  where id = target_card.id;

  insert into public.card_ownership_events (card_id, action, to_owner, performed_by, notes)
  values (target_card.id, 'claimed', owner_user_id, owner_user_id, 'Activated by account owner');

  return query select target_card.id, target_card.slug, null::text;
end;
$$;

revoke all on function public.claim_self_service_card(text, text) from public;
grant execute on function public.claim_self_service_card(text, text) to authenticated;

create or replace function public.prevent_customer_card_identity_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.management_type = 'self-service'
    and new.slug is distinct from old.slug then
    raise exception 'A self-service card permanent URL cannot be changed'
      using errcode = '42501';
  end if;

  if old.management_type = 'self-service'
    and old.owner_account_id = (select auth.uid())
    and not (select public.is_admin()) then
    if new.id is distinct from old.id
      or new.management_type is distinct from old.management_type
      or new.owner_account_id is distinct from old.owner_account_id
      or new.inventory_status is distinct from old.inventory_status
      or new.claimed_at is distinct from old.claimed_at
      or new.card_identifier is distinct from old.card_identifier
      or new.created_at is distinct from old.created_at then
      raise exception 'Card ownership and permanent URL fields cannot be changed by customers'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists prevent_customer_card_identity_changes on public.digital_cards;
create trigger prevent_customer_card_identity_changes
before update on public.digital_cards
for each row execute function public.prevent_customer_card_identity_changes();

create or replace function public.record_profile_view(profile_slug text, attribution text default 'direct')
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_card_id uuid;
  safe_attribution text;
begin
  select c.id into target_card_id
  from public.digital_cards c
  where c.slug = profile_slug
    and c.status = 'published'
    and c.inventory_status = 'active';

  if target_card_id is null then
    return false;
  end if;

  safe_attribution := case
    when attribution in ('qr', 'nfc') then attribution
    else 'direct'
  end;
  insert into public.analytics_events (card_id, event_type, attribution)
  values (target_card_id, 'view', safe_attribution);
  return true;
end;
$$;
revoke all on function public.record_profile_view(text, text) from public;
grant execute on function public.record_profile_view(text, text) to anon, authenticated;

drop policy if exists "Customers can upload owned card media" on storage.objects;
create policy "Customers can upload owned card media"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'card-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and case
      when (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then (select public.is_card_owner((storage.foldername(name))[2]::uuid))
      else false
    end
  );

drop policy if exists "Customers can update owned card media" on storage.objects;
create policy "Customers can update owned card media"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'card-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and case
      when (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then (select public.is_card_owner((storage.foldername(name))[2]::uuid))
      else false
    end
  )
  with check (
    bucket_id = 'card-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and case
      when (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then (select public.is_card_owner((storage.foldername(name))[2]::uuid))
      else false
    end
  );

drop policy if exists "Customers can delete owned card media" on storage.objects;
create policy "Customers can delete owned card media"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'card-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and case
      when (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then (select public.is_card_owner((storage.foldername(name))[2]::uuid))
      else false
    end
  );

drop policy if exists "Customers can read owned card media" on storage.objects;
create policy "Customers can read owned card media"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'card-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and case
      when (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then (select public.is_card_owner((storage.foldername(name))[2]::uuid))
      else false
    end
  );
