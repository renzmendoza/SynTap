alter table public.digital_cards
  alter column theme_settings set default
    '{"theme":"light","primary":"#FFC107","button_style":"gradient","button_shape":"rounded","button_appearance":"gradient","alignment":"center","button_layout":"default","profile_layout":"large-profile"}'::jsonb;
