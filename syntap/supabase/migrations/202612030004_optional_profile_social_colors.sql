alter table public.digital_cards
  alter column full_name drop not null;

alter table public.digital_cards
  drop constraint if exists digital_cards_full_name_check;

alter table public.digital_cards
  add constraint digital_cards_full_name_max_length
  check (full_name is null or char_length(btrim(full_name)) <= 120);

alter table public.digital_cards
  drop constraint if exists digital_cards_required_contact_fields;

alter table public.digital_cards
  alter column theme_settings set default
    '{"theme":"light","primary":"#FFC107","button_style":"gradient","button_shape":"rounded","button_appearance":"gradient","alignment":"center","button_layout":"default","profile_layout":"large-profile","social_color_mode":"brand"}'::jsonb;

notify pgrst, 'reload schema';
