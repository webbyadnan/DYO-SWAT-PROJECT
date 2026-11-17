import { Router } from 'express'
import type { ApiSuccess } from '../_lib/contracts.js'
import { readAuthenticatedAdmin, requireActiveAdmin, type AuthenticatedAdmin } from '../_lib/auth.js'

const internalRouter = Router()

internalRouter.use((_request, response, next) => {
  response.setHeader('Cache-Control', 'no-store, private')
  response.setHeader('Vary', 'Authorization')
  next()
})
internalRouter.use(requireActiveAdmin)

internalRouter.get('/session', (_request, response) => {
  const admin = readAuthenticatedAdmin(response.locals)
  const body: ApiSuccess<AuthenticatedAdmin> = {
    data: admin,
    meta: { requestId: response.locals.requestId as string },
  }
  response.status(200).json(body)
})

export default internalRouter
