begin;

insert into public.media_assets (
  id, imagekit_file_id, imagekit_path, url, file_name, mime_type, size_bytes,
  width, height, alt_text, caption, credit, status
)
values
  (
    '10000000-0000-4000-8000-000000000004', 'official-kp-governor-faisal-karim-kundi',
    '/assets/images/leaders/kp-governor-faisal-karim-kundi.jpg',
    '/assets/images/leaders/kp-governor-faisal-karim-kundi.jpg',
    'Faisal Karim Kundi — Governor Khyber Pakhtunkhwa', 'image/jpeg', 36177, 780, 252,
    'Faisal Karim Kundi, Governor Khyber Pakhtunkhwa', 'Official leadership portrait',
    'Directorate of Youth Affairs Khyber Pakhtunkhwa', 'published'
  ),
  (
    '10000000-0000-4000-8000-000000000005', 'official-kp-advisor-sarfaraz-ali',
    '/assets/images/leaders/kp-advisor-sarfaraz-ali.jpg',
    '/assets/images/leaders/kp-advisor-sarfaraz-ali.jpg',
    'Dr. Sarfaraz Ali — Advisor Sports and Youth Affairs', 'image/jpeg', 149945, 872, 900,
    'Dr. Sarfaraz Ali, Advisor to the Governor on Sports and Youth Affairs', 'Official leadership portrait',
    'Directorate of Youth Affairs Khyber Pakhtunkhwa', 'published'
  ),
  (
    '10000000-0000-4000-8000-000000000006', 'official-kp-secretary-muhammad-asif',
    '/assets/images/leaders/kp-secretary-muhammad-asif.jpg',
    '/assets/images/leaders/kp-secretary-muhammad-asif.jpg',
    'Muhammad Asif — Secretary Sports and Youth Affairs', 'image/jpeg', 103230, 776, 900,
    'Muhammad Asif, Secretary Sports and Youth Affairs Khyber Pakhtunkhwa', 'Official leadership portrait',
    'Directorate of Youth Affairs Khyber Pakhtunkhwa', 'published'
  ),
  (
    '10000000-0000-4000-8000-000000000007', 'official-kp-director-noman-mujahid',
    '/assets/images/leaders/kp-director-noman-mujahid.jpg',
    '/assets/images/leaders/kp-director-noman-mujahid.jpg',
    'Dr. Noman Mujahid — Director Youth Affairs', 'image/jpeg', 124148, 675, 900,
    'Dr. Noman Mujahid, Director Youth Affairs Khyber Pakhtunkhwa', 'Official leadership portrait',
    'Directorate of Youth Affairs Khyber Pakhtunkhwa', 'published'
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
  'leader3Name', 'Dr. Noman Mujahid',
  'leader3Title', 'Director Youth Affairs Khyber Pakhtunkhwa',
  'leader3Message', 'We aim to nurture confidence, leadership and teamwork, creating a safe and inclusive environment where every young person can thrive.',
  'leader3MediaId', '10000000-0000-4000-8000-000000000007',
  'leader3MediaPosition', 'center 42%',
  'leader4Name', 'Faisal Karim Kundi',
  'leader4Title', 'Governor Khyber Pakhtunkhwa',
  'leader4Message', 'Young people are Khyber Pakhtunkhwa''s greatest asset. Expanding access to skills, entrepreneurship and civic participation will help them compete, contribute and lead.',
  'leader4MediaId', '10000000-0000-4000-8000-000000000004',
  'leader4MediaPosition', 'center 35%',
  'leader5Name', 'Dr. Sarfaraz Ali',
  'leader5Title', 'Advisor to the Governor on Sports & Youth Affairs',
  'leader5Message', 'Every young person should have equitable access to education, skills, entrepreneurship, innovation and meaningful participation, including youth in remote and underserved districts.',
  'leader5MediaId', '10000000-0000-4000-8000-000000000005',
  'leader5MediaPosition', 'center 42%',
  'leader6Name', 'Muhammad Asif',
  'leader6Title', 'Secretary Sports & Youth Affairs Khyber Pakhtunkhwa',
  'leader6Message', 'Our responsibility is to equip young people with the resources, opportunities and support they need to thrive and help shape a prosperous future.',
  'leader6MediaId', '10000000-0000-4000-8000-000000000006',
  'leader6MediaPosition', 'center 42%'
), updated_at = timezone('utc', now())
where key = 'homepage';

update public.officers
set
  name = 'Mr. Farhad Ali Khan',
  title = 'Former District Youth Officer, Swat',
  biography = 'Served as District Youth Officer Swat from 08 January 2021 to 11 March 2025.',
  term_started_on = '2021-01-08',
  term_ended_on = '2025-03-11',
  is_current = false,
  publication_status = 'published',
  display_order = 1,
  updated_at = timezone('utc', now())
where lower(name) in ('farhad ali khan', 'mr. farhad ali khan');

insert into public.officers (
  id, name, title, biography, term_started_on, term_ended_on,
  is_current, publication_status, display_order
)
select
  '20000000-0000-4000-8000-000000000002',
  'Mr. Irshadullah Khan',
  'Former District Youth Officer, Swat',
  'Served as District Youth Officer Swat from 18 April 2019 to 07 January 2021.',
  '2019-04-18',
  '2021-01-07',
  false,
  'published',
  2
where not exists (
  select 1 from public.officers where lower(name) in ('irshadullah khan', 'mr. irshadullah khan')
);

update public.officers
set
  name = 'Mr. Irshadullah Khan',
  title = 'Former District Youth Officer, Swat',
  biography = 'Served as District Youth Officer Swat from 18 April 2019 to 07 January 2021.',
  term_started_on = '2019-04-18',
  term_ended_on = '2021-01-07',
  is_current = false,
  publication_status = 'published',
  display_order = 2,
  updated_at = timezone('utc', now())
where lower(name) in ('irshadullah khan', 'mr. irshadullah khan');

commit;
