import {
  PRODUCT_DEFAULTS,
  SEED_BANNERS,
  SEED_BRANDS,
  SEED_BUILDER,
  SEED_CATEGORIES,
  SEED_FAQS,
  SEED_PAGES,
  SEED_PRODUCTS,
  SEED_PROMOS,
  SEED_QUESTIONS,
  SEED_REVIEWS,
  SEED_SECTIONS,
  SEED_SETTINGS,
  SEED_SHOWROOMS,
  SEED_TAGS,
} from './catalogSeed'
import { SEED_COUPONS, SEED_ORDERS, SEED_USERS } from './commerceSeed'

export const DB_SCHEMA_VERSION = 4

export const DB_COLLECTIONS = [
  'showrooms',
  'serials',
  'banners',
  'sections',
  'suppliers',
  'purchases',
  'log',
  'builds',
  'media',
  'alerts',
  'faqs',
  'testimonials',
  'pages',
  'gallery',
  'promos',
  'heroes',
  'offers',
  'categories',
  'brands',
  'tags',
  'builder',
  'products',
  'users',
  'orders',
  'coupons',
  'reviews',
  'questions',
]

const COMMERCE_COLLECTIONS = ['users', 'orders', 'coupons']

const SEED_COLLECTIONS = {
  banners: SEED_BANNERS,
  brands: SEED_BRANDS,
  builder: SEED_BUILDER,
  categories: SEED_CATEGORIES,
  coupons: SEED_COUPONS,
  faqs: SEED_FAQS,
  orders: SEED_ORDERS,
  pages: SEED_PAGES,
  products: SEED_PRODUCTS,
  promos: SEED_PROMOS,
  questions: SEED_QUESTIONS,
  reviews: SEED_REVIEWS,
  sections: SEED_SECTIONS,
  showrooms: SEED_SHOWROOMS,
  tags: SEED_TAGS,
  users: SEED_USERS,
}

export const DEFAULT_SETTINGS = Object.freeze({
  ...SEED_SETTINGS,
  flashEnd: '',
})

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function createFlashEnd() {
  const date = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
  const pad = (value) => String(value).padStart(2, '0')

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function createEmptyDb() {
  const db = {
    schemaVersion: DB_SCHEMA_VERSION,
    settings: {
      ...DEFAULT_SETTINGS,
      flashEnd: createFlashEnd(),
    },
  }

  DB_COLLECTIONS.forEach((collection) => {
    db[collection] = clone(SEED_COLLECTIONS[collection] || [])
  })

  return db
}

export function normalizeDb(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return createEmptyDb()
  }

  const seedDb = createEmptyDb()
  const previousVersion = Number(value.schemaVersion) || 0
  const migrating = previousVersion < DB_SCHEMA_VERSION
  const seedingCatalog = previousVersion < 3
  const existingSettings = value.settings || {}

  const db = {
    ...value,
    settings: {
      ...DEFAULT_SETTINGS,
      ...(migrating ? seedDb.settings : {}),
      ...existingSettings,
    },
  }

  if (migrating && !existingSettings.flashEnd) {
    db.settings.flashEnd = seedDb.settings.flashEnd
  }

  if (migrating && typeof db.settings.notice === 'string') {
    db.settings.notice = db.settings.notice.replace(/\?(\d)/g, '৳$1')
  }

  DB_COLLECTIONS.forEach((collection) => {
    if (!Array.isArray(db[collection])) {
      db[collection] = clone(SEED_COLLECTIONS[collection] || [])
      return
    }

    const shouldSeed =
      seedingCatalog || COMMERCE_COLLECTIONS.includes(collection)

    if (migrating && shouldSeed && db[collection].length === 0) {
      db[collection] = clone(SEED_COLLECTIONS[collection] || [])
    }
  })

  if (Array.isArray(db.products)) {
    const compatibilityKeys = [
      'perf',
      'height',
      'maxCooler',
      'length',
      'maxGpu',
      'power',
      'conn',
      'm2',
      'sata',
      'iface',
      'dimm',
    ]
    const seedProducts = new Map(
      SEED_PRODUCTS.map((item) => [Number(item.id), item]),
    )

    db.products = db.products.map((item) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        return item
      }

      const seeded = seedProducts.get(Number(item.id))
      const compatibility = {}

      if (seeded) {
        compatibilityKeys.forEach((key) => {
          if (item[key] === undefined && seeded[key] !== undefined) {
            compatibility[key] = seeded[key]
          }
        })
      }

      return { ...PRODUCT_DEFAULTS, ...compatibility, ...item }
    })
  }

  db.schemaVersion = DB_SCHEMA_VERSION

  return db
}
