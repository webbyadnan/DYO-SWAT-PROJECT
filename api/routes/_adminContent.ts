
import {
  Router,
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response,
} from 'express'

import type { ApiSuccess } from '../_lib/contracts.js'
import {
  readAuthenticatedAdmin,
  requireActiveAdmin,
  requireAdminPermission,
} from '../_lib/auth.js'
import { HttpError, sendNotFound } from '../_lib/errors.js'
import {
  adminContentGateway,
  type AdminContentGateway,
} from '../_lib/adminContentData.js'
import { ensureProgramWorkspace } from '../_lib/yndsedp.js'

import {
  adminContentKindSchema,
  adminContentListSchema,
  adminContentRecordSchema,
  adminContentSaveSchema,
  imageKitUploadAuthSchema,
} from '../../shared/adminContentApi.js'

type AsyncHandler = (
  request: Request,
  response: Response,
  next: NextFunction,
) => Promise<void>

function asyncRoute(handler: AsyncHandler): RequestHandler {
  return (request, response, next) => {
    void handler(request, response, next).catch(next)
  }
}

function sendData<T>(
  response: Response,
  data: T,
  status = 200,
): void {
  const body: ApiSuccess<T> = {
    data,
    meta: {
      requestId: response.locals.requestId as string,
    },
  }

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

  // --------------------------------------------------
  // GENERAL MIDDLEWARE
  // --------------------------------------------------

  router.use((_request, response, next) => {
    response.setHeader('Cache-Control', 'no-store, private')
    response.setHeader('Vary', 'Authorization')
    next()
  })

  // Require authenticated and active administrator.
  router.use(authorizer)

  // --------------------------------------------------
  // MEDIA ROUTES
  // --------------------------------------------------

  router.use('/media', requireAdminPermission('media'))

  // ImageKit upload authentication.
  router.get('/media/upload-auth', (_request, response) => {
    sendData(
      response,
      imageKitUploadAuthSchema.parse(gateway.createUploadAuth()),
    )
  })

  // Delete media asset.
  router.delete(
    '/media/:id',
    asyncRoute(async (request, response) => {
      console.log('[DELETE MEDIA ROUTE REACHED]', {
        id: parameter(request, 'id'),
      })

      const requestId = response.locals.requestId

      if (typeof requestId !== 'string') {
        throw new Error('Request context is missing.')
      }

      const id = parameter(request, 'id')

      await gateway.remove(id, {
        admin: readAuthenticatedAdmin(response.locals),
        requestId,
      })

      sendData(response, { id })
    }),
  )

  // --------------------------------------------------
  // CONTENT PERMISSION MIDDLEWARE
  // --------------------------------------------------

  router.use('/:kind', (request, response, next) => {
    const kind = adminContentKindSchema.parse(
      parameter(request, 'kind'),
    )

    const permission = [
      'opportunities',
      'programs',
      'batches',
      'events',
    ].includes(kind)
      ? 'delivery'
      : ['assets', 'galleries'].includes(kind)
        ? 'media'
        : [
            'homepage',
            'office',
            'website',
            'security',
          ].includes(kind)
          ? 'settings'
          : 'content'

    const admin = readAuthenticatedAdmin(response.locals)

    const allowed =
      admin.accessRole === 'administrator' ||
      admin.permissions?.includes(permission)

    console.log('[ADMIN CONTENT PERMISSION CHECK]', {
      method: request.method,
      kind,
      role: admin.accessRole,
      permissions: admin.permissions,
      requiredPermission: permission,
      allowed,
    })

    if (allowed) {
      next()
      return
    }

    console.error('[ADMIN CONTENT] Permission denied')

    sendNotFound(response)
  })

  // --------------------------------------------------
  // LIST CONTENT
  // GET /:kind
  // --------------------------------------------------

  router.get(
    '/:kind',
    asyncRoute(async (request, response) => {
      const kind = adminContentKindSchema.parse(
        parameter(request, 'kind'),
      )

      console.log('[ADMIN CONTENT LIST]', { kind })

      const items = await gateway.list(kind)

      sendData(
        response,
        adminContentListSchema.parse({ items }),
      )
    }),
  )

  // --------------------------------------------------
  // CREATE / UPDATE CONTENT
  // POST /:kind
  // --------------------------------------------------

  router.post(
    '/:kind',
    asyncRoute(async (request, response) => {
      const kind = adminContentKindSchema.parse(
        parameter(request, 'kind'),
      )

      console.log('[ADMIN CONTENT SAVE]', { kind })

      const input = adminContentSaveSchema.parse({
        ...request.body,
        kind,
      })

      const requestId = response.locals.requestId

      if (typeof requestId !== 'string') {
        throw new Error('Request context is missing.')
      }

      const saved = await gateway.save(input, {
        admin: readAuthenticatedAdmin(response.locals),
        requestId,
      })

      // Ensure program workspace exists after saving a program.
      if (kind === 'programs' && gateway === adminContentGateway) {
        const slug =
          typeof saved.values.slug === 'string'
            ? saved.values.slug
            : ''

        const summary =
          typeof saved.values.summary === 'string'
            ? saved.values.summary
            : ''

        if (slug) {
          await ensureProgramWorkspace(
            slug,
            saved.title,
            summary,
          )
        }
      }

      sendData(
        response,
        adminContentRecordSchema.parse(saved),
        input.id ? 200 : 201,
      )
    }),
  )

  // --------------------------------------------------
  // DELETE CONTENT
  // DELETE /:kind/:id
  // --------------------------------------------------

  router.delete(
    '/:kind/:id',
    asyncRoute(async (request, response) => {
      const kind = adminContentKindSchema.parse(
        parameter(request, 'kind'),
      )

      const id = parameter(request, 'id')

      console.log('[DELETE CONTENT ROUTE REACHED]', {
        method: request.method,
        kind,
        id,
      })

      // Only supported content types can be deleted.
      if (
        kind !== 'opportunities' &&
        kind !== 'programs' &&
        kind !== 'events'
      ) {
        throw new HttpError(
          404,
          'not_found',
          'This content type cannot be deleted through this endpoint.',
        )
      }

      if (!id) {
        throw new HttpError(
          400,
          'bad_request',
          'A valid content ID is required.',
        )
      }

      const requestId = response.locals.requestId

      if (typeof requestId !== 'string') {
        throw new Error('Request context is missing.')
      }

      console.log('[DELETE CONTENT] Calling gateway', {
        kind,
        id,
      })

      await gateway.removeContent(kind, id, {
        admin: readAuthenticatedAdmin(response.locals),
        requestId,
      })

      console.log('[DELETE CONTENT] Successfully deleted', {
        kind,
        id,
      })

      sendData(response, { id })
    }),
  )

  return router
}
