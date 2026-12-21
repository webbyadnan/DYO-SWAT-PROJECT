begin;

-- Replace the District Youth Officer Swat portrait with the new office photo.
-- The same media asset is used by the homepage leadership carousel (leader2MediaId)
-- and the current officer record (officers.portrait_media_id).
update public.media_assets
set
  imagekit_file_id = '6b296738ead997d09ac0cd9e',
  imagekit_path = '/dyo-swat/uploads/Haider-Ali.jpeg',
  url = 'https://ik.imagekit.io/DYOSWAT/dyo-swat/uploads/Haider-Ali.jpeg',
  file_name = 'Haider Ali — District Youth Officer Swat',
  mime_type = 'image/jpeg',
  size_bytes = 198305,
  width = 2000,
  height = 1125,
  alt_text = 'Haider Ali, District Youth Officer Swat, seated at his office desk',
  caption = 'District Youth Officer Swat office portrait',
  credit = 'District Youth Office Swat',
  updated_at = timezone('utc', now())
where id = '10000000-0000-4000-8000-000000000003';

commit;
