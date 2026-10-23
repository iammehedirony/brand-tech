import { useCatalogQuery } from '../hooks/queries/useCatalogQuery'
import { getStoreProducts } from '../lib/catalog'
import { getStoreCategories } from '../data/navigation'
import { getApiErrorMessage } from '../lib/apiError'
import ProductExplorer from '../components/catalog/ProductExplorer'
import BrandMarquee from '../components/home/BrandMarquee'
import CategoryStrip from '../components/home/CategoryStrip'
import FlashSale from '../components/home/FlashSale'
import HeroCarousel from '../components/home/HeroCarousel'
import PerksStrip from '../components/home/PerksStrip'

export default function HomePage() {
  const { db, isLoading, error } = useCatalogQuery()

  const products = getStoreProducts(db)
  const flashProducts = products.filter((product) => product.flashSale === true)
  const featuredProducts = products.filter(
    (product) => product.flashSale !== true,
  )
  const categories = getStoreCategories(db)
  const banners = (Array.isArray(db.banners) ? db.banners : [])
    .filter((banner) => banner.active !== false)
    .slice()
    .sort((first, second) => Number(first.order) - Number(second.order))
  const brands = (Array.isArray(db.brands) ? db.brands : [])
    .filter((brand) => brand.active !== false)

  const pageErrorMessage = getApiErrorMessage(
    error,
    'We could not load the store.',
  )

  return (
    <div className="bt-catalog bt-home">
      <HeroCarousel banners={banners} isLoading={isLoading} error={error} />
      <PerksStrip />

      {isLoading ? (
        <section className="bt-empty-state" aria-live="polite">
          <p>Loading the store...</p>
        </section>
      ) : error ? (
        <section className="bt-empty-state" role="alert">
          <h1>We could not load the store</h1>
          <p>{pageErrorMessage}</p>
        </section>
      ) : (
        <>
          <CategoryStrip categories={categories} />

          <FlashSale products={flashProducts} settings={db.settings} />

          <ProductExplorer
            products={featuredProducts}
            db={db}
            settings={db.settings}
            title="Featured products"
            eyebrow="Explore the store"
            rootCategoriesOnly
            showFilters={false}
          />

          <BrandMarquee brands={brands} />
        </>
      )}
    </div>
  )
}

