import assert from 'node:assert/strict'
import test from 'node:test'
import { getPagination, getPaginationMeta } from '../src/utils/pagination.js'
import { sendError, sendSuccess } from '../src/utils/response.js'
import { requestContext } from '../src/middlewares/requestContext.js'
import { orderCreateSchema } from '../src/validation/orderSchemas.js'
import { signAccessToken, verifyAccessToken } from '../src/utils/auth.js'
import { errorHandler } from '../src/middlewares/errorMiddleware.js'

function responseMock() {
  return {
    statusCode: 200,
    body: null,
    headers: {},
    status(code) {
      this.statusCode = code
      return this
    },
    json(payload) {
      this.body = payload
      return this
    },
    setHeader(name, value) {
      this.headers[name] = value
    },
  }
}

test('pagination clamps invalid and excessive limits', () => {
  assert.deepEqual(getPagination({ page: '-1', limit: '1000' }), {
    page: 1,
    limit: 100,
    skip: 0,
  })
  assert.deepEqual(getPaginationMeta({ page: 2, limit: 20, total: 45 }), {
    page: 2,
    limit: 20,
    total: 45,
    totalPages: 3,
    hasNextPage: true,
    hasPreviousPage: true,
  })
})

test('standard response helpers preserve the API envelope', () => {
  const success = responseMock()
  sendSuccess(success, { id: 1 }, 201)
  assert.equal(success.statusCode, 201)
  assert.deepEqual(success.body, { success: true, data: { id: 1 } })

  const failure = responseMock()
  sendError(failure, 'Invalid input.', 400, { field: 'email' })
  assert.deepEqual(failure.body, {
    success: false,
    error: { message: 'Invalid input.', details: { field: 'email' } },
  })
})

test('request context reuses a trusted request id or creates one', () => {
  const request = {
    get(name) {
      return name === 'x-request-id' ? 'client-request-1' : undefined
    },
  }
  const response = responseMock()
  let called = false
  requestContext(request, response, () => { called = true })
  assert.equal(request.id, 'client-request-1')
  assert.equal(response.headers['x-request-id'], 'client-request-1')
  assert.equal(called, true)
})

test('order validation rejects unsupported payment methods and missing bKash reference', () => {
  assert.equal(orderCreateSchema.safeParse({
    shipping: { addressId: 1 },
    paymentMethod: 'CARD',
  }).success, false)
  assert.equal(orderCreateSchema.safeParse({
    shipping: { addressId: 1 },
    paymentMethod: 'BKASH',
  }).success, false)
  assert.equal(orderCreateSchema.safeParse({
    shipping: { addressId: 1 },
    paymentMethod: 'COD',
  }).success, true)
})

test('access tokens carry the user version and role claims', () => {
  const token = signAccessToken({ id: 42, role: 'ADMIN', tokenVersion: 3 })
  const payload = verifyAccessToken(token)
  assert.equal(payload.sub, '42')
  assert.equal(payload.role, 'ADMIN')
  assert.equal(payload.version, 3)
  assert.equal(payload.type, 'access')
})

test('unexpected errors are masked while preserving a request id', () => {
  const response = responseMock()
  errorHandler(new Error('database password leaked'), { id: 'request-42' }, response)
  assert.equal(response.statusCode, 500)
  assert.deepEqual(response.body, {
    success: false,
    error: { message: 'Internal server error.' },
  })
  assert.equal(response.headers['x-request-id'], 'request-42')
})
