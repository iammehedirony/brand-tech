import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import { categoryPath, categoryTree } from '../data/navigation'
import { productCategoryNames } from '../lib/catalog'
import { useCategoriesQuery, useProductsQuery } from '../hooks/queries/useCatalogResources'

export default function CategoriesPage() {
  const categoriesQuery = useCategoriesQuery()
  const productsQuery = useProductsQuery({ page: 1, limit: 100 })
  const categories = categoriesQuery.data || []
  const products = productsQuery.data?.products || []
  const counts = products.reduce((result, product) => {
    for (const name of productCategoryNames(product)) {
      result[name] = (result[name] || 0) + 1
    }
    return result
  }, {})
  const tree = categoryTree(categories)

  function productCount(category) {
    return category._count?.products ?? counts[category.name] ?? 0
  }

  if (categoriesQuery.isLoading || productsQuery.isLoading) {
    return <div className="bt-empty-state" aria-live="polite">Loading categories...</div>
  }
  if (categoriesQuery.error || productsQuery.error) {
    return <div className="bt-empty-state" role="alert">Could not load categories.</div>
  }

  return (
    <section>
      <div className="mb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-primary">
          Shop by category
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight md:text-3xl">
          Find the right gear
        </h1>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {tree.map((category) => (
          <div
            key={category.id || category.name}
            className="bt-glass group min-w-0 rounded-[18px] p-4 transition duration-200 hover:border-primary/50"
          >
            <Link
              to={categoryPath(category)}
              className="flex min-w-0 items-center gap-3"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
                <Icon name="grid" size={23} />
              </span>
              <span className="min-w-0 flex-1">
                <b className="block truncate text-sm font-semibold">{category.name}</b>
                <small className="text-xs text-muted">
                  {productCount(category)} products
                </small>
              </span>
              <Icon
                name="chevron-right"
                size={17}
                className="shrink-0 text-muted transition-colors group-hover:text-primary"
              />
            </Link>

            {category.children?.length ? (
              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/[0.08] pt-3">
                {category.children.map((child) => (
                  <Link
                    key={child.id}
                    to={categoryPath(child)}
                    className="rounded bg-white/[0.06] px-2 py-1 text-[11px] text-muted transition-colors hover:bg-primary/15 hover:text-primary"
                  >
                    {child.name}
                    <span className="ml-1 opacity-60">
                      {productCount(child)}
                    </span>
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  )
}
