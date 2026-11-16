import { randomUUID } from 'node:crypto'
import express, { type ErrorRequestHandler, type RequestHandler } from 'express'
import type { ApiErrorBody, ApiSuccess } from './_lib/contracts.js'

interface HealthData {
  status: 'ok'
  service: 'dyo-swat-api'
  timestamp: string
}

const app = express()

app.disable('x-powered-by')
app.use(express.json({ limit: '100kb' }))

const requestContext: RequestHandler = (_request, response, next) => {
  response.locals.requestId = randomUUID()
  response.setHeader('x-request-id', response.locals.requestId)
  next()
}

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

app.use((_request, response) => {
  const body: ApiErrorBody = {
    error: { code: 'not_found', message: 'The requested API endpoint does not exist.' },
    meta: { requestId: response.locals.requestId as string },
  }

  response.status(404).json(body)
})

const errorHandler: ErrorRequestHandler = (error: unknown, _request, response, _next) => {
  const malformedJson = error instanceof SyntaxError && 'body' in error
  const body: ApiErrorBody = {
    error: {
      code: malformedJson ? 'invalid_json' : 'internal_error',
      message: malformedJson ? 'The request body is not valid JSON.' : 'An unexpected server error occurred.',
    },
    meta: { requestId: (response.locals.requestId as string | undefined) ?? randomUUID() },
  }

  response.status(malformedJson ? 400 : 500).json(body)
}

app.use(errorHandler)

export default app
