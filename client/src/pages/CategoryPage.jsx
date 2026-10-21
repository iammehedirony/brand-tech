import { Link, useParams, useSearchParams } from 'react-router-dom'
import PagePlaceholder from '../components/ui/PagePlaceholder'
import ProductExplorer from '../components/catalog/ProductExplorer'
import { findCategory } from '../data/navigation'
import { useCatalogQuery } from '../hooks/queries/useCatalogQuery'
import { getStoreProducts } from '../lib/catalog'

export default function CategoryPage() {
  const { categorySlug } = useParams()
  const [searchParams] = useSearchParams()
  const { db } = useCatalogQuery()
  const category = findCategory(db, categorySlug)
  const products = getStoreProducts(db)
  const initialPart = searchParams.get('part') || ''
  const initialBrand = searchParams.get('brand') || ''

  if (!category) {
    return (
      <PagePlaceholder
        eyebrow="Catalog"
        title="Category not found"
        description="This category does not exist or has not been added yet."
        icon="grid"
      />
    )
  }

  return (
    <div className="bt-catalog">
      <nav className="bt-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to="/categories">Categories</Link>
        <span>/</span>
        <b>{category.name}</b>
      </nav>

      <div className="bt-page-heading">
        <p className="bt-eyebrow">Category</p>
        <h1>{category.name}</h1>
        <p>Browse every in-stock and special-order {category.name.toLowerCase()} product.</p>
      </div>

      <ProductExplorer
        key={`${category.name}|${initialPart}|${initialBrand}`}
        products={products}
        db={db}
        settings={db.settings}
        title={`All ${category.name} products`}
        initialCategory={category.name}
        initialPart={initialPart}
        initialBrand={initialBrand}
        emptyMessage={`No ${category.name.toLowerCase()} products match the selected filters.`}
      />
    </div>
  )
}
