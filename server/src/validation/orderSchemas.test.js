import assert from 'node:assert/strict'
import test from 'node:test'
import { orderCreateSchema } from './orderSchemas.js'

const base = {
  items: [{ productId: 1, quantity: 1 }],
  paymentMethod: 'COD',
}

test('accepts an order with a saved address', () => {
  const result = orderCreateSchema.safeParse({
    ...base,
    shipping: { addressId: 7 },
  })

  assert.equal(result.success, true)
})

test('accepts an order with inline delivery address details', () => {
  const result = orderCreateSchema.safeParse({
    ...base,
    shipping: {
      address: {
        label: 'Delivery address',
        name: 'Test Customer',
        phone: '01712345678',
        division: 'Dhaka',
        district: 'Dhaka',
        upazila: 'Savar',
        area: '9',
        address: 'House 1, Road 2',
      },
      note: 'Call before delivery.',
    },
  })

  assert.equal(result.success, true)
})

test('rejects an order without any delivery address', () => {
  const result = orderCreateSchema.safeParse({
    ...base,
    shipping: { note: 'No address' },
  })

  assert.equal(result.success, false)
})
