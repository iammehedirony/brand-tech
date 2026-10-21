export const ORDER_STATUS_STEPS = [
  'Pending',
  'Processing',
  'Shipped',
  'Delivered',
]

export const PAYMENT_METHODS = [
  { id: 'COD', label: 'Cash on delivery', detail: 'Pay when your order arrives' },
  {
    id: 'bKash',
    label: 'bKash',
    detail: 'Send money, then enter the TrxID',
  },
]

export const EMPTY_CART = Object.freeze({ version: 1, items: [] })
