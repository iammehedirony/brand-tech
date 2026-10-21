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
      ['builder', 'PC Builder steps', 'cpu'],
    ],
  },
  {
    label: 'Sales',
    items: [
      ['orders', 'Orders', 'cart'],
      ['payments', 'Payments', 'wallet'],
      ['customers', 'Customers', 'user'],
      ['coupons', 'Coupons', 'tag'],
      ['offers', 'Offers', 'sparkles'],
    ],
  },
  {
    label: 'Content',
    items: [
      ['homepage', 'Homepage', 'home'],
      ['promos', 'Promo cards', 'sparkles'],
      ['heroes', 'Hero slides', 'star'],
      ['banners', 'Banners', 'image'],
      ['sections', 'Home sections', 'layers'],
      ['pages', 'Pages', 'copy'],
      ['faqs', 'FAQs', 'message'],
      ['testimonials', 'Testimonials', 'star'],
      ['showrooms', 'Showrooms', 'map-pin'],
      ['gallery', 'Gallery', 'image'],
      ['media', 'Media library', 'image'],
      ['alerts', 'Stock alerts', 'alert'],
    ],
  },
  {
    label: 'Procurement',
    items: [
      ['purchases', 'Purchases', 'truck'],
      ['suppliers', 'Suppliers', 'truck'],
      ['serials', 'Serial numbers', 'box'],
    ],
  },
  {
    label: 'Feedback',
    items: [
      ['reviews', 'Reviews', 'star'],
      ['questions', 'Questions', 'message'],
    ],
  },
  {
    label: 'System',
    items: [
      ['reports', 'Reports', 'chart'],
      ['settings', 'Settings', 'settings'],
      ['staff', 'Staff accounts', 'shield'],
      ['log', 'Activity log', 'clock'],
      ['backup', 'Backup & restore', 'database'],
    ],
  },
]

export const ALL_PERMISSIONS = ADMIN_NAV.flatMap((group) =>
  group.items.map(([key]) => key),
)

export const ROLE_PERMISSIONS = {
  admin: [...ALL_PERMISSIONS],
  editor: [
    'dashboard',
    'products',
    'categories',
    'brands',
    'tags',
    'inventory',
    'builder',
    'coupons',
    'offers',
    'media',
  ],
  moderator: ['dashboard', 'orders', 'customers', 'reports'],
}

export const STAFF_ROLES = ['admin', 'editor', 'moderator']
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
  'Refunded',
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
