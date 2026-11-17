import { Router, type RequestHandler, type Response } from 'express'
import {
  applicationStatusLookupSchema,
  applicationSubmissionSchema,
  appointmentSubmissionSchema,
  contactSubmissionSchema,
  volunteerSubmissionSchema,
  youthRegistrationSchema,
  type PublicApplicationStatus,
  type SubmissionReceipt,
} from '../../shared/submissions.js'
import type { ApiSuccess } from '../_lib/contracts.js'
import { HttpError } from '../_lib/errors.js'
import {
  publicSubmissionGateway,
  SubmissionGatewayError,
  type PublicSubmissionGateway,
} from '../_lib/publicSubmissions.js'
import { parseBody } from '../_lib/validation.js'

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

export function createPublicRouter(gateway: PublicSubmissionGateway = publicSubmissionGateway): Router {
  const router = Router()
  router.use(disableCaching)

  router.post('/applications', async (request, response) => {
    try {
      sendCreated(response, await gateway.createApplication(parseBody(applicationSubmissionSchema, request.body)))
    } catch (error) {
      mapSubmissionError(error)
    }
  })

  router.post('/youth-registrations', async (request, response) => {
    try {
      sendCreated(response, await gateway.createYouthRegistration(parseBody(youthRegistrationSchema, request.body)))
    } catch (error) {
      mapSubmissionError(error)
    }
  })

  router.post('/volunteers', async (request, response) => {
    try {
      sendCreated(response, await gateway.createVolunteer(parseBody(volunteerSubmissionSchema, request.body)))
    } catch (error) {
      mapSubmissionError(error)
    }
  })

  router.post('/appointments', async (request, response) => {
    try {
      sendCreated(response, await gateway.createAppointment(parseBody(appointmentSubmissionSchema, request.body)))
    } catch (error) {
      mapSubmissionError(error)
    }
  })

  router.post('/contact', async (request, response) => {
    try {
      sendCreated(response, await gateway.createContactMessage(parseBody(contactSubmissionSchema, request.body)))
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
