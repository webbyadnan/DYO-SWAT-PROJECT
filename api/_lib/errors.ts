import { randomUUID } from 'node:crypto'
import type { ErrorRequestHandler, Response } from 'express'
import { ZodError } from 'zod'
import type { ApiErrorBody } from './contracts.js'

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'HttpError'
  }
}

export function sendNotFound(response: Response): void {
  const body: ApiErrorBody = {
    error: { code: 'not_found', message: 'The requested API endpoint does not exist.' },
    meta: { requestId: getRequestId(response) },
  }

  response.status(404).json(body)
}

function getRequestId(response: Response): string {
  const requestId: unknown = response.locals.requestId
  return typeof requestId === 'string' ? requestId : randomUUID()
}

export const errorHandler: ErrorRequestHandler = (error: unknown, _request, response, _next) => {
  const malformedJson = error instanceof SyntaxError && 'body' in error
  const validationError = error instanceof ZodError
  const httpError = error instanceof HttpError ? error : null

  const validationDetails = validationError
    ? error.issues.map((issue) => ({
        path: issue.path.length > 0 ? issue.path.join('.') : '(root)',
        message: issue.message,
      }))
    : undefined

  const status = malformedJson || validationError ? 400 : (httpError?.status ?? 500)
  const requestId = getRequestId(response)
  if (status >= 500) {
    console.error(`[api:${requestId}]`, error)
  }

  const body: ApiErrorBody = {
    error: {
      code: malformedJson ? 'invalid_json' : validationError ? 'validation_failed' : (httpError?.code ?? 'internal_error'),
      message: malformedJson
        ? 'The request body is not valid JSON.'
        : validationError
          ? 'The request contains invalid or missing fields.'
          : (httpError?.message ?? 'An unexpected server error occurred.'),
      ...(validationDetails ? { details: validationDetails } : {}),
    },
    meta: { requestId },
  }

  response.status(status).json(body)
}
