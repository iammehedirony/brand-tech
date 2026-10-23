import { hashPassword } from './commerce'
import {
  ALL_PERMISSIONS,
  MODULE_INFO,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
} from '../data/adminConstants'
export {
  ADMIN_NAV,
  ALL_PERMISSIONS,
  MODULE_INFO,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
} from '../data/adminConstants'

export function moduleLabel(key) {
  return MODULE_INFO[key]?.label || key
}

export function isStaff(user) {
  return Boolean(user && !['customer', 'CUSTOMER'].includes(user.role))
}

export function permissionsFor(user) {
  if (!isStaff(user)) return []
  return [...ALL_PERMISSIONS]
}

export function canAccess(user, section) {
  if (!isStaff(user)) return false
  if (section === 'dashboard') return true
  if (Number(user.id) === 1 || ['admin', 'ADMIN'].includes(user.role)) return true
  return permissionsFor(user).includes(section)
}

export function getInitialSection(user) {
  if (!user) return 'dashboard'
  if (Number(user.id) === 1 || ['admin', 'ADMIN'].includes(user.role)) return 'dashboard'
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

export function sortRows(rows, section) {
  const source = (rows || []).slice()

  if (section === 'orders') {
    return source.sort((first, second) => number(second.id) - number(first.id))
  }

  if (section === 'tags') {
    return source.sort((first, second) =>
      String(first.name || '').localeCompare(String(second.name || '')),
    )
  }

  return source.sort((first, second) => {
    const firstOrder =
      first.sortOrder === undefined
        ? first.order === undefined
          ? number(first.id)
          : number(first.order)
        : number(first.sortOrder)
    const secondOrder =
      second.sortOrder === undefined
        ? second.order === undefined
          ? number(second.id)
          : number(second.order)
        : number(second.sortOrder)
    if (firstOrder !== secondOrder) return firstOrder - secondOrder
    return number(first.id) - number(second.id)
  })
}

function categoryDescendantIds(categories, categoryId) {
  const blocked = new Set([Number(categoryId)])
  let changed = true
  while (changed) {
    changed = false
    for (const category of categories) {
      if (
        category.parentId !== null &&
        category.parentId !== undefined &&
        blocked.has(Number(category.parentId)) &&
        !blocked.has(Number(category.id))
      ) {
        blocked.add(Number(category.id))
        changed = true
      }
    }
  }
  return blocked
}

export function optionNames(rows, key = 'name') {
  return (rows || [])
    .map((row) => (typeof row === 'string' ? row : row?.[key]))
    .filter(Boolean)
}

function baseFields() {
  return [
    { key: 'name', label: 'Name', required: true, placeholder: 'Display name' },
    { key: 'order', label: 'Sort order', type: 'number', defaultValue: 1 },
    { key: 'active', label: 'Visible on the storefront', type: 'checkbox', defaultValue: true },
  ]
}

export function getFields(section, db, record = null) {
  const categoryRows = (db.categories || []).filter(
    (category) => typeof category === 'object' && category,
  )
  const brandRows = (db.brands || []).filter(
    (brand) => typeof brand === 'object' && brand,
  )
  const brands = optionNames(db.brands)
  const tags = optionNames(
    (db.tags || []).filter(
      (tag) =>
        typeof tag === 'object' &&
        tag &&
        (tag.active !== false || tag.name === record?.tag),
    ),
  )

  if (section === 'products') {
    const categoryById = new Map(
      categoryRows.map((category) => [Number(category.id), category]),
    )
    const componentOptions = categoryRows
      .filter(
        (category) =>
          category.parentId !== null && category.parentId !== undefined,
      )
      .map((category) => {
        const parent = categoryById.get(Number(category.parentId))
        return {
          value: category.id,
          label: parent?.name ? `${parent.name} / ${category.name}` : category.name,
        }
      })
    return [
      {
        key: 'name',
        label: 'Product name',
        required: true,
        placeholder: 'e.g. ASUS Dual RTX 4060 8GB',
        wide: true,
      },
      {
        key: 'images',
        label: 'Product images',
        type: 'images',
        required: true,
        requiredMessage: 'At least one product image is required.',
        hint: 'Upload up to 10 images. The first image is used as the main image.',
        wide: true,
      },
      {
        key: 'categoryIds',
        label: 'Categories',
        type: 'multiselect',
        options: categoryRows.map((category) => ({
          value: category.id,
          label: category.parentId ? `- ${category.name}` : category.name,
        })),
        required: true,
        requiredMessage: 'Choose at least one category.',
        hint: 'A product can appear in more than one category.',
        wide: true,
      },
      {
        key: 'primaryCategoryId',
        label: 'Component type',
        type: 'select',
        options: [
          { value: '', label: 'Select a subcategory', disabled: true },
          ...componentOptions,
        ],
        required: true,
        requiredMessage: 'Choose a component type.',
        hint: 'Only subcategories that belong to the selected categories are listed. Choosing one also links the product to this category.',
      },
      {
        key: 'brand',
        label: 'Brand',
        type: 'select',
        options: ['', ...brands],
        hint: 'Only brands connected to the selected categories are listed.',
      },
      { key: 'price', label: 'Selling price (৳)', type: 'number', required: true },
      { key: 'old', label: 'Compare-at price (৳)', type: 'number', defaultValue: 0 },
      { key: 'stock', label: 'Stock quantity', type: 'number', required: true, defaultValue: 10 },
      { key: 'code', label: 'Product code / SKU', placeholder: 'BT-...' },
      { key: 'warranty', label: 'Warranty', placeholder: 'e.g. 3 years' },
      {
        key: 'tag',
        label: 'Product badge',
        type: 'select',
        options: ['', ...tags],
        hint: 'Badges (tags) are managed under Catalog > Tags.',
      },
      { key: 'active', label: 'Live on the storefront', type: 'checkbox', defaultValue: true },
      {
        key: 'flashSale',
        label: 'Show in Flash Sale',
        type: 'checkbox',
        defaultValue: false,
        hint: 'Adds this product to the Flash Sale section on the homepage.',
      },
      {
        key: 'flashSaleEndsAt',
        label: 'Flash sale ends at',
        type: 'datetime-local',
        hint: 'Leave empty to end today at midnight. After this time the product automatically returns to featured products.',
      },
      { key: 'desc', label: 'Description', type: 'textarea', wide: true },
      {
        key: 'features',
        label: 'Key features',
        type: 'textarea',
        hint: 'One feature per line.',
        wide: true,
      },
      {
        key: 'specifications',
        label: 'Specifications',
        type: 'specifications',
        defaultValue: [],
        hint: 'Add grouped specification rows. Empty groups and rows are ignored.',
        wide: true,
      },
    ]
  }

  if (section === 'categories') {
    const blocked = record?.id
      ? categoryDescendantIds(categoryRows, record.id)
      : new Set()
    return [
      { key: 'name', label: 'Category name', required: true },
      {
        key: 'parentId',
        label: 'Parent category',
        type: 'select',
        options: [
          { value: '', label: 'No parent (top level)' },
          ...categoryRows
            .filter((category) => !blocked.has(Number(category.id)))
            .map((category) => ({
              value: category.id,
              label: category.parentId ? `↳ ${category.name}` : category.name,
            })),
        ],
        hint: 'Leave empty to show this category at the top level.',
      },
      {
        key: 'sortOrder',
        label: 'Sort order',
        type: 'number',
        defaultValue: 0,
        hint: 'Lower numbers appear first.',
      },
      {
        key: 'description',
        label: 'Description',
        type: 'textarea',
        wide: true,
      },
      {
        key: 'brandIds',
        label: 'Brands',
        type: 'multiselect',
        options: brandRows.map((brand) => ({
          value: brand.id,
          label: brand.name,
        })),
        hint: 'Choose the brands that belong under this category.',
        wide: true,
      },
      {
        key: 'active',
        label: 'Visible on the storefront',
        type: 'checkbox',
        defaultValue: true,
      },
    ]
  }

  if (section === 'brands') {
    return [
      { key: 'name', label: 'Brand name', required: true },
      { key: 'logo', label: 'Brand logo', type: 'image', wide: true },
      {
        key: 'categoryIds',
        label: 'Categories',
        type: 'multiselect',
        options: categoryRows.map((category) => ({
          value: category.id,
          label: category.parentId ? `↳ ${category.name}` : category.name,
        })),
        hint: 'Choose the categories this brand should appear under.',
        wide: true,
      },
      { key: 'active', label: 'Visible on the storefront', type: 'checkbox', defaultValue: true },
    ]
  }

  if (section === 'tags') {
    return [
      {
        key: 'name',
        label: 'Tag name',
        required: true,
        placeholder: 'e.g. New arrival',
        hint: 'Shown as the badge on product cards.',
      },
      { key: 'active', label: 'Show on the storefront', type: 'checkbox', defaultValue: true },
    ]
  }

  if (section === 'orders') {
    return [
      { key: 'status', label: 'Order status', type: 'select', options: ORDER_STATUSES },
      { key: 'payStatus', label: 'Payment status', type: 'select', options: PAYMENT_STATUSES },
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

  if (section === 'banners') {
    return [
      { key: 'title', label: 'Title', required: true },
      { key: 'link', label: 'Button link', placeholder: 'e.g. /categories or /products' },
      { key: 'logo', label: 'Banner image', type: 'image', wide: true },
      { key: 'order', label: 'Sort order', type: 'number', defaultValue: 1 },
      { key: 'active', label: 'Active', type: 'checkbox', defaultValue: true },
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
    } else if (field.type === 'images' || field.type === 'multiselect') {
      record[field.key] = []
    } else {
      record[field.key] = ''
    }
  })

  if (section === 'products') {
    record.code = ''
    record.desc = ''
    record.features = ''
    record.images = []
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
    } else if (field.type === 'multiselect') {
      record[field.key] = Array.isArray(value)
        ? value.map(Number).filter((item) => Number.isInteger(item) && item > 0)
        : []
    } else if (field.coerce === 'number') {
      record[field.key] = value === '' ? '' : Number(value)
    } else if (typeof value === 'string') {
      record[field.key] = value.trim()
    }
  })

  if (section === 'products' && !record.code) {
    record.code = `BT-${String(record.primaryCategoryId || 'ITEM')
      .slice(0, 3)
      .toUpperCase()}-${Date.now().toString().slice(-5)}`
  }

  return record
}

export function validateRecord(fields, record, isNew) {
  for (const field of fields) {
    if (!field.required) continue
    const value = record[field.key]
    if (
      value === '' ||
      value === null ||
      value === undefined ||
      (Array.isArray(value) && value.length === 0)
    ) {
      return field.requiredMessage || `${field.label} is required.`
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
    <div class="totals"><div><span>Subtotal</span><span>${currency}${Number(order.sub || 0).toLocaleString('en-US')}</span></div><div><span>Delivery</span><span>${currency}${Number(order.delivery || 0).toLocaleString('en-US')}</span></div><div><b>Total</b><b>${currency}${Number(order.total || 0).toLocaleString('en-US')}</b></div></div>
    <div class="foot"><span>Payment: ${escapeHtml(order.pay?.method || '-')} · ${escapeHtml(order.payStatus || '-')}${order.pay?.trx ? ` · Trx ${escapeHtml(order.pay.trx)}` : ''}</span><span>Thank you for shopping with BrandTech.</span></div>
    <script>window.onload=()=>{window.print()}</script>
  </body></html>`)
  popup.document.close()
  return true
}




