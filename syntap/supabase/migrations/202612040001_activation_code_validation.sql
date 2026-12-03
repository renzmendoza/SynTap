create or replace function public.normalize_activation_code(input_code text)
returns text
language sql
immutable
set search_path = ''
as $$
  select upper(replace(btrim(coalesce(input_code, '')), '-', ''));
$$;

revoke all on function public.normalize_activation_code(text) from public, anon, authenticated;

drop function if exists public.activation_card_preview(text);
create function public.activation_card_preview(profile_slug text)
returns table (
  card_id uuid,
  slug text,
  card_identifier text,
  inventory_status text,
  management_type text,
  display_name text,
  is_owner boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.slug,
    case when c.inventory_status in ('unclaimed', 'pending_activation') then c.card_identifier else null end,
    c.inventory_status, c.management_type,
    case when c.inventory_status in ('unclaimed', 'pending_activation') then c.full_name else null end,
    c.owner_account_id = (select auth.uid())
  from public.digital_cards c
  where c.slug = profile_slug
    and c.management_type = 'self-service'
  limit 1;
$$;
revoke all on function public.activation_card_preview(text) from public;
grant execute on function public.activation_card_preview(text) to anon, authenticated;

create or replace function public.claim_self_service_card(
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
  attempt_count integer;
  existing_lock timestamptz;
  normalized_code text;
  submitted_code text;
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
    or target_card.inventory_status in ('suspended', 'retired') then
    return query select null::uuid, null::text, 'card_unavailable'::text;
    return;
  end if;
  if target_card.inventory_status = 'active' or target_card.owner_account_id is not null then
    return query select null::uuid, null::text, 'card_already_claimed'::text;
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

  normalized_code := public.normalize_activation_code(activation_code);
  submitted_code := upper(btrim(coalesce(activation_code, '')));
  select ns.nspname into crypto_schema
  from pg_catalog.pg_extension ext
  join pg_catalog.pg_namespace ns on ns.oid = ext.extnamespace
  where ext.extname = 'pgcrypto';
  if crypto_schema is null then
    raise exception 'The pgcrypto extension is not installed';
  end if;

  if normalized_code ~ '^[A-HJ-NP-Z2-9]{8}$' then
    execute pg_catalog.format(
      'select c.* from public.card_activation_codes c
       where c.card_id = $1
         and (%I.crypt($2, c.code_hash) = c.code_hash
              or %I.crypt($3, c.code_hash) = c.code_hash)
       order by c.created_at desc, c.id desc
       limit 1
       for update',
      crypto_schema,
      crypto_schema
    )
    into target_code
    using target_card.id, normalized_code, submitted_code;
  end if;

  if target_code.id is not null then
    if target_code.used then
      return query select null::uuid, null::text, 'code_already_used'::text;
      return;
    end if;
    if target_code.revoked_at is not null then
      return query select null::uuid, null::text, 'code_revoked'::text;
      return;
    end if;
    if target_code.expires_at is not null and target_code.expires_at <= now() then
      return query select null::uuid, null::text, 'code_expired'::text;
      return;
    end if;
  else
    insert into public.card_activation_attempts as attempts (
      card_id, user_id, failed_attempts, window_started_at, locked_until
    )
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
