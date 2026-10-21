export const queryKeys = {
  auth: {
    currentUser: ['auth', 'current-user'],
  },
  user: {
    profile: ['user', 'profile'],
    addresses: ['user', 'addresses'],
  },
  catalog: {
    snapshot: ['catalog', 'snapshot'],
  },
  categories: {
    all: ['categories'],
    detail: (slug) => ['categories', 'detail', slug],
  },
  brands: {
    all: ['brands'],
    detail: (slug) => ['brands', 'detail', slug],
  },
  products: {
    all: ['products'],
    list: (filters = {}) => ['products', 'list', filters],
    detail: (id) => ['products', 'detail', id],
  },
  cms: {
    home: ['cms', 'home'],
    banners: ['cms', 'banners'],
    faqs: ['cms', 'faqs'],
    showrooms: ['cms', 'showrooms'],
    page: (slug) => ['cms', 'page', slug],
  },
  commerce: {
    cart: ['commerce', 'cart'],
    wishlist: ['commerce', 'wishlist'],
    compare: ['commerce', 'compare'],
  },
  orders: {
    all: ['orders'],
    detail: (id) => ['orders', 'detail', id],
    preview: (items, couponCode = '') => ['orders', 'preview', items, couponCode],
  },
  builder: {
    parts: (partType = 'all') => ['builder', 'parts', partType],
    builds: ['builder', 'builds'],
    detail: (id) => ['builder', 'build', id],
  },
  feedback: {
    reviews: (productId) => ['feedback', 'reviews', productId],
    questions: (productId) => ['feedback', 'questions', productId],
  },
  pricing: {
    offers: ['pricing', 'offers'],
    preview: (items, couponCode = '') => ['pricing', 'preview', items, couponCode],
  },
  admin: {
    summary: ['admin', 'summary'],
    products: ['admin', 'products'],
    orders: ['admin', 'orders'],
    order: (id) => ['admin', 'orders', id],
    usersRoot: ['admin', 'users'],
    users: (filters = {}) => ['admin', 'users', filters],
    report: (type, filters = {}) => ['admin', 'reports', type, filters],
  },
}
