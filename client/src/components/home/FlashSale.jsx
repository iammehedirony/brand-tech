import ProductCard from '../catalog/ProductCard'
import SectionHeading from '../ui/SectionHeading'

export default function FlashSale({ products, db, settings, title }) {
  if (!products.length) return null

  return (
    <section className="mt-2">
      <SectionHeading title={title || 'Flash sale'} />
      <div className="bt-product-grid">
        {products.slice(0, 4).map((product) => (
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
}
