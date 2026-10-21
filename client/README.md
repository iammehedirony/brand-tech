# BrandTech client

The client is a React storefront backed by the BrandTech API. Axios services in
`src/lib/services` are the API boundary, TanStack Query owns server state, and
Zustand is reserved for transient UI and guest-cart state. Auth access and
refresh tokens are stored in browser local storage by the auth mutation layer.

Phase 1 currently provides session bootstrap, token refresh, protected checkout
navigation, admin session gating, profile/password mutations, and address CRUD
queries. Catalog, commerce, checkout pricing, orders, builder, feedback and
admin CRUD integration continue in the remaining roadmap phases.

## Development

```bash
npm install
npm run dev
```

## Validation

```bash
npm run lint
npm run build
```
