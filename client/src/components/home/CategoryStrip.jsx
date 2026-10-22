import { Link } from 'react-router-dom'
import Icon from '../ui/Icon'
import { categoryPath, isRootCategory } from '../../data/navigation'

export default function CategoryStrip({ categories }) {
  const roots = categories.filter(isRootCategory)
  const rootCategories = roots.length ? roots : categories

  return (
    <section aria-label="Shop by category">
      <div className="bt-section-heading">
        <div>
          <p className="bt-eyebrow">Browse the store</p>
          <h2 className="bt-section-title">Shop by category</h2>
        </div>
        <Link to="/categories" className="bt-button is-light">
          See all categories
          <Icon name="arrow-right" size={15} />
        </Link>
      </div>

      <div className="bt-category-grid">
        {rootCategories.map((category) => (
          <Link
            key={category.id || category.name}
            to={categoryPath(category)}
            className="bt-category-tile"
          >
            <Icon name="grid" size={26} />
            <span>{category.name}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}
