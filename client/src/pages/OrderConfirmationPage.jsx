import { Link, useSearchParams } from 'react-router-dom'
import StatusPill from '../components/commerce/StatusPill'
import Icon from '../components/ui/Icon'
import { useOrder } from '../hooks/queries/useOrderResources'
import { useCatalogQuery } from '../hooks/queries/useCatalogQuery'
import { formatPrice } from '../lib/format'

export default function OrderConfirmationPage() {
  const [searchParams] = useSearchParams()
  const orderId = searchParams.get('order')
  const { db } = useCatalogQuery()
  const orderQuery = useOrder(orderId)
  const order = orderQuery.data

  if (orderQuery.isLoading) {
    return <section className="bt-empty-state"><p>Loading your order confirmation...</p></section>
  }

  if (orderQuery.error || !order) {
    return (
      <section className="bt-empty-state">
        <span><Icon name="x" size={30} /></span>
        <h1>We could not load this order</h1>
        <p>{orderQuery.error?.apiError?.message || orderQuery.error?.message || 'The order may have expired or is no longer available.'}</p>
        <Link to="/account" className="bt-button">Open account</Link>
      </section>
    )
  }

  return (
    <div className="bt-commerce-page">
      <section className="bt-panel bt-confirmation-hero">
        <span><Icon name="check" size={30} /></span>
        <p className="bt-eyebrow">Order confirmed</p>
        <h1>Thank you for your order</h1>
        <p>Order #{order.id} has been placed successfully.</p>
        <div className="bt-inline-actions">
          <Link to={`/support/track-order?order=${order.id}`} className="bt-button">Track order</Link>
          <Link to="/account" className="bt-button is-light">Go to account</Link>
        </div>
      </section>

      <section className="bt-panel bt-confirmation-card">
        <div className="bt-order-head">
          <div>
            <b>Order #{order.id}</b>
            <small>{new Date(order.date).toLocaleString()}</small>
          </div>
          <StatusPill status={order.status} />
        </div>
        <div className="bt-confirmation-meta">
          <div><small>Payment</small><b>{order.paymentMethod} · {order.paymentStatus}</b></div>
          <div><small>Total</small><b>{formatPrice(order.total, db.settings?.currency)}</b></div>
        </div>
        <div className="bt-summary-items">
          {(order.items || []).map((item) => (
            <div className="bt-summary-item" key={`${order.id}-${item.id}`}>
              <span><b>{item.name}</b><small>Qty {item.quantity}</small></span>
              <b>{formatPrice(item.lineTotal, db.settings?.currency)}</b>
            </div>
          ))}
        </div>
        <div className="bt-confirmation-totals">
          <span>Subtotal <b>{formatPrice(order.subtotal, db.settings?.currency)}</b></span>
          <span>Discount <b>-{formatPrice(order.discount, db.settings?.currency)}</b></span>
          <span>Delivery <b>{formatPrice(order.deliveryFee, db.settings?.currency)}</b></span>
          <strong>Total <b>{formatPrice(order.total, db.settings?.currency)}</b></strong>
        </div>
      </section>
    </div>
  )
}
