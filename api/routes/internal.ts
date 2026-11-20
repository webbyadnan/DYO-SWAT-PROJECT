import {
  Router,
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response,
} from 'express'
import type { ApiSuccess } from '../_lib/contracts.js'
import { readAuthenticatedAdmin, requireActiveAdmin } from '../_lib/auth.js'
import {
  adminDataGateway,
  type AdminDataGateway,
  type AdminListQuery,
  type AdminLogQuery,
  type AdminRequestContext,
} from '../_lib/adminData.js'
import {
  adminActionSchema,
  adminAssigneeSchema,
  adminDocumentUrlSchema,
  adminListQuerySchema,
  adminLogQuerySchema,
  adminLogViewSchema,
  adminNoteBodySchema,
  adminOperationKindSchema,
  adminResponseSchema,
  adminReviewKindSchema,
} from '../../shared/adminApi.js'

type AsyncRouteHandler = (
  request: Request,
  response: Response,
  next: NextFunction,
) => Promise<void>

function asyncRoute(handler: AsyncRouteHandler): RequestHandler {
  return (request, response, next) => {
    void handler(request, response, next).catch(next)
  }
}

function sendData<T>(response: Response, data: T): void {
  const body: ApiSuccess<T> = {
    data,
    meta: { requestId: response.locals.requestId as string },
  }
  response.status(200).json(body)
}

function adminContext(response: Response): AdminRequestContext {
  const requestId: unknown = response.locals.requestId
  if (typeof requestId !== 'string') {
    throw new Error('Request context is missing from a protected admin response.')
  }

  return { admin: readAuthenticatedAdmin(response.locals), requestId }
}

function routeParam(request: Request, name: string): string {
  const value = request.params[name]
  return Array.isArray(value) ? value[0] ?? '' : value ?? ''
}

function listQuery(request: Request): AdminListQuery {
  const parsed = adminListQuerySchema.parse(request.query)
  return {
    page: parsed.page,
    pageSize: parsed.pageSize,
    search: parsed.search,
    status: parsed.status,
    type: parsed.type,
    dateFrom: parsed.dateFrom,
    dateTo: parsed.dateTo,
    responseStatus: parsed.responseStatus,
    assignee: parsed.assignee,
    includeArchived: parsed.includeArchived,
    channel: parsed.channel,
    state: parsed.state,
  }
}

function logQuery(request: Request): AdminLogQuery {
  const parsed = adminLogQuerySchema.parse(request.query)
  return {
    page: parsed.page,
    pageSize: parsed.pageSize,
    search: parsed.search,
    entityType: parsed.entityType,
    actor: parsed.actor,
    outcome: parsed.outcome,
    dateFrom: parsed.dateFrom,
    dateTo: parsed.dateTo,
  }
}

export function createInternalRouter(
  authorizer: RequestHandler = requireActiveAdmin,
  dataGateway: AdminDataGateway = adminDataGateway,
): Router {
  const internalRouter = Router()

  internalRouter.use((_request, response, next) => {
    response.setHeader('Cache-Control', 'no-store, private')
    response.setHeader('Vary', 'Authorization')
    next()
  })
  internalRouter.use(authorizer)

  internalRouter.get('/session', (_request, response) => {
    const admin = readAuthenticatedAdmin(response.locals)
    const body: ApiSuccess<typeof admin> = {
      data: admin,
      meta: { requestId: response.locals.requestId as string },
    }
    response.status(200).json(body)
  })

  internalRouter.get('/reviews/:kind', asyncRoute(async (request, response) => {
    const kind = adminReviewKindSchema.parse(routeParam(request, 'kind'))
    sendData(response, await dataGateway.listReviews(kind, listQuery(request)))
  }))

  internalRouter.get('/reviews/:kind/:id', asyncRoute(async (request, response) => {
    const kind = adminReviewKindSchema.parse(routeParam(request, 'kind'))
    sendData(response, await dataGateway.getReview(kind, routeParam(request, 'id')))
  }))

  internalRouter.post('/reviews/:kind/:id/actions', asyncRoute(async (request, response) => {
    const kind = adminReviewKindSchema.parse(routeParam(request, 'kind'))
    const { action } = adminActionSchema.parse(request.body)
    sendData(response, await dataGateway.updateReviewStatus(
      kind,
      routeParam(request, 'id'),
      action,
      adminContext(response),
    ))
  }))

  internalRouter.post('/reviews/:kind/:id/notes', asyncRoute(async (request, response) => {
    const kind = adminReviewKindSchema.parse(routeParam(request, 'kind'))
    const { body } = adminNoteBodySchema.parse(request.body)
    sendData(response, await dataGateway.addReviewNote(
      kind,
      routeParam(request, 'id'),
      body,
      adminContext(response),
    ))
  }))

  internalRouter.post('/reviews/youth-profile/:id/consent', asyncRoute(async (request, response) => {
    sendData(response, await dataGateway.recordYouthConsent(
      routeParam(request, 'id'),
      adminContext(response),
    ))
  }))

  internalRouter.get('/documents/:id/url', asyncRoute(async (request, response) => {
    const document = await dataGateway.getDocumentUrl(routeParam(request, 'id'))
    sendData(response, adminDocumentUrlSchema.parse(document))
  }))

  internalRouter.get('/operations/:kind', asyncRoute(async (request, response) => {
    const kind = adminOperationKindSchema.parse(routeParam(request, 'kind'))
    sendData(response, await dataGateway.listOperations(kind, listQuery(request)))
  }))

  internalRouter.get('/operations/:kind/:id', asyncRoute(async (request, response) => {
    const kind = adminOperationKindSchema.parse(routeParam(request, 'kind'))
    sendData(response, await dataGateway.getOperation(kind, routeParam(request, 'id')))
  }))

  internalRouter.post('/operations/:kind/:id/assign', asyncRoute(async (request, response) => {
    const kind = adminOperationKindSchema.parse(routeParam(request, 'kind'))
    const { assignee } = adminAssigneeSchema.parse(request.body)
    sendData(response, await dataGateway.assignOperation(
      kind,
      routeParam(request, 'id'),
      assignee,
      adminContext(response),
    ))
  }))

  internalRouter.post('/operations/:kind/:id/response', asyncRoute(async (request, response) => {
    const kind = adminOperationKindSchema.parse(routeParam(request, 'kind'))
    const { responseStatus } = adminResponseSchema.parse(request.body)
    sendData(response, await dataGateway.setOperationResponse(
      kind,
      routeParam(request, 'id'),
      responseStatus,
      adminContext(response),
    ))
  }))

  internalRouter.post('/operations/:kind/:id/notes', asyncRoute(async (request, response) => {
    const kind = adminOperationKindSchema.parse(routeParam(request, 'kind'))
    const { body } = adminNoteBodySchema.parse(request.body)
    sendData(response, await dataGateway.addOperationNote(
      kind,
      routeParam(request, 'id'),
      body,
      adminContext(response),
    ))
  }))

  internalRouter.post('/operations/:kind/:id/actions', asyncRoute(async (request, response) => {
    const kind = adminOperationKindSchema.parse(routeParam(request, 'kind'))
    const { action } = adminActionSchema.parse(request.body)
    sendData(response, await dataGateway.updateOperationStatus(
      kind,
      routeParam(request, 'id'),
      action,
      adminContext(response),
    ))
  }))

  internalRouter.get('/notifications', asyncRoute(async (request, response) => {
    sendData(response, await dataGateway.listNotifications(listQuery(request)))
  }))

  internalRouter.get('/notifications/:id', asyncRoute(async (request, response) => {
    sendData(response, await dataGateway.getNotification(routeParam(request, 'id')))
  }))

  internalRouter.post('/notifications/:id/retry', asyncRoute(async (request, response) => {
    sendData(response, await dataGateway.retryNotification(
      routeParam(request, 'id'),
      adminContext(response),
    ))
  }))

  internalRouter.get('/logs/:view', asyncRoute(async (request, response) => {
    const view = adminLogViewSchema.parse(request.params.view)
    sendData(response, await dataGateway.listLogs(view, logQuery(request)))
  }))

  return internalRouter
}
