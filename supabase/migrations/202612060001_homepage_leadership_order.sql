begin;

update public.site_settings
set value = value || jsonb_build_object(
  'leader2Name', 'Haider Ali',
  'leader2Title', 'District Youth Office Swat',
  'leader2Message', 'Through this platform, young people can find support, share their work and take the next step with confidence.',
  'leader2MediaId', (select id::text from public.media_assets where imagekit_file_id = '6b0e647eead997d09a7598e7'),
  'leader3Name', 'Dr. Noman Mujahid',
  'leader3Title', 'Director Youth Affairs Khyber Pakhtunkhwa',
  'leader3Message', 'Our priority is to make youth participation visible, structured and useful for every community in Swat.',
  'leader3MediaId', (select id::text from public.media_assets where imagekit_file_id = '6b0e647bead997d09a758354')
),
updated_at = timezone('utc', now())
where key = 'homepage';

commit;
