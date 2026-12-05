begin;

-- Talent Registry CVs accept PDF and Microsoft Word documents. Keep the
-- application bucket private while aligning its restrictions with the public
-- form and server-side validation.
update storage.buckets
set
  file_size_limit = 10485760,
  allowed_mime_types = array[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
where id = 'application-documents';

commit;
