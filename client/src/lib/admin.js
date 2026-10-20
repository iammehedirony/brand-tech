import { hashPassword, todayString } from './commerce'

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
    group.items.map(([key, label, icon]) => [key, { key, label, icon, group: group.label }]),
  ),
)

export function moduleLabel(key) {
  return MODULE_INFO[key]?.label || key
}

export function isStaff(user) {
  return Boolean(user && user.role !== 'customer')
}

export function permissionsFor(user) {
  if (!user || user.role === 'customer') return []
  if (Number(user.id) === 1 || user.role === 'admin') return [...ALL_PERMISSIONS]
  if (Array.isArray(user.perms) && user.perms.length) return user.perms
  return ROLE_PERMISSIONS[user.role] || []
}

export function canAccess(user, section) {
  if (!isStaff(user)) return false
  if (section === 'dashboard') return true
  if (Number(user.id) === 1 || user.role === 'admin') return true
  return permissionsFor(user).includes(section)
}

export function getInitialSection(user) {
  if (!user) return 'dashboard'
  if (Number(user.id) === 1 || user.role === 'admin') return 'dashboard'
  return permissionsFor(user)[0] || ''
}

export function money(value, settings) {
  const currency = settings?.currency || '৳'
  return `${currency}${Math.round(Number(value) || 0).toLocaleString('en-US')}`
}

export function number(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

export function nextId(rows) {
  return Math.max(0, ...(rows || []).map((row) => number(row.id))) + 1
}

export function nextOrder(rows) {
  return Math.max(0, ...(rows || []).map((row) => number(row.order))) + 1
}

export function sortRows(rows, section) {
  const source = (rows || []).slice()

  if (section === 'orders' || section === 'log') {
    return source.sort((first, second) => number(second.id) - number(first.id))
  }

  return source.sort((first, second) => {
    const firstOrder = first.order === undefined ? number(first.id) : number(first.order)
    const secondOrder = second.order === undefined ? number(second.id) : number(second.order)
    if (firstOrder !== secondOrder) return firstOrder - secondOrder
    return number(first.id) - number(second.id)
  })
}

export function today() {
  return todayString()
}

export function dateTimeLabel(value) {
  if (!value) return ''

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)

  return date.toLocaleString('en-BD', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function appendLog(db, message, user) {
  const entries = Array.isArray(db.log) ? db.log : []
  return [
    {
      id: nextId(entries),
      message,
      user: user?.name || 'System',
      date: new Date().toISOString(),
    },
    ...entries,
  ].slice(0, 500)
}

export function optionNames(rows, key = 'name') {
  return (rows || [])
    .map((row) => (typeof row === 'string' ? row : row?.[key]))
    .filter(Boolean)
}

export function uniqueOptions(values) {
  return [...new Set(values.filter(Boolean))]
}

function baseFields() {
  return [
    { key: 'name', label: 'Name', required: true, placeholder: 'Display name' },
    { key: 'order', label: 'Sort order', type: 'number', defaultValue: 1 },
    { key: 'active', label: 'Visible on the storefront', type: 'checkbox', defaultValue: true },
  ]
}

export function getFields(section, db) {
  const categories = optionNames(db.categories)
  const brands = optionNames(db.brands)
  const tags = optionNames(db.tags)
  const parts = optionNames(db.builder)
  const products = (db.products || []).map((product) => ({
    value: product.id,
    label: product.name,
  }))
  const productNames = (db.products || []).map((product) => product.name)

  if (section === 'products') {
    return [
      {
        key: 'name',
        label: 'Product name',
        required: true,
        placeholder: 'e.g. ASUS Dual RTX 4060 8GB',
        wide: true,
      },
      {
        key: 'cat',
        label: 'Category',
        type: 'select',
        options: categories,
        required: true,
      },
      { key: 'brand', label: 'Brand', type: 'select', options: ['', ...brands] },
      { key: 'part', label: 'PC Builder part', type: 'select', options: ['', ...parts] },
      { key: 'icon', label: 'Fallback icon', type: 'select', options: ICON_OPTIONS, defaultValue: 'pc' },
      { key: 'price', label: 'Selling price (৳)', type: 'number', required: true },
      { key: 'old', label: 'Compare-at price (৳)', type: 'number', defaultValue: 0 },
      { key: 'stock', label: 'Stock quantity', type: 'number', required: true, defaultValue: 10 },
      { key: 'code', label: 'Product code / SKU', placeholder: 'BT-...' },
      { key: 'warranty', label: 'Warranty', placeholder: 'e.g. 3 years' },
      { key: 'tag', label: 'Badge', type: 'select', options: ['', ...tags] },
      { key: 'active', label: 'Live on the storefront', type: 'checkbox', defaultValue: true },
      { key: 'desc', label: 'Description', type: 'textarea', wide: true },
      {
        key: 'features',
        label: 'Key features',
        type: 'textarea',
        hint: 'One feature per line.',
        wide: true,
      },
      {
        key: 'specs',
        label: 'Specifications',
        type: 'textarea',
        hint: 'Use "## Group" for headings and "Key: value" for rows.',
        wide: true,
        advanced: true,
      },
      { key: 'images', label: 'Product images', type: 'images', advanced: true, wide: true },
      {
        key: 'socket',
        label: 'Compatibility: socket',
        placeholder: 'e.g. AM5, LGA1700',
        advanced: true,
      },
      { key: 'ddr', label: 'Compatibility: memory', placeholder: 'e.g. DDR5', advanced: true },
      { key: 'watt', label: 'Power draw (watts)', type: 'number', advanced: true },
      { key: 'form', label: 'Form factor', placeholder: 'e.g. ATX, mATX', advanced: true },
      { key: 'igpu', label: 'Has integrated graphics', type: 'checkbox', advanced: true },
      { key: 'perf', label: 'Performance score', type: 'number', advanced: true },
      { key: 'flash', label: 'Include in flash sale', type: 'checkbox', advanced: true },
      { key: 'flashPrice', label: 'Flash sale price (৳)', type: 'number', advanced: true },
      { key: 'seoTitle', label: 'SEO title', advanced: true, wide: true },
      { key: 'seoDesc', label: 'SEO description', type: 'textarea', advanced: true, wide: true },
    ]
  }

  if (section === 'categories') {
    return [
      { key: 'name', label: 'Category name', required: true },
      { key: 'icon', label: 'Icon', type: 'select', options: ICON_OPTIONS, defaultValue: 'pc' },
    ]
  }

  if (section === 'brands') {
    return [
      { key: 'name', label: 'Brand name', required: true },
      { key: 'logo', label: 'Brand logo', type: 'image', wide: true },
      { key: 'order', label: 'Sort order', type: 'number', defaultValue: 1 },
    ]
  }

  if (section === 'tags') {
    return [{ key: 'name', label: 'Tag name', required: true }]
  }

  if (section === 'builder') {
    return [
      { key: 'name', label: 'Step name', required: true },
      { key: 'icon', label: 'Step icon', type: 'select', options: ICON_OPTIONS, defaultValue: 'cpu' },
      { key: 'max', label: 'Maximum selections', type: 'number', defaultValue: 1 },
    ]
  }

  if (section === 'coupons') {
    return [
      { key: 'code', label: 'Coupon code', required: true, placeholder: 'SAVE10' },
      { key: 'percent', label: 'Discount (%)', type: 'number', required: true, defaultValue: 10 },
      { key: 'active', label: 'Active', type: 'checkbox', defaultValue: true },
    ]
  }

  if (section === 'offers') {
    return [
      { key: 'name', label: 'Offer title', required: true },
      { key: 'cat', label: 'Category', type: 'select', options: ['', ...categories] },
      { key: 'brand', label: 'Brand', type: 'select', options: ['', ...brands] },
      { key: 'price', label: 'Offer price (৳)', type: 'number', required: true },
      { key: 'old', label: 'Regular price (৳)', type: 'number', defaultValue: 0 },
      { key: 'stock', label: 'Available stock', type: 'number', defaultValue: 1 },
      { key: 'tag', label: 'Badge', type: 'select', options: ['', ...tags] },
      { key: 'logo', label: 'Offer image', type: 'image', wide: true },
      { key: 'start', label: 'Starts', type: 'date' },
      { key: 'end', label: 'Ends', type: 'date' },
      { key: 'desc', label: 'Short description', type: 'textarea', wide: true },
      { key: 'active', label: 'Active', type: 'checkbox', defaultValue: true },
    ]
  }

  if (section === 'orders') {
    return [
      { key: 'status', label: 'Order status', type: 'select', options: ORDER_STATUSES },
      { key: 'payStatus', label: 'Payment status', type: 'select', options: PAYMENT_STATUSES },
      { key: 'courier', label: 'Courier', placeholder: 'e.g. Pathao, Steadfast' },
      { key: 'tracking', label: 'Tracking number' },
      { key: 'note', label: 'Internal / customer note', type: 'textarea', wide: true },
    ]
  }

  if (section === 'customers') {
    return [
      { key: 'name', label: 'Full name', required: true },
      { key: 'email', label: 'Email', type: 'email', required: true },
      { key: 'phone', label: 'Phone' },
      {
        key: 'password',
        label: 'Password',
        type: 'password',
        virtual: true,
        hint: 'Leave blank to keep the current password.',
      },
      { key: 'active', label: 'Account active', type: 'checkbox', defaultValue: true },
    ]
  }

  if (section === 'staff') {
    return [
      { key: 'name', label: 'Full name', required: true },
      { key: 'email', label: 'Email', type: 'email', required: true },
      { key: 'phone', label: 'Phone' },
      {
        key: 'password',
        label: 'Password',
        type: 'password',
        virtual: true,
        hint: 'Leave blank to keep the current password.',
      },
      { key: 'role', label: 'Role', type: 'select', options: STAFF_ROLES, defaultValue: 'editor' },
      { key: 'active', label: 'Account active', type: 'checkbox', defaultValue: true },
      { key: 'perms', label: 'Module access', type: 'permissions', wide: true },
    ]
  }

  if (section === 'promos') {
    return [
      { key: 'title', label: 'Title', required: true },
      { key: 'tag', label: 'Tag', placeholder: 'e.g. NEW' },
      { key: 'text', label: 'Text', type: 'textarea', wide: true },
      { key: 'btn', label: 'Button label' },
      { key: 'link', label: 'Button link', placeholder: 'e.g. Offers or /c/components' },
      { key: 'kind', label: 'Card size', type: 'select', options: ['side', 'wide', 'tall'], defaultValue: 'side' },
      { key: 'bg', label: 'Background', type: 'select', options: ['orange', 'blue', 'dark', 'green', 'pink'], defaultValue: 'orange' },
      { key: 'logo', label: 'Card image', type: 'image', wide: true },
      { key: 'badge', label: 'Badge' },
      { key: 'start', label: 'Starts', type: 'date' },
      { key: 'end', label: 'Ends', type: 'date' },
      { key: 'full', label: 'Full width', type: 'checkbox' },
      { key: 'order', label: 'Sort order', type: 'number', defaultValue: 1 },
      { key: 'active', label: 'Active', type: 'checkbox', defaultValue: true },
    ]
  }

  if (section === 'heroes') {
    return [
      { key: 'title', label: 'Headline', required: true, wide: true },
      { key: 'text', label: 'Supporting text', type: 'textarea', wide: true },
      { key: 'tag', label: 'Eyebrow / tag' },
      { key: 'btn', label: 'Button label' },
      { key: 'link', label: 'Button link' },
      { key: 'logo', label: 'Hero image', type: 'image', wide: true },
      { key: 'align', label: 'Text alignment', type: 'select', options: ['left', 'center', 'right'], defaultValue: 'left' },
      { key: 'order', label: 'Sort order', type: 'number', defaultValue: 1 },
      { key: 'active', label: 'Active', type: 'checkbox', defaultValue: true },
    ]
  }

  if (section === 'banners') {
    return [
      { key: 'title', label: 'Title', required: true },
      { key: 'text', label: 'Text', type: 'textarea', wide: true },
      { key: 'btn', label: 'Button label' },
      { key: 'link', label: 'Button link', placeholder: 'e.g. Offers or PC Builder' },
      { key: 'logo', label: 'Banner image', type: 'image', wide: true },
      { key: 'order', label: 'Sort order', type: 'number', defaultValue: 1 },
      { key: 'active', label: 'Active', type: 'checkbox', defaultValue: true },
    ]
  }

  if (section === 'sections') {
    return [
      { key: 'title', label: 'Section title', required: true },
      {
        key: 'type',
        label: 'Source',
        type: 'select',
        options: ['Category', 'Brand', 'Tag', 'Featured', 'Newest', 'Offers'],
        defaultValue: 'Category',
      },
      {
        key: 'value',
        label: 'Source value',
        type: 'select',
        options: ['', ...uniqueOptions([...categories, ...brands, ...tags])],
      },
      { key: 'count', label: 'Products to show', type: 'number', defaultValue: 4 },
      { key: 'order', label: 'Sort order', type: 'number', defaultValue: 1 },
      { key: 'active', label: 'Active', type: 'checkbox', defaultValue: true },
    ]
  }

  if (section === 'pages') {
    return [
      { key: 'key', label: 'Page key', required: true, placeholder: 'return' },
      { key: 'title', label: 'Page title', required: true },
      { key: 'body', label: 'Content', type: 'textarea', rows: 14, wide: true },
    ]
  }

  if (section === 'faqs') {
    return [
      { key: 'q', label: 'Question', required: true, wide: true },
      { key: 'a', label: 'Answer', type: 'textarea', required: true, wide: true },
      { key: 'order', label: 'Sort order', type: 'number', defaultValue: 1 },
      { key: 'active', label: 'Active', type: 'checkbox', defaultValue: true },
    ]
  }

  if (section === 'testimonials') {
    return [
      { key: 'name', label: 'Customer name', required: true },
      { key: 'role', label: 'Role / location' },
      { key: 'text', label: 'Testimonial', type: 'textarea', required: true, wide: true },
      { key: 'rating', label: 'Rating (1-5)', type: 'number', defaultValue: 5 },
      { key: 'logo', label: 'Photo', type: 'image' },
      { key: 'order', label: 'Sort order', type: 'number', defaultValue: 1 },
      { key: 'active', label: 'Active', type: 'checkbox', defaultValue: true },
    ]
  }

  if (section === 'showrooms') {
    return [
      { key: 'name', label: 'Showroom name', required: true },
      { key: 'address', label: 'Address', type: 'textarea', required: true, wide: true },
      { key: 'phone', label: 'Phone' },
      { key: 'hours', label: 'Opening hours' },
      { key: 'map', label: 'Google Maps link', wide: true },
      { key: 'active', label: 'Active', type: 'checkbox', defaultValue: true },
    ]
  }

  if (section === 'gallery') {
    return [
      { key: 'title', label: 'Caption / title', required: true },
      { key: 'logo', label: 'Image', type: 'image', required: true, wide: true },
      { key: 'link', label: 'Link' },
      { key: 'order', label: 'Sort order', type: 'number', defaultValue: 1 },
      { key: 'active', label: 'Active', type: 'checkbox', defaultValue: true },
    ]
  }

  if (section === 'purchases') {
    return [
      { key: 'date', label: 'Purchase date', type: 'date', defaultValue: today() },
      { key: 'supplier', label: 'Supplier', type: 'select', options: ['', ...optionNames(db.suppliers)] },
      { key: 'product', label: 'Product', type: 'select', options: ['', ...productNames] },
      { key: 'qty', label: 'Quantity', type: 'number', required: true, defaultValue: 1 },
      { key: 'cost', label: 'Unit cost (৳)', type: 'number', required: true },
      { key: 'note', label: 'Note', type: 'textarea', wide: true },
    ]
  }

  if (section === 'suppliers') {
    return [
      { key: 'name', label: 'Supplier name', required: true },
      { key: 'phone', label: 'Phone' },
      { key: 'email', label: 'Email', type: 'email' },
      { key: 'address', label: 'Address', type: 'textarea', wide: true },
      { key: 'note', label: 'Note', type: 'textarea', wide: true },
    ]
  }

  if (section === 'serials') {
    return [
      { key: 'serial', label: 'Serial number', required: true },
      { key: 'pid', label: 'Product', type: 'select', options: products, coerce: 'number' },
      { key: 'customer', label: 'Customer name' },
      { key: 'date', label: 'Sale date', type: 'date', defaultValue: today() },
      { key: 'months', label: 'Warranty months', type: 'number', defaultValue: 12 },
    ]
  }

  if (section === 'reviews') {
    return [
      { key: 'pid', label: 'Product', type: 'select', options: products, coerce: 'number' },
      { key: 'user', label: 'Customer name', required: true },
      { key: 'rating', label: 'Rating (1-5)', type: 'number', defaultValue: 5 },
      { key: 'text', label: 'Review', type: 'textarea', required: true, wide: true },
      { key: 'date', label: 'Date', type: 'date', defaultValue: today() },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: ['Published', 'Pending', 'Hidden'],
        defaultValue: 'Published',
      },
    ]
  }

  if (section === 'questions') {
    return [
      { key: 'pid', label: 'Product', type: 'select', options: products, coerce: 'number' },
      { key: 'user', label: 'Customer name', required: true },
      { key: 'q', label: 'Question', type: 'textarea', required: true, wide: true },
      { key: 'answer', label: 'Answer', type: 'textarea', wide: true },
      { key: 'date', label: 'Date', type: 'date', defaultValue: today() },
    ]
  }

  return baseFields()
}

export function defaultsFor(section, db) {
  const fields = getFields(section, db)
  const record = { id: '' }

  fields.forEach((field) => {
    if (field.virtual || field.type === 'permissions') return
    if (field.defaultValue !== undefined) {
      record[field.key] = field.defaultValue
    } else if (field.type === 'checkbox') {
      record[field.key] = false
    } else if (field.type === 'images') {
      record[field.key] = []
    } else {
      record[field.key] = ''
    }
  })

  if (section === 'products') {
    record.code = ''
    record.specs = ''
    record.desc = ''
    record.features = ''
    record.images = []
    record.active = true
  }

  if (section === 'staff') {
    record.role = 'editor'
    record.perms = [...ROLE_PERMISSIONS.editor]
    record.active = true
  }

  return record
}

export function cleanRecord(section, fields, raw) {
  const record = { ...raw }
  fields.forEach((field) => {
    if (field.virtual || field.type === 'permissions') {
      delete record[field.key]
      return
    }
    const value = record[field.key]
    if (field.type === 'number') {
      record[field.key] = value === '' || value === null ? 0 : Number(value)
    } else if (field.type === 'checkbox') {
      record[field.key] = Boolean(value)
    } else if (field.type === 'images') {
      record[field.key] = Array.isArray(value) ? value.filter(Boolean) : []
    } else if (field.coerce === 'number') {
      record[field.key] = value === '' ? '' : Number(value)
    } else if (typeof value === 'string') {
      record[field.key] = value.trim()
    }
  })

  if (section === 'coupons') record.code = String(record.code || '').toUpperCase()
  if (section === 'products' && !record.code) {
    record.code = `BT-${String(record.cat || 'ITEM').slice(0, 3).toUpperCase()}-${Date.now()
      .toString()
      .slice(-5)}`
  }

  return record
}

export function validateRecord(fields, record, isNew) {
  for (const field of fields) {
    if (!field.required) continue
    const value = record[field.key]
    if (value === '' || value === null || value === undefined) {
      return `${field.label} is required.`
    }
  }

  if (fields.some((field) => field.key === 'password') && isNew && !record.password) {
    return 'Password is required for a new account.'
  }

  if (record.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.email)) {
    return 'Enter a valid email address.'
  }

  return ''
}

export async function prepareUserRecord(record, existing) {
  const next = { ...record, role: record.role || 'customer' }
  if (record.password) {
    next.passwordHash = await hashPassword(record.password)
  } else if (existing?.passwordHash) {
    next.passwordHash = existing.passwordHash
  }
  delete next.password
  return next
}

export async function imageToDataUrl(file, maxSize = 1200, quality = 0.84) {
  const source = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = reject
    reader.onload = () => resolve(String(reader.result || ''))
    reader.readAsDataURL(file)
  })

  if (file.type === 'image/svg+xml') return source

  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onerror = reject
    image.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(image.width, image.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(image.width * scale))
      canvas.height = Math.max(1, Math.round(image.height * scale))
      const context = canvas.getContext('2d')
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      resolve(canvas.toDataURL('image/webp', quality))
    }
    image.src = source
  })
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
    return map[character]
  })
}

export function printInvoice(order, settings) {
  const currency = settings?.currency || '৳'
  const ship = order.ship || {}
  const rows = (order.items || [])
    .map(
      (item, index) =>
        `<tr><td>${index + 1}</td><td>${escapeHtml(item.name)}</td><td>${Number(item.quantity) || 1}</td><td>${currency}${Number(item.price || 0).toLocaleString('en-US')}</td><td>${currency}${(Number(item.price || 0) * Number(item.quantity || 1)).toLocaleString('en-US')}</td></tr>`,
    )
    .join('')
  const popup = window.open('', '_blank', 'width=820,height=920')
  if (!popup) return false
  popup.document.write(`<!doctype html><html><head><title>Invoice #${escapeHtml(order.id)}</title><style>
    *{box-sizing:border-box}body{font-family:Inter,Arial,sans-serif;color:#17171d;margin:0;padding:40px;font-size:13px}
    .top{display:flex;justify-content:space-between;gap:24px;border-bottom:2px solid #ff6a00;padding-bottom:18px}
    h1{margin:0;font-size:26px}.muted{color:#70717c}.right{text-align:right}
    .grid{display:grid;grid-template-columns:1fr 1fr;gap:26px;margin:24px 0}
    h3{margin:0 0 8px;font-size:11px;text-transform:uppercase;letter-spacing:.1em;color:#70717c}
    table{width:100%;border-collapse:collapse;margin-top:8px}th,td{padding:9px;border-bottom:1px solid #e5e6eb;text-align:left}th{font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:#70717c}
    .totals{margin-left:auto;width:260px;margin-top:16px}.totals div{display:flex;justify-content:space-between;padding:5px 0}.totals b{font-size:17px;color:#ff6a00}
    .foot{margin-top:36px;border-top:1px solid #e5e6eb;padding-top:14px;color:#70717c;font-size:11px;display:flex;justify-content:space-between;gap:20px}
    @media print{body{padding:20px}a{display:none}}
  </style></head><body>
    <div class="top"><div><h1>BrandTech</h1><div class="muted">Computers, components and gaming gear</div></div><div class="right"><b>INVOICE #${escapeHtml(order.id)}</b><div class="muted">${escapeHtml(order.date)}</div></div></div>
    <div class="grid"><div><h3>Customer</h3><b>${escapeHtml(ship.name || order.customer)}</b><div class="muted">${escapeHtml(order.email)}</div><div class="muted">${escapeHtml(ship.phone || '')}</div></div><div><h3>Ship to</h3>${escapeHtml(ship.address || '')}<div class="muted">${escapeHtml([ship.area, ship.upazila, ship.district, ship.division].filter(Boolean).join(', '))}</div></div></div>
    <table><thead><tr><th>#</th><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="totals"><div><span>Subtotal</span><span>${currency}${Number(order.sub || 0).toLocaleString('en-US')}</span></div><div><span>Discount</span><span>${currency}${Number(order.disc || 0).toLocaleString('en-US')}</span></div><div><span>Delivery</span><span>${currency}${Number(order.delivery || 0).toLocaleString('en-US')}</span></div><div><b>Total</b><b>${currency}${Number(order.total || 0).toLocaleString('en-US')}</b></div></div>
    <div class="foot"><span>Payment: ${escapeHtml(order.pay?.method || '-')} · ${escapeHtml(order.payStatus || '-')}${order.pay?.trx ? ` · Trx ${escapeHtml(order.pay.trx)}` : ''}</span><span>Thank you for shopping with BrandTech.</span></div>
    <script>window.onload=()=>{window.print()}</script>
  </body></html>`)
  popup.document.close()
  return true
}

export function downloadJson(filename, value) {
  const blob = new Blob([JSON.stringify(value, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export function downloadCsv(filename, rows) {
  const escape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`
  const csv = rows.map((row) => row.map(escape).join(',')).join('\r\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}
