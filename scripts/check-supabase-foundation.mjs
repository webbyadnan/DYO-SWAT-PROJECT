import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'

const migrationDirectory = join(process.cwd(), 'supabase', 'migrations')
const migrationNames = (await readdir(migrationDirectory))
  .filter((name) => name.endsWith('.sql'))
  .sort()

if (migrationNames.length < 4) {
  throw new Error('Expected at least four ordered Supabase migrations.')
}

const migrations = await Promise.all(
  migrationNames.map(async (name) => ({
    name,
    sql: await readFile(join(migrationDirectory, name), 'utf8'),
  })),
)

for (const migration of migrations) {
  const normalized = migration.sql.trim().toLowerCase()
  if (!normalized.startsWith('begin;') || !normalized.endsWith('commit;')) {
    throw new Error(`${migration.name} must be wrapped in an explicit transaction.`)
  }

  if (/sb_secret_[a-z0-9_-]{10,}|private_[a-z0-9_-]{10,}/i.test(migration.sql)) {
    throw new Error(`${migration.name} appears to contain a credential.`)
  }
}

const combinedSql = migrations.map(({ sql }) => sql).join('\n')
const createdTables = [...combinedSql.matchAll(/create table public\.([a-z0-9_]+)/gi)]
  .map((match) => match[1])
const securitySql = migrations
  .filter(({ name }) => name.includes('security'))
  .map(({ sql }) => sql)
  .join('\n')

for (const table of createdTables) {
  const securedByCentralMigration = securitySql.includes(`'${table}'`)
  const securedByOwnMigration = [
    `alter table public.${table} enable row level security;`,
    `alter table public.${table} force row level security;`,
    `revoke all on public.${table} from anon, authenticated;`,
  ].every((marker) => combinedSql.includes(marker))

  if (!securedByCentralMigration && !securedByOwnMigration) {
    throw new Error(`Table public.${table} is missing explicit RLS, forced-RLS and grant protection.`)
  }
}

const requiredSecurityMarkers = [
  'force row level security',
  'public.is_active_admin()',
  "'application-documents'",
  'public_youth_profiles_enforce_consent',
  'public.is_youth_profile_public',
  'revoke all on all tables in schema public from anon, authenticated',
]

for (const marker of requiredSecurityMarkers) {
  if (!securitySql.includes(marker)) {
    throw new Error(`Security migration is missing required marker: ${marker}`)
  }
}

if (/grant\s+insert[^;]+to\s+anon/is.test(securitySql)) {
  throw new Error('Anonymous direct inserts are forbidden; public submissions must use validated server endpoints.')
}

console.log(`Supabase foundation check passed (${migrationNames.length} migrations, ${createdTables.length} tables).`)
