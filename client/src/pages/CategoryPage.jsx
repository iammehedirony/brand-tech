import { Link, useParams, useSearchParams } from 'react-router-dom'
import PagePlaceholder from '../components/ui/PagePlaceholder'
import ProductExplorer from '../components/catalog/ProductExplorer'
import { useCategoryQuery } from '../hooks/queries/useCatalogResources'
import { subcategoriesForCategory } from '../data/productTaxonomy'

export default function CategoryPage() {
  const { categorySlug } = useParams()
  const [searchParams] = useSearchParams()
  const categoryQuery = useCategoryQuery(categorySlug)
  const category = categoryQuery.data
  const products = category?.products || []
  const initialPart = searchParams.get('part') || ''
  const initialBrand = searchParams.get('brand') || ''

  if (categoryQuery.isLoading) {
    return <div className="bt-empty-state" aria-live="polite">Loading category...</div>
  }

  if (categoryQuery.error || !category) {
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
        db={{ categories: [category], brands: [], settings: {} }}
        settings={{}}
        title={`All ${category.name} products`}
        initialCategory="All"
        initialPart={initialPart}
        initialBrand={initialBrand}
        partOptions={subcategoriesForCategory(category)}
        emptyMessage={`No ${category.name.toLowerCase()} products match the selected filters.`}
      />
    </div>
  )
}
