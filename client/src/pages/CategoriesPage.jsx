import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import { categoryPath, getStoreCategories } from '../data/navigation'
import { useCatalogQuery } from '../hooks/queries/useCatalogQuery'
import { getProductCounts } from '../lib/catalog'

export default function CategoriesPage() {
  const { db } = useCatalogQuery()
  const categories = getStoreCategories(db)
  const counts = getProductCounts(db)

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-primary">
            Shop by category
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight md:text-3xl">
            Find the right gear
          </h1>
        </div>
        <Link
          to="/builder"
          className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-medium transition-colors hover:border-primary hover:text-primary"
        >
          <Icon name="cpu" size={17} />
          Build a PC
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {categories.map((category) => (
          <Link
            key={category.id || category.name}
            to={categoryPath(category.name)}
            className="bt-glass group flex min-w-0 items-center gap-3 rounded-[18px] p-4 transition duration-200 hover:-translate-y-0.5 hover:border-primary/50"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
              <Icon name={category.icon || 'grid'} size={23} />
            </span>
            <span className="min-w-0 flex-1">
              <b className="block truncate text-sm font-semibold">{category.name}</b>
              <small className="text-xs text-muted">
                {counts[category.name] || 0} products
              </small>
            </span>
            <Icon
              name="chevron-right"
              size={17}
              className="shrink-0 text-muted transition-colors group-hover:text-primary"
            />
          </Link>
        ))}
      </div>
    </section>
  )
}
