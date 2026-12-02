revoke all on public.digital_cards from public, anon;
drop policy if exists "Published cards are publicly readable" on public.digital_cards;

create or replace function public.activation_card_preview(profile_slug text)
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
    and c.management_type = 'self-service'
    and c.inventory_status in ('unclaimed', 'pending_activation')
  limit 1;
$$;
revoke all on function public.activation_card_preview(text) from public;
grant execute on function public.activation_card_preview(text) to anon, authenticated;

create or replace function public.public_card_by_slug(profile_slug text)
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
  showcase_images jsonb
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
    c.theme_settings, c.section_settings, c.social_links, c.showcase_images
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
      )
  );
$$;
revoke all on function public.can_view_public_card_media(text) from public;
grant execute on function public.can_view_public_card_media(text) to anon, authenticated;

drop policy if exists "Published profile images are publicly readable" on storage.objects;
drop policy if exists "Published profile images are readable" on storage.objects;
create policy "Published profile images are readable"
  on storage.objects for select to anon, authenticated
  using (
    bucket_id = 'card-media'
    and (select public.can_view_public_card_media(name))
  );

create or replace function public.prevent_reserved_public_slug()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.slug in ('login', 'register', 'my-card', 'account', 'admin', 'privacy', 'terms') then
    if tg_op = 'INSERT' then
      raise exception 'This slug is reserved for SynTap navigation'
        using errcode = '23514';
    elsif new.slug is distinct from old.slug then
      raise exception 'This slug is reserved for SynTap navigation'
        using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists prevent_reserved_public_slug on public.digital_cards;
create trigger prevent_reserved_public_slug
before insert or update of slug on public.digital_cards
for each row execute function public.prevent_reserved_public_slug();
