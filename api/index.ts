import { randomUUID } from 'node:crypto'
import express, { type RequestHandler } from 'express'
import type { ApiSuccess } from './_lib/contracts.js'
import { errorHandler, sendNotFound } from './_lib/errors.js'
import { requireActiveAdmin } from './_lib/auth.js'
import { createInternalRouter } from './routes/_internal.js'
import { createPublicRouter } from './routes/_public.js'
import type { PublicSubmissionGateway } from './_lib/publicSubmissions.js'
import { arePublicSubmissionsEnabled, isPublicContentEnabled } from './_lib/serverEnv.js'
import { createPublicContentRouter } from './routes/_publicContent.js'
import type { PublicContentGateway } from './_lib/publicContent.js'
import type { AdminDataGateway } from './_lib/adminData.js'
import { createAdminContentRouter } from './routes/_adminContent.js'
import type { AdminContentGateway } from './_lib/adminContentData.js'
import type { TransactionalEmailService } from './_lib/emailService.js'
import { allowAllPublicRateLimiter, supabasePublicRateLimiter, type PublicRateLimiter } from './_lib/publicRateLimit.js'
import { createAdminRecoveryRouter } from './routes/_adminRecovery.js'
import type { AdminRecoveryPolicyProvider, AdminRecoveryRateLimiter, AdminRecoverySender } from './_lib/adminRecovery.js'
import { createProgramsRouter } from './routes/_programs.js'
import { createInterviewerAuthRouter } from './routes/_interviewerAuth.js'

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
  adminData?: AdminDataGateway
  publicSubmissions?: PublicSubmissionGateway
  enablePublicSubmissions?: boolean
  publicContent?: PublicContentGateway
  enablePublicContent?: boolean
  adminContent?: AdminContentGateway
  emailService?: TransactionalEmailService
  publicRateLimiter?: PublicRateLimiter
  adminRecoverySender?: AdminRecoverySender
  adminRecoveryRateLimiter?: AdminRecoveryRateLimiter
  adminRecoveryPolicyProvider?: AdminRecoveryPolicyProvider
}

export function createApiApp(options: ApiAppOptions = {}) {
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ limit: '100kb' }))
  app.use(requestContext)
  const sharedPublicRateLimiter = options.publicRateLimiter
    ?? (options.publicSubmissions ? allowAllPublicRateLimiter : supabasePublicRateLimiter)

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

  app.use('/api/admin-auth', createAdminRecoveryRouter(
    options.adminRecoverySender,
    options.adminRecoveryRateLimiter,
    options.adminRecoveryPolicyProvider,
  ))

  if (options.enablePublicContent ?? isPublicContentEnabled()) {
    app.use('/api/public', createPublicContentRouter(options.publicContent))
  }
  if (options.enablePublicSubmissions ?? arePublicSubmissionsEnabled()) {
    app.use('/api/public', createPublicRouter(options.publicSubmissions, options.emailService, sharedPublicRateLimiter))
  }
  app.use('/api/internal/content', createAdminContentRouter(
    options.internalAuthorization ?? requireActiveAdmin,
    options.adminContent,
  ))
  app.use('/api/internal', createInternalRouter(options.internalAuthorization ?? requireActiveAdmin, options.adminData))
  app.use('/api/programs', createProgramsRouter(sharedPublicRateLimiter))
  app.use('/api/interviewer-auth', createInterviewerAuthRouter(sharedPublicRateLimiter))
  app.use((_request, response) => sendNotFound(response))
  app.use(errorHandler)
  return app
}

export default createApiApp()
