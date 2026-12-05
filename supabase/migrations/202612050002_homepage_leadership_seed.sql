begin;

insert into public.media_assets (
  id, imagekit_file_id, imagekit_path, url, file_name, mime_type, size_bytes,
  width, height, alt_text, caption, credit, status
)
values
  (
    '10000000-0000-4000-8000-000000000001', '6b0e6479ead997d09a756c13',
    '/dyo-swat/home/hero-leaders/dc-swat-adnan-ibrar.png',
    'https://ik.imagekit.io/DYOSWAT/dyo-swat/home/hero-leaders/dc-swat-adnan-ibrar.png?updatedAt=1796105338260',
    'Adnan Ibrar — Deputy Commissioner Swat', 'image/png', 2871034, 2048, 1148,
    'Adnan Ibrar, Deputy Commissioner Swat', 'Leadership message portrait', 'District Youth Office Swat', 'published'
  ),
  (
    '10000000-0000-4000-8000-000000000002', '6b0e647bead997d09a758354',
    '/dyo-swat/home/hero-leaders/dyo-director-dr-noman.png',
    'https://ik.imagekit.io/DYOSWAT/dyo-swat/home/hero-leaders/dyo-director-dr-noman.png?updatedAt=1796105340506',
    'Dr. Noman Mujahid — Director Youth Affairs', 'image/png', 1862589, 900, 1200,
    'Dr. Noman Mujahid, Director Youth Affairs Khyber Pakhtunkhwa', 'Leadership message portrait', 'District Youth Office Swat', 'published'
  ),
  (
    '10000000-0000-4000-8000-000000000003', '6b0e647eead997d09a7598e7',
    '/dyo-swat/home/hero-leaders/dyo-swat-haider-ali.png',
    'https://ik.imagekit.io/DYOSWAT/dyo-swat/home/hero-leaders/dyo-swat-haider-ali.png?updatedAt=1796105342849',
    'Haider Ali — District Youth Office Swat', 'image/png', 1888774, 960, 1280,
    'Haider Ali from the District Youth Office Swat', 'Leadership message portrait', 'District Youth Office Swat', 'published'
  )
on conflict (imagekit_file_id) do update set
  imagekit_path = excluded.imagekit_path,
  url = excluded.url,
  file_name = excluded.file_name,
  mime_type = excluded.mime_type,
  size_bytes = excluded.size_bytes,
  width = excluded.width,
  height = excluded.height,
  alt_text = excluded.alt_text,
  caption = excluded.caption,
  credit = excluded.credit,
  status = excluded.status,
  updated_at = timezone('utc', now());

update public.site_settings
set value = value || jsonb_build_object(
  'leader1Name', 'Adnan Ibrar',
  'leader1Title', 'Deputy Commissioner Swat',
  'leader1Message', 'DYO Swat connects young people with practical guidance, training and opportunities across the district.',
  'leader1MediaId', (select id::text from public.media_assets where imagekit_file_id = '6b0e6479ead997d09a756c13'),
  'leader2Name', 'Dr. Noman Mujahid',
  'leader2Title', 'Director Youth Affairs Khyber Pakhtunkhwa',
  'leader2Message', 'Our priority is to make youth participation visible, structured and useful for every community in Swat.',
  'leader2MediaId', (select id::text from public.media_assets where imagekit_file_id = '6b0e647bead997d09a758354'),
  'leader3Name', 'Haider Ali',
  'leader3Title', 'District Youth Office Swat',
  'leader3Message', 'Through this platform, young people can find support, share their work and take the next step with confidence.',
  'leader3MediaId', (select id::text from public.media_assets where imagekit_file_id = '6b0e647eead997d09a7598e7')
),
updated_at = timezone('utc', now())
where key = 'homepage';

commit;
