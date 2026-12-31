import { Router, type Response } from 'express'
import { z } from 'zod'
import { getSupabaseServerClient } from '../_lib/supabaseServer.js'
import type { PaginatedResult } from '../../shared/domain.js'
import {
  contentSlugParamsSchema,
  eventListQuerySchema,
  newsListQuerySchema,
  opportunityListQuerySchema,
  programListQuerySchema,
  publicListQuerySchema,
  youthProfileListQuerySchema,
} from '../../shared/publicContent.js'
import type { ApiSuccess } from '../_lib/contracts.js'
import { HttpError } from '../_lib/errors.js'
import { publicContentGateway, type PublicContentGateway } from '../_lib/publicContent.js'
import { parseBody } from '../_lib/validation.js'

function sendData<T>(response: Response, data: T): void {
  // Admin edits must be visible on the next public refresh. The React client
  // still keeps a small in-memory cache for instant route changes.
  response.setHeader('cache-control', 'no-store, max-age=0')
  const body: ApiSuccess<T> = { data, meta: { requestId: response.locals.requestId as string } }
  response.status(200).json(body)
}

function sendList<T>(response: Response, data: PaginatedResult<T>): void {
  sendData(response, data)
}

function slugFrom(params: unknown): string {
  return parseBody(contentSlugParamsSchema, params).slug
}

function requireContent<T>(content: T | null): T {
  if (!content) throw new HttpError(404, 'content_not_found', 'The requested published content was not found.')
  return content
}

const publicOrigin = 'https://youthaffairsswat.com'

function xml(value: string): string {
  return value.replace(/[<>&'\"]/g, (character) => ({
    '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;',
  })[character] ?? character)
}

function sitemapUrl(path: string, lastModified?: string): string {
  return `  <url><loc>${xml(`${publicOrigin}${path}`)}</loc>${lastModified ? `<lastmod>${xml(lastModified.slice(0, 10))}</lastmod>` : ''}</url>`
}

export function createPublicContentRouter(gateway: PublicContentGateway = publicContentGateway): Router {
  const router = Router()

  router.get('/sitemap.xml', async (_request, response) => {
    const urls: string[] = []
    let page = 1

    while (true) {
      const [opportunities, programs, events] = await Promise.all([
        gateway.listOpportunities({ page, pageSize: 100 }),
        gateway.listPrograms({ page, pageSize: 100 }),
        gateway.listEvents({ page, pageSize: 100, timing: 'all' }),
      ])
      opportunities.items.forEach((item) => urls.push(sitemapUrl(`/opportunities/${encodeURIComponent(item.slug)}`, item.publishedAt)))
      programs.items.forEach((item) => urls.push(sitemapUrl(`/programs/${encodeURIComponent(item.slug)}`, item.publishedAt)))
      events.items.forEach((item) => urls.push(sitemapUrl(`/events/${encodeURIComponent(item.slug)}`, item.publishedAt)))

      const hasMore = [opportunities, programs, events].some((result) => result.page * result.pageSize < result.total)
      if (!hasMore) break
      page += 1
    }

    response.setHeader('content-type', 'application/xml; charset=utf-8')
    response.setHeader('cache-control', 'public, max-age=300, stale-while-revalidate=3600')
    response.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`)
  })

  router.get('/form-options', async (_request, response) => {
    sendData(response, await gateway.getFormOptions())
  })
  router.get('/homepage', async (_request, response) => {
    sendData(response, await gateway.getHomepage())
  })
  router.get('/website', async (_request, response) => {
    sendData(response, await gateway.getWebsite())
  })

  router.get('/opportunities', async (request, response) => {
    sendList(response, await gateway.listOpportunities(parseBody(opportunityListQuerySchema, request.query)))
  })
  router.get('/opportunities/:slug', async (request, response) => {
    sendData(response, requireContent(await gateway.findOpportunity(slugFrom(request.params))))
  })

  router.get('/programs', async (request, response) => {
    sendList(response, await gateway.listPrograms(parseBody(programListQuerySchema, request.query)))
  })
  router.get('/programs/:slug', async (request, response) => {
    sendData(response, requireContent(await gateway.findProgram(slugFrom(request.params))))
  })

  router.get('/events', async (request, response) => {
    sendList(response, await gateway.listEvents(parseBody(eventListQuerySchema, request.query)))
  })
  router.get('/events/:slug', async (request, response) => {
    sendData(response, requireContent(await gateway.findEvent(slugFrom(request.params))))
  })

  router.get('/news', async (request, response) => {
    sendList(response, await gateway.listNews(parseBody(newsListQuerySchema, request.query)))
  })
  router.get('/news/:slug', async (request, response) => {
    sendData(response, requireContent(await gateway.findNewsPost(slugFrom(request.params))))
  })

  router.get('/officers', async (request, response) => {
    sendList(response, await gateway.listOfficers(parseBody(publicListQuerySchema, request.query)))
  })
  router.get('/services', async (request, response) => {
    sendList(response, await gateway.listServices(parseBody(publicListQuerySchema, request.query)))
  })
  router.get('/projects', async (request, response) => {
    sendList(response, await gateway.listProjects(parseBody(publicListQuerySchema, request.query)))
  })
  router.get('/galleries', async (request, response) => {
    sendList(response, await gateway.listGalleries(parseBody(publicListQuerySchema, request.query)))
  })
  router.get('/office', async (_request, response) => {
    sendData(response, await gateway.getOffice())
  })
  router.get('/mentors', async (request, response) => {
    sendList(response, await gateway.listMentors(parseBody(publicListQuerySchema, request.query)))
  })
  router.get('/youth-profiles', async (request, response) => {
    sendList(response, await gateway.listYouthProfiles(parseBody(youthProfileListQuerySchema, request.query)))
  })

  router.get('/youth-profiles/:id/portrait', async (request, response) => {
    const id = parseBody(z.string().uuid(), request.params.id)
    const client = getSupabaseServerClient()
    const [publication, consent, photo] = await Promise.all([
      client.from('public_youth_profiles').select('youth_profile_id').eq('youth_profile_id', id).eq('is_published', true).not('published_at', 'is', null).maybeSingle(),
      client.from('youth_consents').select('status').eq('youth_profile_id', id).eq('status', 'granted').maybeSingle(),
      client.from('youth_documents').select('storage_path,mime_type').eq('youth_profile_id', id).eq('document_type', 'photo').limit(1).maybeSingle(),
    ])
    if (publication.error || consent.error || photo.error || !publication.data || !consent.data || !photo.data) {
      throw new HttpError(404, 'content_not_found', 'Portrait unavailable.')
    }
    const image = await client.storage.from('application-documents').download(photo.data.storage_path)
    if (image.error || !image.data) throw new HttpError(404, 'content_not_found', 'Portrait unavailable.')
    response.setHeader('cache-control', 'no-store, max-age=0')
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(photo.data.mime_type)) throw new HttpError(404, 'content_not_found', 'Portrait unavailable.')
    response.setHeader('content-type', photo.data.mime_type)
    response.setHeader('x-content-type-options', 'nosniff')
    response.send(Buffer.from(await image.data.arrayBuffer()))
  })

  return router
}
