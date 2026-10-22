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
  commerce: {
    cart: ['commerce', 'cart'],
    wishlist: ['commerce', 'wishlist'],
  },
  orders: {
    all: ['orders'],
    detail: (id) => ['orders', 'detail', id],
  },
  admin: {
    products: ['admin', 'products'],
    tags: ['admin', 'tags'],
    orders: ['admin', 'orders'],
    order: (id) => ['admin', 'orders', id],
    usersRoot: ['admin', 'users'],
    users: (filters = {}) => ['admin', 'users', filters],
  },
}
