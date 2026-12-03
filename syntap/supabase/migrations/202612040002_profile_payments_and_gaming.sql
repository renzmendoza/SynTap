alter table public.digital_cards
  add column if not exists payment_methods jsonb not null default '[]'::jsonb
    check (jsonb_typeof(payment_methods) = 'array'),
  add column if not exists gaming_accounts jsonb not null default '[]'::jsonb
    check (jsonb_typeof(gaming_accounts) = 'array');

do $$
begin
  if not exists (
    select 1
    from pg_catalog.pg_constraint
    where conrelid = 'public.digital_cards'::regclass
      and conname = 'digital_cards_payment_methods_limit'
  ) then
    alter table public.digital_cards
      add constraint digital_cards_payment_methods_limit
      check (
        jsonb_typeof(payment_methods) = 'array'
        and jsonb_array_length(payment_methods) <= 2
      );
  end if;
end;
$$;

create or replace function public.validate_customer_payment_qr_media()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  payment_entry jsonb;
  qr_path text;
begin
  if new.management_type = 'self-service'
    and new.owner_account_id = (select auth.uid())
    and not (select public.is_admin()) then
    for payment_entry in
      select value
      from pg_catalog.jsonb_array_elements(coalesce(new.payment_methods, '[]'::jsonb))
    loop
      qr_path := coalesce(payment_entry ->> 'qr_image', '');
      if qr_path <> ''
        and (
          pg_catalog.split_part(qr_path, '/', 1) <> new.owner_account_id::text
          or pg_catalog.split_part(qr_path, '/', 2) <> new.id::text
          or pg_catalog.array_length(pg_catalog.string_to_array(qr_path, '/'), 1) <> 3
        ) then
        raise exception 'Payment QR images must belong to this card owner and profile'
          using errcode = '42501';
      end if;
    end loop;
  end if;
  return new;
end;
$$;

drop trigger if exists validate_customer_payment_qr_media on public.digital_cards;
create trigger validate_customer_payment_qr_media
before insert or update of payment_methods on public.digital_cards
for each row execute function public.validate_customer_payment_qr_media();

drop function if exists public.public_card_by_slug(text);
create function public.public_card_by_slug(profile_slug text)
returns table (
  slug text,
  full_name text,
  job_title text,
  company text,
  bio text,
  profile_image text,
  company_logo text,
  cover_image text,
  phone text,
  email text,
  whatsapp text,
  website text,
  address text,
  map_url text,
  booking_url text,
  theme_settings jsonb,
  section_settings jsonb,
  social_links jsonb,
  showcase_images jsonb,
  showcase_items jsonb,
  payment_methods jsonb,
  gaming_accounts jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    c.slug, c.full_name, c.job_title, c.company, c.bio,
    c.profile_image, c.company_logo, c.cover_image, c.phone, c.email,
    c.whatsapp, c.website, c.address, c.map_url, c.booking_url,
    c.theme_settings, c.section_settings, c.social_links,
    c.showcase_images, c.showcase_items, c.payment_methods, c.gaming_accounts
  from public.digital_cards c
  where c.slug = profile_slug
    and c.status = 'published'
    and c.inventory_status = 'active'
  limit 1;
$$;
revoke all on function public.public_card_by_slug(text) from public;
grant execute on function public.public_card_by_slug(text) to anon, authenticated;

create or replace function public.can_view_public_card_media(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.digital_cards c
    where c.status = 'published'
      and c.inventory_status = 'active'
      and (
        object_name in (c.profile_image, c.company_logo, c.cover_image)
        or coalesce(c.showcase_images, '[]'::jsonb) ? object_name
        or exists (
          select 1
          from pg_catalog.jsonb_array_elements(coalesce(c.payment_methods, '[]'::jsonb)) as payment(value)
          where payment.value ->> 'qr_image' = object_name
            and (
              coalesce(c.management_type, 'admin-managed') <> 'self-service'
              or (
                c.owner_account_id is not null
                and pg_catalog.split_part(object_name, '/', 1) = c.owner_account_id::text
                and pg_catalog.split_part(object_name, '/', 2) = c.id::text
                and pg_catalog.array_length(pg_catalog.string_to_array(object_name, '/'), 1) = 3
              )
            )
        )
      )
  );
$$;
revoke all on function public.can_view_public_card_media(text) from public;
grant execute on function public.can_view_public_card_media(text) to anon, authenticated;

notify pgrst, 'reload schema';
