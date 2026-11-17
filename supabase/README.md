# Supabase foundation

This directory contains the reproducible database foundation for DYO Swat.

The workflow follows Supabase's official [local migration](https://supabase.com/docs/guides/local-development/database-migrations), [seeding](https://supabase.com/docs/guides/local-development/seeding-your-database), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) and [Storage access-control](https://supabase.com/docs/guides/storage/security/access-control) guidance.

## Migration order

1. `202611170001_core.sql` — extensions, enums, reference generation, administrator profile and authorization helper.
2. `202611170002_domain_schema.sql` — opportunities, programs, events and private submission/youth modules.
3. `202611170003_content_operations.sql` — services, editorial content, media, requests, notifications and audit records.
4. `202611170004_security_storage.sql` — grants, RLS, public-read policies, consent enforcement and the private document bucket.
5. `202611170005_submission_guards.sql` — active-submission uniqueness guards after server-side phone normalization.

`seed.sql` contains intentionally unpublished demonstration records only. It never creates an administrator because an administrator profile must reference a real, invited Supabase Auth user.

## Local workflow

With the Supabase CLI installed and Docker available:

```bash
supabase start
supabase db reset
supabase db lint --level warning
```

To generate TypeScript database types after applying the migrations:

```bash
supabase gen types typescript --local > src/types/database.generated.ts
```

Do not commit a generated file from a different schema revision. Do not link or push these migrations to the hosted project until they have been reviewed and the production credentials have been rotated/confirmed.

## First administrator

The first administrator must be invited through Supabase Auth. After the invited user exists, an integration owner can insert the matching `auth.users.id` into `public.admin_profiles` through a server-side setup operation or controlled SQL session. Never add a public bootstrap endpoint, seed a production administrator, or permit self-registration.

## Security model

- Public visitors receive select access only to explicitly published content.
- Public submissions use validated server endpoints with server-side credentials; tables do not allow anonymous inserts.
- Authenticated users receive table grants, but every operation is denied by RLS unless `is_active_admin()` returns true.
- Youth source profiles and applicant data remain private. The public youth table is a curated projection protected by approved-review and granted-consent checks.
- Applicant documents use the private `application-documents` bucket and are readable only by active administrators or server-side service operations.
- ImageKit stores approved public media only. Its private key never belongs in SQL, browser code or repository files.
