/// <reference lib="webworker" />

const worker = globalThis as unknown as ServiceWorkerGlobalScope

const cacheName = 'dyo-public-images-v2'
const cachePrefix = 'dyo-public-images-'
const maximumEntries = 240

function isImageKitHost(hostname: string): boolean {
  return hostname === 'imagekit.io' || hostname.endsWith('.imagekit.io')
}

function shouldCache(request: Request): boolean {
  if (request.method !== 'GET' || request.destination !== 'image') return false
  const url = new URL(request.url)
  const publicSiteAsset = url.origin === worker.location.origin && url.pathname.startsWith('/assets/')
  return publicSiteAsset || isImageKitHost(url.hostname)
}

function accepted(request: Request, response: Response): boolean {
  if (response.type === 'opaque') return true
  if (!response.ok) return false
  const url = new URL(request.url)
  if (url.origin !== worker.location.origin) return true
  return response.headers.get('content-type')?.toLowerCase().startsWith('image/') === true
}

async function trimCache(cache: Cache): Promise<void> {
  const keys = await cache.keys()
  const overflow = keys.length - maximumEntries
  if (overflow <= 0) return
  await Promise.all(keys.slice(0, overflow).map(key => cache.delete(key)))
}

async function fetchAndStore(request: Request, cache: Cache): Promise<Response> {
  const response = await fetch(new Request(request, { cache: 'no-cache' }))
  if (accepted(request, response)) {
    await cache.put(request, response.clone())
    await trimCache(cache)
  }
  return response
}

worker.addEventListener('install', event => {
  event.waitUntil(worker.skipWaiting())
})

worker.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names
      .filter(name => name.startsWith(cachePrefix) && name !== cacheName)
      .map(name => caches.delete(name)))
    await worker.clients.claim()
  })())
})

worker.addEventListener('fetch', event => {
  if (!shouldCache(event.request)) return

  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    try {
      return await fetchAndStore(event.request, cache)
    } catch (error) {
      const cached = await cache.match(event.request)
      if (cached) return cached
      throw error
    }
  })())
})
