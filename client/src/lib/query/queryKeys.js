export const queryKeys = {
  auth: {
    currentUser: ['auth', 'current-user'],
  },
  catalog: {
    snapshot: ['catalog', 'snapshot'],
  },
  categories: {
    all: ['categories'],
    detail: (slug) => ['categories', 'detail', slug],
  },
  products: {
    all: ['products'],
    list: (filters = {}) => ['products', 'list', filters],
    detail: (id) => ['products', 'detail', id],
  },
}
