import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import ProductCard from '../components/catalog/ProductCard'
import RatingStars from '../components/catalog/RatingStars'
import {
  getComparingPrice,
  getDiscountPercent,
  getProductRating,
  getSellingPrice,
  getSimilarProducts,
  getStockState,
  getStoreProducts,
  isFlashActive,
  parseSpecs,
} from '../lib/catalog'
import { formatPrice, formatRating } from '../lib/format'
import { useCart } from '../hooks/useCart'
import { useAuth } from '../hooks/queries/useAuth'
import {
  useFeedbackMutations,
  useProductFeedback,
} from '../hooks/queries/useFeedbackResources'
import { useCatalogQuery } from '../hooks/queries/useCatalogQuery'
import { useProductQuery } from '../hooks/queries/useCatalogResources'
import { categoryPath } from '../data/navigation'

const TABS = [
  ['pdesc', 'Description'],
  ['pspec', 'Specification'],
  ['pqa', 'Questions'],
  ['prev', 'Reviews'],
  ['psim', 'Similar products'],
]

function scrollToSection(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function ProductDetail({ product, db }) {
  const navigate = useNavigate()
  const {
    addToCart,
    toggleWishlist,
    toggleCompare,
    wishlist,
    compare,
    cartLines,
  } = useCart()
  const { currentUser } = useAuth()
  const { reviewsQuery, questionsQuery } = useProductFeedback(product.id)
  const {
    reviewMutation,
    deleteReviewMutation,
    questionMutation,
  } = useFeedbackMutations(product.id)
  const settings = db.settings
  const price = getSellingPrice(product, settings)
  const compareAt = getComparingPrice(product, settings)
  const discount = getDiscountPercent(product, settings)
  const flash = isFlashActive(product, settings)
  const stock = getStockState(product, settings.lowStock)
  const fallbackRating = getProductRating(db, product.id)
  const reviews = reviewsQuery.data?.reviews || []
  const rating = reviewsQuery.data?.summary || fallbackRating
  const questions = questionsQuery.data || []
  const similar = getSimilarProducts(getStoreProducts(db), product)
  const specs = parseSpecs(product.specs)
  const features = String(product.features || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  const images = Array.isArray(product.images) ? product.images : []
  const regularPrice = Number(product.old) || Number(product.price) || 0
  const monthlyPayment = Math.round(regularPrice / 12)
  const [imageIndex, setImageIndex] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [payment, setPayment] = useState('cash')
  const [actionNote, setActionNote] = useState('')
  const [questionText, setQuestionText] = useState('')
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', text: '' })
  const [feedbackNote, setFeedbackNote] = useState('')
  const [feedbackError, setFeedbackError] = useState('')
  const outOfStock = Number(product.stock) <= 0
  const activeImage = images[Math.min(imageIndex, images.length - 1)]
  const wished = wishlist.includes(Number(product.id))
  const compared = compare.includes(Number(product.id))

  useEffect(() => {
    const previousTitle = document.title
    const meta = document.querySelector('meta[name="description"]')
    const previousDescription = meta?.getAttribute('content')
    const description =
      product.seoDesc ||
      String(product.desc || product.features || '')
        .replace(/\s+/g, ' ')
        .slice(0, 155)

    document.title = product.seoTitle || `${product.name} | BrandTech International`
    if (meta && description) meta.setAttribute('content', description)

    return () => {
      document.title = previousTitle
      if (meta && previousDescription !== null) {
        meta.setAttribute('content', previousDescription)
      }
    }
  }, [product])

  function handleAddToCart() {
    if (addToCart(product.id, quantity)) {
      setActionNote(`${quantity} item(s) added to your cart.`)
    } else {
      setActionNote('This product is out of stock.')
    }
  }

  function handleBuyNow() {
    const inCart = cartLines.some((line) => line.id === Number(product.id))
    if (addToCart(product.id, quantity) || inCart) {
      navigate('/checkout')
    } else {
      setActionNote('This product is out of stock.')
    }
  }

  function handleWishlist() {
    const saved = toggleWishlist(product.id)
    setActionNote(saved ? 'Saved to your wishlist.' : 'Removed from your wishlist.')
  }

  function handleCompare() {
    const result = toggleCompare(product.id)
    if (result === 'full') {
      setActionNote('You can compare up to 4 products at a time.')
    } else {
      setActionNote(
        result === 'added'
          ? 'Added to the compare list.'
          : 'Removed from the compare list.',
      )
    }
  }

  function submitQuestion(event) {
      event.preventDefault()
      setFeedbackError('')
      setFeedbackNote('')
      questionMutation.mutate(
        { productId: Number(product.id), question: questionText.trim() },
        {
          onSuccess: () => {
            setQuestionText('')
            setFeedbackNote('Your question has been submitted.')
          },
          onError: (error) => setFeedbackError(error.apiError?.message || error.message),
        },
      )
    }

  function submitReview(event) {
      event.preventDefault()
      setFeedbackError('')
      setFeedbackNote('')
      reviewMutation.mutate(
        {
          productId: Number(product.id),
          rating: Number(reviewForm.rating),
          title: reviewForm.title.trim() || null,
          text: reviewForm.text.trim(),
        },
        {
          onSuccess: () => {
            setReviewForm({ rating: 5, title: '', text: '' })
            setFeedbackNote('Your review has been submitted.')
          },
          onError: (error) => setFeedbackError(error.apiError?.message || error.message),
        },
      )
  }

  async function copyProductLink() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setActionNote('Product link copied.')
    } catch {
      setActionNote('Copy the address from your browser to share this product.')
    }
  }

  function updateQuantity(amount) {
    setQuantity((current) =>
      Math.min(Math.max(1, current + amount), Math.max(1, Number(product.stock))),
    )
  }

  return (
    <div className="bt-catalog">
      <nav className="bt-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to={categoryPath(product.cat)}>{product.cat}</Link>
        {product.brand ? (
          <>
            <span>/</span>
            <Link to={`/search?q=${encodeURIComponent(product.brand)}`}>
              {product.brand}
            </Link>
          </>
        ) : null}
        <span>/</span>
        <b>{product.name}</b>
      </nav>

      <div className="bt-pdp-grid">
        <div className="bt-pdp-media">
          <div className="bt-pdp-visual">
            {activeImage ? (
              <img src={activeImage} alt={product.name} />
            ) : (
              <Icon
                name={product.icon || 'pc'}
                size={120}
                strokeWidth={1}
              />
            )}
            {discount ? <span className="bt-card-discount">-{discount}%</span> : null}
          </div>
          {images.length > 1 ? (
            <div className="bt-pdp-thumbs">
              {images.map((image, index) => (
                <button
                  key={image}
                  type="button"
                  onClick={() => setImageIndex(index)}
                  className={index === imageIndex ? 'is-active' : ''}
                  aria-label={`Show image ${index + 1}`}
                >
                  <img src={image} alt="" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="bt-pdp-summary">
          <h1>{product.name}</h1>
          <div className="bt-pdp-chips">
            <span>
              Price: <b>{formatPrice(price, settings.currency)}</b>
              {compareAt > price ? (
                <s>{formatPrice(compareAt, settings.currency)}</s>
              ) : null}
            </span>
            {compareAt > price ? (
              <span>
                Regular price: <b>{formatPrice(compareAt, settings.currency)}</b>
              </span>
            ) : null}
            <span>
              Status: <b>{stock.label}</b>
            </span>
            <span>
              Product code: <b>{product.code || `BT-${product.id}`}</b>
            </span>
            {product.brand ? (
              <span>
                Brand: <b>{product.brand}</b>
              </span>
            ) : null}
            {product.warranty ? (
              <span>
                Warranty: <b>{product.warranty}</b>
              </span>
            ) : null}
            {(rating.count ?? rating.total) ? (
              <span className="bt-pdp-rating">
                <RatingStars
                  rating={rating.average}
                  count={rating.count ?? rating.total}
                  showValue
                  size={14}
                />
              </span>
            ) : null}
          </div>

          {flash ? <div className="bt-alert-line">Flash sale price</div> : null}
          {!outOfStock && Number(product.stock) < Number(settings.lowStock) ? (
            <div className="bt-alert-line">
              Hurry, only {product.stock} left in stock
            </div>
          ) : null}

          {features.length ? (
            <>
              <h2 className="bt-pdp-subtitle">Key features</h2>
              <ul className="bt-feature-list">
                {features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
              <button
                type="button"
                className="bt-text-button"
                onClick={() => scrollToSection('pspec')}
              >
                View more info
              </button>
            </>
          ) : null}

          <div className="bt-payment-options">
            <button
              type="button"
              className={payment === 'cash' ? 'is-active' : ''}
              onClick={() => setPayment('cash')}
            >
              <i />
              <span>
                <b>{formatPrice(price, settings.currency)}</b>
                {compareAt > price ? (
                  <s>{formatPrice(compareAt, settings.currency)}</s>
                ) : null}
                <small>Cash discount price · Online / cash payment</small>
              </span>
            </button>
            <button
              type="button"
              className={payment === 'emi' ? 'is-active' : ''}
              onClick={() => setPayment('emi')}
            >
              <i />
              <span>
                <b>{formatPrice(monthlyPayment, settings.currency)}/month</b>
                <small>
                  Regular price: {formatPrice(regularPrice, settings.currency)} · EMI
                  up to 12 months
                </small>
              </span>
            </button>
          </div>

          <div className="bt-pdp-actions">
            <div className="bt-quantity" aria-label="Quantity">
              <button
                type="button"
                onClick={() => updateQuantity(-1)}
                aria-label="Decrease quantity"
                disabled={quantity <= 1}
              >
                −
              </button>
              <span>{quantity}</span>
              <button
                type="button"
                onClick={() => updateQuantity(1)}
                aria-label="Increase quantity"
                disabled={outOfStock || quantity >= Number(product.stock)}
              >
                +
              </button>
            </div>
            <button
              type="button"
              className="bt-button"
              disabled={outOfStock}
              onClick={handleBuyNow}
            >
              Buy now
            </button>
            <button
              type="button"
              className="bt-button is-light"
              disabled={outOfStock}
              onClick={handleAddToCart}
            >
              Add to cart
            </button>
            <button
              type="button"
              className={`bt-icon-button ${wished ? 'is-active' : ''}`}
              aria-label={
                wished ? 'Remove from wishlist' : 'Add to wishlist'
              }
              aria-pressed={wished}
              onClick={handleWishlist}
            >
              <Icon
                name="heart"
                size={19}
                fill={wished ? 'currentColor' : 'none'}
              />
            </button>
            <button
              type="button"
              className={`bt-button is-light ${compared ? 'is-active' : ''}`}
              aria-pressed={compared}
              onClick={handleCompare}
            >
              {compared ? 'Comparing' : 'Compare'}
            </button>
            <button
              type="button"
              className="bt-icon-button"
              aria-label="Copy product link"
              onClick={copyProductLink}
            >
              <Icon name="copy" size={18} />
            </button>
          </div>
          {actionNote ? (
            <p className="bt-action-note" role="status">
              {actionNote}
            </p>
          ) : null}
        </div>
      </div>

      <div className="bt-pdp-tabs bt-scrollbar-none">
        {TABS.map(([id, label]) => (
          <button
            type="button"
            key={id}
            className="bt-chip"
            onClick={() => scrollToSection(id)}
          >
            {label}
            {id === 'pqa' ? ` (${questions.length})` : ''}
            {id === 'prev' ? ` (${reviews.length})` : ''}
          </button>
        ))}
      </div>

      <section className="bt-pdp-panel" id="pdesc">
        <h2>Description</h2>
        <p className="whitespace-pre-line">
          {product.desc || 'No description yet.'}
        </p>
      </section>

      <section className="bt-pdp-panel" id="pspec">
        <h2>Specification</h2>
        {specs.length ? (
          specs.map((group) => (
            <div className="bt-spec-group" key={group.name}>
              <h3>{group.name}</h3>
              {group.rows.map(([label, value], index) => (
                <div className="bt-spec-row" key={`${label}-${index}`}>
                  <span>{label}</span>
                  <em>{value}</em>
                </div>
              ))}
            </div>
          ))
        ) : (
          <p>No specifications added yet.</p>
        )}
      </section>

      <section className="bt-pdp-panel" id="pqa">
        <h2>Questions ({questions.length})</h2>
        {questionsQuery.isLoading ? <p>Loading questions...</p> : null}
        {questionsQuery.error ? (
          <p className="bt-form-error" role="alert">
            Questions could not be loaded. Please try again later.
          </p>
        ) : null}
        {currentUser ? (
          <form className="bt-feedback-form" onSubmit={submitQuestion}>
            <label className="bt-label">
              Ask about this product
              <textarea
                className="bt-input bt-textarea"
                rows="3"
                value={questionText}
                onChange={(event) => setQuestionText(event.target.value)}
                minLength={3}
                maxLength={2000}
                required
              />
            </label>
            <button type="submit" className="bt-button" disabled={questionMutation.isPending}>
              {questionMutation.isPending ? 'Submitting...' : 'Ask question'}
            </button>
          </form>
        ) : (
          <p><Link to={`/account?redirect=/p/${product.id}`}>Sign in</Link> to ask a question.</p>
        )}
        {questions.length ? (
          questions.map((question) => (
            <div className="bt-question" key={question.id}>
              <b>Q: {question.q}</b>
              <small>
                {question.user} · {question.date ? new Date(question.date).toLocaleDateString() : ''}
              </small>
              <p>
                {question.answer ? (
                  <>
                    <span>BrandTech:</span> {question.answer}
                  </>
                ) : (
                  <em>Waiting for an answer</em>
                )}
              </p>
            </div>
          ))
        ) : (
          <p>No questions yet. Be the first to ask.</p>
        )}
      </section>

      <section className="bt-pdp-panel" id="prev">
        <h2>Reviews ({reviews.length})</h2>
        {reviewsQuery.isLoading ? <p>Loading reviews...</p> : null}
        {reviewsQuery.error ? (
          <p className="bt-form-error" role="alert">
            Reviews could not be loaded. Please try again later.
          </p>
        ) : null}
        {currentUser ? (
          <form className="bt-feedback-form" onSubmit={submitReview}>
            <label className="bt-label">
              Your rating
              <select
                className="bt-input"
                value={reviewForm.rating}
                onChange={(event) => setReviewForm((form) => ({ ...form, rating: event.target.value }))}
              >
                {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} / 5</option>)}
              </select>
            </label>
            <label className="bt-label">
              Review title (optional)
              <input className="bt-input" value={reviewForm.title} onChange={(event) => setReviewForm((form) => ({ ...form, title: event.target.value }))} maxLength={150} />
            </label>
            <label className="bt-label">
              Your review
              <textarea className="bt-input bt-textarea" rows="4" value={reviewForm.text} onChange={(event) => setReviewForm((form) => ({ ...form, text: event.target.value }))} minLength={3} maxLength={5000} required />
            </label>
            <button type="submit" className="bt-button" disabled={reviewMutation.isPending}>
              {reviewMutation.isPending ? 'Submitting...' : 'Submit review'}
            </button>
          </form>
        ) : (
          <p><Link to={`/account?redirect=/p/${product.id}`}>Sign in</Link> to write a review.</p>
        )}
        {feedbackNote ? <p className="bt-form-help" role="status">{feedbackNote}</p> : null}
        {feedbackError ? <p className="bt-form-error" role="alert">{feedbackError}</p> : null}
        {reviews.length ? (
          <>
            <div className="bt-review-summary">
              <RatingStars rating={rating.average} size={20} />
              <b>{formatRating(rating.average)}</b> out of 5
            </div>
            {reviews.map((review) => (
              <div className="bt-review" key={review.id}>
                <RatingStars rating={review.rating} size={14} />
                <b>{review.user}</b>
                <small>· {review.date ? new Date(review.date).toLocaleDateString() : ''}</small>
                {review.verifiedPurchase ? <span className="bt-verified-badge">Verified purchase</span> : null}
                {review.title ? <strong>{review.title}</strong> : null}
                <p>{review.text}</p>
                {currentUser && Number(review.userId) === Number(currentUser.id) ? (
                  <button
                    type="button"
                    className="bt-text-button"
                    disabled={deleteReviewMutation.isPending}
                    onClick={() => deleteReviewMutation.mutate(review.id)}
                  >
                    Delete your review
                  </button>
                ) : null}
              </div>
            ))}
          </>
        ) : (
          <p>No reviews yet. Be the first to write one.</p>
        )}
      </section>

      <section className="bt-pdp-panel" id="psim">
        <h2>Similar products</h2>
        {similar.length ? (
          <div className="bt-product-grid">
            {similar.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                db={db}
                settings={settings}
              />
            ))}
          </div>
        ) : (
          <p>No similar products yet.</p>
        )}
      </section>
    </div>
  )
}

export default function ProductPage() {
  const { productId } = useParams()
  const { db } = useCatalogQuery()
  const productQuery = useProductQuery(productId?.replace(/^\d+-/, ''))
  const product = productQuery.data

  if (productQuery.isLoading) {
    return <div className="bt-empty-state" aria-live="polite">Loading product...</div>
  }

  if (productQuery.error || !product) {
    return (
      <section className="bt-empty-state">
        <span>
          <Icon name="tag" size={32} />
        </span>
        <h1>Product not found</h1>
        <p>This product does not exist or is no longer available.</p>
        <Link to="/categories" className="bt-button">
          Browse products
          <Icon name="arrow-right" size={17} />
        </Link>
      </section>
    )
  }

  return <ProductDetail key={product.id} product={product} db={db} />
}
