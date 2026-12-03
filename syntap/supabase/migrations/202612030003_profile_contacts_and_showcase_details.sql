alter table public.digital_cards
  add column if not exists showcase_items jsonb not null default '[]'::jsonb
    check (
      jsonb_typeof(showcase_items) = 'array'
      and jsonb_array_length(showcase_items) <= 6
    );

update public.digital_cards
set showcase_items = coalesce((
  select jsonb_agg(
    jsonb_build_object(
      'image', photo.image_path,
      'title', '',
      'description', ''
    )
    order by photo.ordinality
  )
  from jsonb_array_elements_text(showcase_images)
    with ordinality as photo(image_path, ordinality)
), '[]'::jsonb)
where showcase_items = '[]'::jsonb
  and jsonb_array_length(showcase_images) > 0;

alter table public.digital_cards
  add constraint digital_cards_required_contact_fields
  check (
    status <> 'published'
    or (
      length(btrim(phone)) > 0
      and email ~* '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'
    )
  ) not valid;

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
  showcase_items jsonb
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
    c.showcase_images, c.showcase_items
  from public.digital_cards c
  where c.slug = profile_slug
    and c.status = 'published'
    and c.inventory_status = 'active'
  limit 1;
$$;
revoke all on function public.public_card_by_slug(text) from public;
grant execute on function public.public_card_by_slug(text) to anon, authenticated;

notify pgrst, 'reload schema';
