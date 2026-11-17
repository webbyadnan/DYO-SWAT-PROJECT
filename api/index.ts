import { randomUUID } from 'node:crypto'
import express, { type RequestHandler } from 'express'
import type { ApiSuccess } from './_lib/contracts.js'
import { errorHandler, sendNotFound } from './_lib/errors.js'
import internalRouter from './routes/internal.js'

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

app.use('/api/internal', internalRouter)
app.use((_request, response) => sendNotFound(response))

app.use(errorHandler)

export default app
