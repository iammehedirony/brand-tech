import { useCatalogQuery } from '../hooks/queries/useCatalogQuery'
import { getStoreCategories } from '../data/navigation'
import {
  getFlashProducts,
  getSectionProducts,
  getStoreProducts,
} from '../lib/catalog'
import ProductCard from '../components/catalog/ProductCard'
import ProductExplorer from '../components/catalog/ProductExplorer'
import BrandMarquee from '../components/home/BrandMarquee'
import CategoryStrip from '../components/home/CategoryStrip'
import FlashSale from '../components/home/FlashSale'
import HeroCarousel from '../components/home/HeroCarousel'
import TrustSections from '../components/home/TrustSections'
import SectionHeading from '../components/ui/SectionHeading'

export default function HomePage() {
  const { db } = useCatalogQuery()
  const settings = db.settings
  const products = getStoreProducts(db)
  const categories = getStoreCategories(db)
  const flashProducts = getFlashProducts(db, settings)
  const banners = db.banners
    .filter((banner) => banner.active !== false)
    .slice()
    .sort((first, second) => Number(first.order) - Number(second.order))
  const sections = db.sections
    .filter((section) => section.active !== false)
    .slice()
    .sort((first, second) => Number(first.order) - Number(second.order))
  const brands = db.brands
    .filter(
      (brand) =>
        brand.show !== false &&
        products.some((product) => product.brand === brand.name),
    )
    .slice()
    .sort((first, second) => Number(first.order) - Number(second.order))

  return (
    <div className="bt-catalog">
      <HeroCarousel banners={banners} />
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
          db,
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
                  db={db}
                  settings={settings}
                />
              ))}
            </div>
          </section>
        )
      })}

      <ProductExplorer
        products={products}
        db={db}
        settings={settings}
        title="Featured products"
        eyebrow="Explore the store"
      />

      <TrustSections
        db={db}
        settings={settings}
        productCount={products.length}
        brandCount={db.brands.length}
      />
    </div>
  )
}
