import { Router, type RequestHandler, type Response } from 'express'
import {
  applicationStatusLookupSchema,
  applicationSubmissionSchema,
  applicationUploadRequestSchema,
  type ApplicationUploadAuthorization,
  youthCvUploadRequestSchema,
  youthCvDiscardRequestSchema,
  youthPhotoUploadRequestSchema,
  youthPhotoDiscardSchema,
  type YouthCvUploadAuthorization,
  appointmentSubmissionSchema,
  contactSubmissionSchema,
  volunteerSubmissionSchema,
  youthRegistrationSchema,
  type PublicApplicationStatus,
  type SubmissionReceipt,
} from '../../shared/submissions.js'
import type { ApiSuccess } from '../_lib/contracts.js'
import {
  getTransactionalEmailService,
  sendEmailWithoutFailingRequest,
  type TransactionalEmailService,
} from '../_lib/emailService.js'
import { HttpError } from '../_lib/errors.js'
import {
  publicSubmissionGateway,
  authorizeYouthPhoto,
  SubmissionGatewayError,
  type PublicSubmissionGateway,
} from '../_lib/publicSubmissions.js'
import { parseBody } from '../_lib/validation.js'
import { createPublicRateLimitHandler, supabasePublicRateLimiter, type PublicRateLimiter } from '../_lib/publicRateLimit.js'

const disableCaching: RequestHandler = (_request, response, next) => {
  response.setHeader('cache-control', 'no-store')
  next()
}

function sendCreated(response: Response, data: SubmissionReceipt): void {
  const body: ApiSuccess<SubmissionReceipt> = {
    data,
    meta: { requestId: response.locals.requestId as string },
  }
  response.status(201).json(body)
}

function mapSubmissionError(error: unknown): never {
  if (!(error instanceof SubmissionGatewayError)) throw error

  if (error.code === 'duplicate_submission') {
    throw new HttpError(409, error.code, 'An active submission already exists for these details.')
  }
  if (error.code === 'opportunity_unavailable') {
    throw new HttpError(409, error.code, 'This opportunity is not currently accepting applications.')
  }
  throw new HttpError(400, error.code, 'The selected record is not available.')
}

export function createPublicRouter(
  gateway: PublicSubmissionGateway = publicSubmissionGateway,
  emailService: TransactionalEmailService = getTransactionalEmailService(),
  rateLimiter: PublicRateLimiter = supabasePublicRateLimiter,
): Router {
  const router = Router()
  router.use(disableCaching)
  router.use(createPublicRateLimitHandler(rateLimiter))

  router.post('/application-uploads', async (request, response) => {
    const input = parseBody(applicationUploadRequestSchema, request.body)
    const authorization = await gateway.createApplicationUploads(input)
    const body: ApiSuccess<ApplicationUploadAuthorization> = {
      data: authorization,
      meta: { requestId: response.locals.requestId as string },
    }
    response.status(201).json(body)
  })

  router.post('/youth-cv-uploads', async (request, response) => {
    const input = parseBody(youthCvUploadRequestSchema, request.body)
    const authorization = await gateway.createYouthCvUploads(input)
    const body: ApiSuccess<YouthCvUploadAuthorization> = {
      data: authorization,
      meta: { requestId: response.locals.requestId as string },
    }
    response.status(201).json(body)
  })

  router.post('/youth-cv-uploads/discard', async (request, response) => {
    const input = parseBody(youthCvDiscardRequestSchema, request.body)
    await gateway.discardYouthCvUpload(input)
    response.status(204).end()
  })

  router.post('/youth-photo-uploads', async (request, response) => {
    const input = parseBody(youthPhotoUploadRequestSchema, request.body)
    const data = await authorizeYouthPhoto(input)
    response.status(201).json({ data, meta: { requestId: response.locals.requestId } })
  })

  router.post('/youth-photo-uploads/discard', async (request, response) => {
    const input = parseBody(youthPhotoDiscardSchema, request.body)
    await gateway.discardYouthCvUpload(input)
    response.status(204).end()
  })

  router.post('/applications', async (request, response) => {
    try {
      const input = parseBody(applicationSubmissionSchema, request.body)
      const receipt = await gateway.createApplication(input)
      await sendEmailWithoutFailingRequest(emailService, {
        to: input.email,
        idempotencyKey: `application-received/${receipt.referenceNumber}`,
        template: {
          kind: 'application_received',
          recipientName: input.fullName,
          referenceNumber: receipt.referenceNumber,
          submittedAt: receipt.submittedAt,
        },
      })
      sendCreated(response, receipt)
    } catch (error) {
      mapSubmissionError(error)
    }
  })

  router.post('/youth-registrations', async (request, response) => {
    try {
      const input = parseBody(youthRegistrationSchema, request.body)
      const receipt = await gateway.createYouthRegistration(input)
      await sendEmailWithoutFailingRequest(emailService, {
        to: input.email,
        idempotencyKey: `youth-registration-received/${receipt.referenceNumber}`,
        template: {
          kind: 'youth_registration_received',
          recipientName: input.fullName,
          referenceNumber: receipt.referenceNumber,
          submittedAt: receipt.submittedAt,
        },
      })
      sendCreated(response, receipt)
    } catch (error) {
      mapSubmissionError(error)
    }
  })

  router.post('/volunteers', async (request, response) => {
    try {
      const input = parseBody(volunteerSubmissionSchema, request.body)
      const receipt = await gateway.createVolunteer(input)
      await sendEmailWithoutFailingRequest(emailService, {
        to: input.email,
        idempotencyKey: `volunteer-registration-received/${receipt.referenceNumber}`,
        template: {
          kind: 'volunteer_registration_received',
          recipientName: input.fullName,
          referenceNumber: receipt.referenceNumber,
          submittedAt: receipt.submittedAt,
        },
      })
      sendCreated(response, receipt)
    } catch (error) {
      mapSubmissionError(error)
    }
  })

  router.post('/appointments', async (request, response) => {
    try {
      const input = parseBody(appointmentSubmissionSchema, request.body)
      const receipt = await gateway.createAppointment(input)
      await sendEmailWithoutFailingRequest(emailService, {
        to: input.email,
        idempotencyKey: `appointment-received/${receipt.referenceNumber}`,
        template: {
          kind: 'appointment_received',
          recipientName: input.fullName,
          referenceNumber: receipt.referenceNumber,
          submittedAt: receipt.submittedAt,
        },
      })
      sendCreated(response, receipt)
    } catch (error) {
      mapSubmissionError(error)
    }
  })

  router.post('/contact', async (request, response) => {
    try {
      const input = parseBody(contactSubmissionSchema, request.body)
      const receipt = await gateway.createContactMessage(input)
      await sendEmailWithoutFailingRequest(emailService, {
        to: input.email,
        idempotencyKey: `contact-message-received/${receipt.referenceNumber}`,
        template: {
          kind: 'contact_message_received',
          recipientName: input.fullName,
          referenceNumber: receipt.referenceNumber,
          submittedAt: receipt.submittedAt,
        },
      })
      sendCreated(response, receipt)
    } catch (error) {
      mapSubmissionError(error)
    }
  })

  router.post('/application-status', async (request, response) => {
    const input = parseBody(applicationStatusLookupSchema, request.body)
    const status = await gateway.findApplicationStatus(input)

    if (!status) {
      throw new HttpError(404, 'submission_not_found', 'No application matched the supplied reference and phone number.')
    }

    const body: ApiSuccess<PublicApplicationStatus> = {
      data: status,
      meta: { requestId: response.locals.requestId as string },
    }
    response.status(200).json(body)
  })

  return router
}
