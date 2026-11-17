import { randomUUID } from 'node:crypto'
import express, { type RequestHandler } from 'express'
import type { ApiSuccess } from './_lib/contracts.js'
import { errorHandler, sendNotFound } from './_lib/errors.js'
import { requireActiveAdmin } from './_lib/auth.js'
import { createInternalRouter } from './routes/internal.js'

interface HealthData {
  status: 'ok'
  service: 'dyo-swat-api'
  timestamp: string
}

const requestContext: RequestHandler = (_request, response, next) => {
  response.locals.requestId = randomUUID()
  response.setHeader('x-request-id', response.locals.requestId)
  next()
}

interface ApiAppOptions {
  internalAuthorization?: RequestHandler
}

export function createApiApp(options: ApiAppOptions = {}) {
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ limit: '100kb' }))
  app.use(requestContext)

  app.get('/api/health', (_request, response) => {
    const body: ApiSuccess<HealthData> = {
      data: {
        status: 'ok',
        service: 'dyo-swat-api',
        timestamp: new Date().toISOString(),
      },
      meta: { requestId: response.locals.requestId as string },
    }
    response.status(200).json(body)
  })

  app.use('/api/internal', createInternalRouter(options.internalAuthorization ?? requireActiveAdmin))
  app.use((_request, response) => sendNotFound(response))
  app.use(errorHandler)
  return app
}

export default createApiApp()
