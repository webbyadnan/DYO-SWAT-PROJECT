begin;

update public.site_settings
set value = jsonb_build_object(
  'heroEyebrow', 'A public platform for young Swat',
  'heroTitleLineOne', 'Move your idea',
  'heroTitleLineTwo', 'forward.',
  'intro', 'Discover training, career support, events and community programs organized around what you want to do next.',
  'primaryActionLabel', 'Explore opportunities',
  'primaryActionUrl', '/opportunities',
  'secondaryActionLabel', 'Visit Jawan Markaz',
  'secondaryActionUrl', '/jawan-markaz',
  'tertiaryActionLabel', 'About DYO Swat',
  'tertiaryActionUrl', '/about',
  'tickerItems', E'Career guidance\nIT training\nEntrepreneurship\nCreative programs\nVolunteer action',
  'featuredEyebrow', 'From the field',
  'featuredTitle', 'Digital skills, in practice.',
  'featuredSummary', 'A real session from the district, alongside the training and digital skill pathways currently open to young people.',
  'featuredMediaId', '',
  'featuredActionLabel', 'Check current registrations',
  'featuredActionUrl', '/opportunities',
  'storyEyebrow', 'Youth in action',
  'storyTitle', 'Swat’s young people are learning, leading and building.',
  'storySummary', 'Every registration should lead somewhere meaningful: a skill practised, an idea tested, a voice heard or a young person connected to the right support.',
  'storyMediaId', '',
  'storyPrimaryActionLabel', 'Meet talented youth',
  'storyPrimaryActionUrl', '/talented-youth',
  'storySecondaryActionLabel', 'Explore emerging youth',
  'storySecondaryActionUrl', '/emerging-youth'
) || value,
updated_at = timezone('utc', now())
where key = 'homepage';

update public.site_settings
set value = jsonb_build_object(
  'bannerActionLabel', 'View current openings',
  'bannerActionUrl', '/opportunities'
) || value,
updated_at = timezone('utc', now())
where key = 'website';

commit;
