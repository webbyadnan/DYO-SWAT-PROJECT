import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'

const root = process.cwd()
const environmentExample = await readFile(path.join(root, '.env.example'), 'utf8')
const vercelConfiguration = JSON.parse(await readFile(path.join(root, 'vercel.json'), 'utf8'))

const requiredServerVariables = [
  'SUPABASE_SECRET_KEY',
  'PUBLIC_RATE_LIMIT_SECRET',
  'INTERVIEWER_JWT_SECRET',
  'IMAGEKIT_PRIVATE_KEY',
  'RESEND_API_KEY',
  'SUPABASE_DB_PASSWORD',
  'SUPABASE_ACCESS_TOKEN',
]

for (const variable of requiredServerVariables) {
  if (!new RegExp(`^${variable}=`, 'm').test(environmentExample)) {
    throw new Error(`Missing server-only environment template entry: ${variable}`)
  }
  if (new RegExp(`^VITE_${variable}=`, 'm').test(environmentExample)) {
    throw new Error(`Server-only environment variable is incorrectly browser-prefixed: ${variable}`)
  }
}

const rewrites = Array.isArray(vercelConfiguration.rewrites) ? vercelConfiguration.rewrites : []
const apiRewriteIndex = rewrites.findIndex((rewrite) => rewrite.source === '/api/(.*)' && rewrite.destination === '/api/index')
const spaRewriteIndex = rewrites.findIndex((rewrite) => rewrite.source === '/(.*)' && rewrite.destination === '/index.html')

if (apiRewriteIndex < 0 || spaRewriteIndex < 0 || apiRewriteIndex > spaRewriteIndex) {
  throw new Error('Vercel must route API requests before the React SPA fallback.')
}

const workerHeaders = Array.isArray(vercelConfiguration.headers)
  ? vercelConfiguration.headers.find((entry) => entry.source === '/image-cache-sw.js')?.headers
  : undefined
const workerCacheControl = Array.isArray(workerHeaders)
  ? workerHeaders.find((header) => header.key.toLowerCase() === 'cache-control')?.value
  : undefined

if (!workerCacheControl?.includes('no-cache')) {
  throw new Error('The image cache worker must be deployed with a no-cache response header.')
}

async function listJavaScriptFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const absolutePath = path.join(directory, entry.name)
    if (entry.isDirectory()) files.push(...await listJavaScriptFiles(absolutePath))
    else if (entry.isFile() && entry.name.endsWith('.js')) files.push(absolutePath)
  }
  return files
}

const outputDirectory = path.join(root, 'dist')
const browserFiles = await listJavaScriptFiles(outputDirectory)
const forbiddenServerNames = requiredServerVariables.concat(['SUPABASE_DB_URL', 'RESEND_WEBHOOK_SECRET'])
const browserContents = await Promise.all(browserFiles.map((browserFile) => readFile(browserFile, 'utf8')))

for (const content of browserContents) {
  for (const forbiddenName of forbiddenServerNames) {
    if (content.includes(forbiddenName)) {
      throw new Error(`Server-only configuration name leaked into browser output: ${forbiddenName}`)
    }
  }
}

let localEnvironment = ''
try {
  localEnvironment = await readFile(path.join(root, '.env.local'), 'utf8')
} catch (error) {
  if (error?.code !== 'ENOENT') throw error
}

for (const forbiddenName of forbiddenServerNames) {
  const match = localEnvironment.match(new RegExp(`^${forbiddenName}=(.*)$`, 'm'))
  const configuredValue = match?.[1]?.trim().replace(/^['"]|['"]$/g, '')
  if (configuredValue && configuredValue.length >= 8 && browserContents.some((content) => content.includes(configuredValue))) {
    throw new Error(`Configured server-only value leaked into browser output: ${forbiddenName}`)
  }
}

async function listVercelFunctionEntries(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const functions = []
  for (const entry of entries) {
    if (entry.name.startsWith('_') || entry.name.startsWith('.')) continue
    const absolutePath = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      functions.push(...await listVercelFunctionEntries(absolutePath))
    } else if (entry.isFile() && /\.(?:js|mjs|cjs|ts)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) {
      functions.push(absolutePath)
    }
  }
  return functions
}

const vercelFunctions = await listVercelFunctionEntries(path.join(root, 'api'))
const expectedApiEntry = path.join(root, 'api', 'index.ts')
if (vercelFunctions.length !== 1 || vercelFunctions[0] !== expectedApiEntry) {
  throw new Error(`Expected one consolidated Vercel Function at api/index.ts; found ${vercelFunctions.length}.`)
}

console.log(`Release configuration check passed (${browserFiles.length} browser scripts inspected; 1 Vercel Function).`)
