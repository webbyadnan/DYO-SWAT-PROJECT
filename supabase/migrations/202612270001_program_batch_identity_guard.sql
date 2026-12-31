begin;

-- Keep existing historical rows intact. Check new applications and identity or
-- batch changes under transaction locks, including concurrent submissions.
create or replace function public.program_application_phone_key(value text)
returns text language sql immutable strict as $$
  select case
    when digits ~ '^0092[0-9]{10}$' then substring(digits from 3)
    when digits ~ '^0[0-9]{10}$' then '92' || substring(digits from 2)
    else nullif(digits, '')
  end
  from (select regexp_replace(value, '[^0-9]', '', 'g') as digits) normalized;
$$;

create or replace function public.guard_program_batch_identity()
returns trigger language plpgsql set search_path = public, pg_catalog as $$
declare
  cnic_key text := nullif(regexp_replace(coalesce(new.cnic, ''), '[^0-9]', '', 'g'), '');
  phone_key text := public.program_application_phone_key(new.whatsapp);
begin
  if tg_op = 'UPDATE' then
    if new.program_slug is not distinct from old.program_slug
       and new.batch_number is not distinct from old.batch_number
       and new.cnic is not distinct from old.cnic
       and new.whatsapp is not distinct from old.whatsapp then
      return new;
    end if;
  end if;

  if cnic_key is not null then
    perform pg_advisory_xact_lock(hashtextextended(new.program_slug || ':' || new.batch_number || ':cnic:' || cnic_key, 0));
    if exists (
      select 1 from public.program_applications p
      where p.program_slug = new.program_slug and p.batch_number = new.batch_number
        and nullif(regexp_replace(coalesce(p.cnic, ''), '[^0-9]', '', 'g'), '') = cnic_key
        and p.id <> new.id
    ) then
      raise unique_violation using message = 'program_batch_cnic_unique', constraint = 'program_batch_cnic_unique';
    end if;
  end if;

  if phone_key is not null then
    perform pg_advisory_xact_lock(hashtextextended(new.program_slug || ':' || new.batch_number || ':phone:' || phone_key, 0));
    if exists (
      select 1 from public.program_applications p
      where p.program_slug = new.program_slug and p.batch_number = new.batch_number
        and public.program_application_phone_key(p.whatsapp) = phone_key
        and p.id <> new.id
    ) then
      raise unique_violation using message = 'program_batch_phone_unique', constraint = 'program_batch_phone_unique';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists program_batch_identity_guard on public.program_applications;
create trigger program_batch_identity_guard
before insert or update of program_slug, batch_number, cnic, whatsapp
on public.program_applications for each row execute function public.guard_program_batch_identity();

-- Preserve original WebP portraits in the existing private document bucket.
update storage.buckets
set allowed_mime_types = array_append(allowed_mime_types, 'image/webp')
where id = 'application-documents' and allowed_mime_types is not null
  and not ('image/webp' = any(allowed_mime_types));

commit;
