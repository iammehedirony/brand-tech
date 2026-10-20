import { Link } from 'react-router-dom'
import Icon from '../ui/Icon'
import { categoryPath } from '../../data/navigation'

export default function CategoryStrip({ categories }) {
  return (
    <section className="bt-category-grid" aria-label="Shop by category">
      {categories.map((category) => (
        <Link
          key={category.id || category.name}
          to={categoryPath(category.name)}
          className="bt-category-tile"
        >
          <Icon name={category.icon || 'grid'} size={26} />
          <span>{category.name}</span>
        </Link>
      ))}
    </section>
  )
}
