import { SEED_PRODUCTS } from './catalogSeed'

export const DEMO_ACCOUNT = Object.freeze({
  email: 'rahim@example.com',
  password: '1234',
})

const PASSWORD_HASH =
  '2b13b6efb342dc43068559294a343f5b5b5433f4917baa358d90c2f15b99a938'

const customerAddresses = {
  'rahim@example.com': [
    {
      id: 1,
      label: 'Home',
      address: 'House 12, Road 5, Dhanmondi',
      area: 'Dhanmondi',
      upazila: 'Dhanmondi',
      district: 'Dhaka',
      division: 'Dhaka',
      phone: '01712345678',
    },
  ],
  'nusrat@example.com': [
    {
      id: 1,
      label: 'Home',
      address: 'Flat 4B, Green Villa, Nasirabad',
      area: 'Nasirabad',
      upazila: 'Chattogram Sadar',
      district: 'Chattogram',
      division: 'Chattogram',
      phone: '01812345678',
    },
  ],
  'tanvir@example.com': [
    {
      id: 1,
      label: 'Office',
      address: 'Level 3, Zaman Tower, Uttara',
      area: 'Uttara',
      upazila: 'Uttara',
      district: 'Dhaka',
      division: 'Dhaka',
      phone: '01912345678',
    },
  ],
}

export const SEED_USERS = [
  {
    id: 1,
    name: 'Root Admin',
    email: 'brandtechbd26@gmail.com',
    phone: '+880 1700-000000',
    role: 'admin',
    active: true,
    passwordHash: PASSWORD_HASH,
    addrs: [],
  },
  {
    id: 2,
    name: 'Rahim Uddin',
    email: 'rahim@example.com',
    phone: '01712345678',
    role: 'customer',
    active: true,
    passwordHash: PASSWORD_HASH,
    addrs: customerAddresses['rahim@example.com'],
  },
  {
    id: 3,
    name: 'Nusrat Jahan',
    email: 'nusrat@example.com',
    phone: '01812345678',
    role: 'customer',
    active: true,
    passwordHash: PASSWORD_HASH,
    addrs: customerAddresses['nusrat@example.com'],
  },
  {
    id: 4,
    name: 'Tanvir Ahmed',
    email: 'tanvir@example.com',
    phone: '01912345678',
    role: 'customer',
    active: true,
    passwordHash: PASSWORD_HASH,
    addrs: customerAddresses['tanvir@example.com'],
  },
]

export const SEED_COUPONS = [
  { id: 1, code: 'WELCOME10', percent: 10, active: true },
  { id: 2, code: 'GAMING5', percent: 5, active: true },
]

const ORDER_STEPS = ['Pending', 'Processing', 'Shipped', 'Delivered']

function orderItem(productId, quantity = 1) {
  const product = SEED_PRODUCTS.find((item) => item.id === productId)
  if (!product) throw new Error(`Missing seed product ${productId}`)

  return {
    id: product.id,
    name: product.name,
    price: product.price,
    quantity,
  }
}

function buildShip(email, overrides = {}) {
  const user = SEED_USERS.find((item) => item.email === email)
  const saved = user?.addrs?.[0] || {}
  return {
    name: user?.name || '',
    phone: saved.phone || user?.phone || '',
    address: saved.address || '',
    area: saved.area || '',
    upazila: saved.upazila || '',
    district: saved.district || '',
    division: saved.division || '',
    ward: '',
    ...overrides,
  }
}

function buildHistory(status, date) {
  const base = Date.parse(`${date}T10:00:00+06:00`)
  if (status === 'Cancelled') {
    return [
      { s: 'Pending', t: base, by: 'BrandTech' },
      { s: 'Cancelled', t: base + 86400000, by: 'BrandTech' },
    ]
  }

  const index = ORDER_STEPS.indexOf(status)
  return ORDER_STEPS.slice(0, index + 1).map((step, position) => ({
    s: step,
    t: base + position * 86400000,
    by: 'BrandTech',
  }))
}

function createOrder({
  id,
  email,
  items,
  status,
  date,
  payStatus = 'Unpaid',
  ship,
}) {
  const user = SEED_USERS.find((item) => item.email === email)
  const sub = items.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  )

  return {
    id,
    customer: user?.name || 'Customer',
    email,
    items,
    sub,
    disc: 0,
    delivery: 0,
    total: sub,
    coupon: '',
    status,
    payStatus,
    date,
    ship: buildShip(email, ship),
    pay: { method: 'COD', trx: '' },
    history: buildHistory(status, date),
    note: '',
  }
}

export const SEED_ORDERS = [
  createOrder({
    id: 1001,
    email: 'rahim@example.com',
    items: [orderItem(12), orderItem(19)],
    status: 'Delivered',
    date: '2026-09-28',
    payStatus: 'Paid',
  }),
  createOrder({
    id: 1002,
    email: 'nusrat@example.com',
    items: [orderItem(25)],
    status: 'Delivered',
    date: '2026-10-01',
    payStatus: 'Paid',
  }),
  createOrder({
    id: 1003,
    email: 'rahim@example.com',
    items: [
      orderItem(1),
      orderItem(6),
      orderItem(8),
      orderItem(10),
    ],
    status: 'Shipped',
    date: '2026-10-05',
    payStatus: 'Paid',
  }),
  createOrder({
    id: 1004,
    email: 'tanvir@example.com',
    items: [orderItem(13), orderItem(21), orderItem(23)],
    status: 'Processing',
    date: '2026-10-08',
  }),
  createOrder({
    id: 1005,
    email: 'nusrat@example.com',
    items: [orderItem(28), orderItem(29)],
    status: 'Pending',
    date: '2026-10-10',
  }),
  createOrder({
    id: 1006,
    email: 'tanvir@example.com',
    items: [orderItem(20)],
    status: 'Cancelled',
    date: '2026-10-10',
    payStatus: 'Refunded',
  }),
]
