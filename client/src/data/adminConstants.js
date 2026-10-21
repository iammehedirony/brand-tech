export const ADMIN_NAV = [
  {
    label: 'Overview',
    items: [['dashboard', 'Dashboard', 'grid']],
  },
  {
    label: 'Catalog',
    items: [
      ['products', 'Products', 'box'],
      ['inventory', 'Inventory', 'layers'],
      ['categories', 'Categories', 'grid'],
      ['brands', 'Brands', 'tag'],
      ['tags', 'Tags', 'tag'],
    ],
  },
  {
    label: 'Sales',
    items: [
      ['orders', 'Orders', 'cart'],
      ['payments', 'Payments', 'wallet'],
      ['customers', 'Customers', 'user'],
    ],
  },
  {
    label: 'Content',
    items: [['banners', 'Banners', 'image']],
  },
]

export const ALL_PERMISSIONS = ADMIN_NAV.flatMap((group) =>
  group.items.map(([key]) => key),
)

export const ORDER_STATUSES = [
  'Pending',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
]
export const PAYMENT_STATUSES = [
  'Unpaid',
  'Awaiting verification',
  'Paid',
]

export const ICON_OPTIONS = [
  'pc',
  'lap',
  'cpu',
  'cool',
  'mb',
  'ram',
  'ssd',
  'gpu',
  'psu',
  'case',
  'mon',
  'kb',
  'ms',
  'acc',
  'net',
  'desktop',
  'laptop',
  'monitor',
  'keyboard',
  'headphones',
  'network',
  'grid',
]

export const MODULE_INFO = Object.fromEntries(
  ADMIN_NAV.flatMap((group) =>
    group.items.map(([key, label, icon]) => [
      key,
      { key, label, icon, group: group.label },
    ]),
  ),
)


