import { Router, type Response } from 'express'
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

export function createPublicContentRouter(gateway: PublicContentGateway = publicContentGateway): Router {
  const router = Router()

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

  return router
}
