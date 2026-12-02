import { Router, type NextFunction, type Request, type RequestHandler, type Response } from 'express'
import type { ApiSuccess } from '../_lib/contracts.js'
import { readAuthenticatedAdmin, requireActiveAdmin } from '../_lib/auth.js'
import { adminContentGateway, type AdminContentGateway } from '../_lib/adminContentData.js'
import {
  adminContentKindSchema,
  adminContentListSchema,
  adminContentRecordSchema,
  adminContentSaveSchema,
  imageKitUploadAuthSchema,
} from '../../shared/adminContentApi.js'

type AsyncHandler = (request: Request, response: Response, next: NextFunction) => Promise<void>

function asyncRoute(handler: AsyncHandler): RequestHandler {
  return (request, response, next) => void handler(request, response, next).catch(next)
}

function sendData<T>(response: Response, data: T, status = 200): void {
  const body: ApiSuccess<T> = { data, meta: { requestId: response.locals.requestId as string } }
  response.status(status).json(body)
}

function parameter(request: Request, key: string): string {
  const value = request.params[key]
  return Array.isArray(value) ? value[0] ?? '' : value ?? ''
}

export function createAdminContentRouter(
  authorizer: RequestHandler = requireActiveAdmin,
  gateway: AdminContentGateway = adminContentGateway,
): Router {
  const router = Router()
  router.use((_request, response, next) => {
    response.setHeader('Cache-Control', 'no-store, private')
    response.setHeader('Vary', 'Authorization')
    next()
  })
  router.use(authorizer)

  router.get('/media/upload-auth', (_request, response) => {
    sendData(response, imageKitUploadAuthSchema.parse(gateway.createUploadAuth()))
  })

  router.delete('/media/:id', asyncRoute(async (request, response) => {
  const id = parameter(request, 'id')
  const requestId = response.locals.requestId

  if (typeof requestId !== 'string') {
    throw new Error('Request context is missing.')
  }

  await gateway.remove(id, {
    admin: readAuthenticatedAdmin(response.locals),
    requestId,
  })

  sendData(response, { id })
}))

  router.get('/:kind', asyncRoute(async (request, response) => {
    const kind = adminContentKindSchema.parse(parameter(request, 'kind'))
    sendData(response, adminContentListSchema.parse({ items: await gateway.list(kind) }))
  }))

  router.post('/:kind', asyncRoute(async (request, response) => {
    const kind = adminContentKindSchema.parse(parameter(request, 'kind'))
    const input = adminContentSaveSchema.parse({ ...request.body, kind })
    const requestId = response.locals.requestId
    if (typeof requestId !== 'string') throw new Error('Request context is missing.')
    const saved = await gateway.save(input, {
      admin: readAuthenticatedAdmin(response.locals),
      requestId,
    })
    sendData(response, adminContentRecordSchema.parse(saved), input.id ? 200 : 201)
  }))

  return router
}
