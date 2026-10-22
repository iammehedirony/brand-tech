import { Link, useParams, useSearchParams } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import PagePlaceholder from '../components/ui/PagePlaceholder'
import ProductExplorer from '../components/catalog/ProductExplorer'
import { useCategoryQuery } from '../hooks/queries/useCatalogResources'
import { useCatalogQuery } from '../hooks/queries/useCatalogQuery'
import { categoryPath } from '../data/navigation'
import { partOptionsForSubcategories } from '../data/productTaxonomy'

export default function CategoryPage() {
  const { categorySlug } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const { db: catalogDb } = useCatalogQuery()
  const categoryQuery = useCategoryQuery(categorySlug)
  const category = categoryQuery.data
  const products = category?.products || []
  const initialPart = searchParams.get('part') || ''
  const initialBrand = searchParams.get('brand') || ''

  function syncCategoryParams(filters) {
    const next = new URLSearchParams(searchParams)
    if (filters.brand) next.set('brand', filters.brand)
    else next.delete('brand')
    if (filters.part) next.set('part', filters.part)
    else next.delete('part')
    setSearchParams(next, { replace: true })
  }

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
        {category.parent ? (
          <>
            <Link to={categoryPath(category.parent)}>{category.parent.name}</Link>
            <span>/</span>
          </>
        ) : null}
        <b>{category.name}</b>
      </nav>

      <div className="bt-page-heading">
        <p className="bt-eyebrow">Category</p>
        <h1>{category.name}</h1>
        <p>Browse every in-stock and special-order {category.name.toLowerCase()} product.</p>
      </div>

      {category.children?.length ? (
        <div className="bt-category-grid bt-category-grid-sub">
          {category.children.map((child) => (
            <Link
              key={child.id}
              to={categoryPath(child)}
              className="bt-category-tile"
            >
              <Icon name="grid" size={22} />
              <span>{child.name}</span>
            </Link>
          ))}
        </div>
      ) : null}

      {category.brands?.length ? (
        <div className="bt-category-brands">
          <span>Brands in this category</span>
          {category.brands.map((brand) => (
            <Link
              key={brand.id}
              to={`${categoryPath(category)}?brand=${encodeURIComponent(brand.name)}`}
              className="bt-chip"
            >
              {brand.name}
            </Link>
          ))}
        </div>
      ) : null}

      <ProductExplorer
        products={products}
        db={{
          categories: [category],
          brands: catalogDb.brands,
          settings: catalogDb.settings,
        }}
        settings={catalogDb.settings}
        title={`All ${category.name} products`}
        initialCategory="All"
        initialPart={initialPart}
        initialBrand={initialBrand}
        syncKey={`${initialPart}|${initialBrand}`}
        partOptions={partOptionsForSubcategories(category.children, products)}
        onFiltersChange={syncCategoryParams}
        emptyMessage={`No ${category.name.toLowerCase()} products match the selected filters.`}
      />
    </div>
  )
}
