import { useCatalogQuery } from '../hooks/queries/useCatalogQuery'
import {
  useFaqsQuery,
  useHomeContentQuery,
} from '../hooks/queries/useCatalogResources'
import { getStoreCategories } from '../data/navigation'
import {
  getFlashProducts,
  getSectionProducts,
  getStoreProducts,
} from '../lib/catalog'
import { getApiErrorMessage } from '../lib/apiError'
import ProductCard from '../components/catalog/ProductCard'
import ProductExplorer from '../components/catalog/ProductExplorer'
import BrandMarquee from '../components/home/BrandMarquee'
import CategoryStrip from '../components/home/CategoryStrip'
import FlashSale from '../components/home/FlashSale'
import HeroCarousel from '../components/home/HeroCarousel'
import TrustSections from '../components/home/TrustSections'
import SectionHeading from '../components/ui/SectionHeading'

export default function HomePage() {
  const { db, isLoading, error } = useCatalogQuery()
  const homeQuery = useHomeContentQuery()
  const faqsQuery = useFaqsQuery()
  const cms = homeQuery.data || {}
  const content = {
    ...db,
    ...cms,
    faqs: faqsQuery.data || db.faqs,
    settings: { ...db.settings, ...(cms.settings || {}) },
  }
  const settings = content.settings || {}

  const products = getStoreProducts(content)
  const categories = getStoreCategories(content)
  const flashProducts = getFlashProducts(content, settings)
  const banners = (Array.isArray(content.banners) ? content.banners : [])
    .filter((banner) => banner.active !== false)
    .slice()
    .sort((first, second) => Number(first.order) - Number(second.order))
  const sections = (Array.isArray(content.sections) ? content.sections : [])
    .filter((section) => section.active !== false)
    .slice()
    .sort((first, second) => Number(first.order) - Number(second.order))
  const brands = (Array.isArray(content.brands) ? content.brands : [])
    .filter(
      (brand) =>
        brand.show !== false &&
        products.some((product) => product.brand === brand.name),
    )
    .slice()
    .sort((first, second) => Number(first.order) - Number(second.order))

  const isPageLoading = isLoading || homeQuery.isLoading || faqsQuery.isLoading
  const pageError = error || homeQuery.error || faqsQuery.error
  const pageErrorMessage = getApiErrorMessage(
    pageError,
    'We could not load the store.',
  )

  return (
    <div className="bt-catalog">
      <HeroCarousel
        banners={banners}
        isLoading={homeQuery.isLoading}
        error={homeQuery.error}
        onRetry={() => homeQuery.refetch()}
      />

      {isPageLoading ? (
        <section className="bt-empty-state" aria-live="polite">
          <p>Loading the store...</p>
        </section>
      ) : pageError ? (
        <section className="bt-empty-state" role="alert">
          <h1>We could not load the store</h1>
          <p>{pageErrorMessage}</p>
        </section>
      ) : (
        <>
          <CategoryStrip categories={categories} />
          <BrandMarquee brands={brands} title={settings.brandTitle} />
          <FlashSale
            products={flashProducts}
            db={db}
            settings={settings}
            title={settings.flashTitle}
          />

          {sections.map((section) => {
            const sectionProducts = getSectionProducts(
              content,
              section,
              settings,
              Number(section.count) || 4,
            )
            if (!sectionProducts.length) return null

            return (
              <section key={section.id || section.title} className="mt-2">
                <SectionHeading title={section.title} />
                <div className="bt-product-grid">
                  {sectionProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      db={content}
                      settings={settings}
                    />
                  ))}
                </div>
              </section>
            )
          })}

          <ProductExplorer
            products={products}
            db={content}
            settings={settings}
            title="Featured products"
            eyebrow="Explore the store"
          />

          <TrustSections
            db={content}
            settings={settings}
            productCount={products.length}
            brandCount={content.brands.length}
          />
        </>
      )}
    </div>
  )
}
