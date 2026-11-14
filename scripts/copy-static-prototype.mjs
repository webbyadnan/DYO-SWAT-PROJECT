import { cp, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'

const source = resolve('static-site')
const destination = resolve('dist/static-site')

await mkdir(destination, { recursive: true })
await cp(source, destination, { recursive: true, force: true })

console.log('Approved static prototype copied to dist/static-site for the current Vercel rewrite.')
