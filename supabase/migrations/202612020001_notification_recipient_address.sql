begin;

-- Keep the delivery queue list privacy-safe while allowing an authenticated
-- administrator to see the actual recipient on a single delivery record.
alter table public.notification_deliveries
  add column if not exists recipient_address text;

update public.notification_deliveries as delivery
set recipient_address = application.email
from public.applications as application
where delivery.recipient_address is null
  and split_part(delivery.idempotency_key, '/', 2) = application.reference_number
  and application.email is not null;

update public.notification_deliveries as delivery
set recipient_address = youth.email
from public.youth_profiles as youth
where delivery.recipient_address is null
  and split_part(delivery.idempotency_key, '/', 2) = youth.reference_number
  and youth.email is not null;

update public.notification_deliveries as delivery
set recipient_address = volunteer.email
from public.volunteer_registrations as volunteer
where delivery.recipient_address is null
  and split_part(delivery.idempotency_key, '/', 2) = volunteer.reference_number
  and volunteer.email is not null;

update public.notification_deliveries as delivery
set recipient_address = appointment.email
from public.appointments as appointment
where delivery.recipient_address is null
  and split_part(delivery.idempotency_key, '/', 2) = appointment.reference_number
  and appointment.email is not null;

update public.notification_deliveries as delivery
set recipient_address = message.email
from public.contact_messages as message
where delivery.recipient_address is null
  and split_part(delivery.idempotency_key, '/', 2) = message.reference_number
  and message.email is not null;

comment on column public.notification_deliveries.recipient_address is
  'Protected delivery destination returned only by the authenticated single-record admin endpoint.';

commit;
