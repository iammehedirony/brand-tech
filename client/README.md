# BrandTech client

This client is a UI-only static demo. Catalog, account, order, and admin
screens read from the read-only fixtures in `src/data/mockData.js`. Cart,
wishlist, compare, theme, and demo sign-in state exist only for the current
React session; the app does not use `localStorage`, `sessionStorage`, or a
browser-side database.

`useDb` and `useCommerce` remain the data-access boundaries for the UI. Replace
their fixture-backed implementations with API calls when the real backend is
available.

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
