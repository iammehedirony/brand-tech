import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import StatusPill from '../components/commerce/StatusPill'
import Icon from '../components/ui/Icon'
import { ORDER_STATUS_STEPS } from '../data/commerceConstants'
import { useCatalogQuery } from '../hooks/queries/useCatalogQuery'
import {
  findOrder,
} from '../lib/commerce'
import { formatPrice } from '../lib/format'

function OrderTimeline({ order }) {
  const index = ORDER_STATUS_STEPS.indexOf(order.status)

  if (order.status === 'Cancelled') {
    return (
      <div className="bt-track-cancelled">
        <Icon name="x" size={22} />
        <div>
          <b>This order was cancelled</b>
          <p>Contact support if you need help placing it again.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bt-timeline">
      {ORDER_STATUS_STEPS.map((step, position) => {
        const history = (order.history || []).find((item) => item.s === step)
        return (
          <div
            key={step}
            className={`bt-timeline-step ${
              position <= index ? 'is-done' : ''
            }`}
          >
            <i />
            <b>{step}</b>
            <small>
              {history
                ? new Date(history.t).toLocaleString()
                : 'Waiting for update'}
            </small>
          </div>
        )
      })}
    </div>
  )
}

export default function TrackOrderPage() {
  const { db } = useCatalogQuery()
  const [searchParams] = useSearchParams()
  const initialId = searchParams.get('order') || ''
  const initialContact = searchParams.get('contact') || ''
  const [orderId, setOrderId] = useState(initialId)
  const [contact, setContact] = useState(initialContact)
  const [result, setResult] = useState(() =>
    findOrder(db.orders, initialId, initialContact),
  )
  const [error, setError] = useState('')
  const currency = db.settings?.currency

  function handleSubmit(event) {
    event.preventDefault()
    const found = findOrder(db.orders, orderId, contact)
    setResult(found)
    setError(
      found
        ? ''
        : 'We could not find an order with that number and phone or email.',
    )
  }

  return (
    <div className="bt-commerce-page">
      <div className="bt-page-heading">
        <p className="bt-eyebrow">Order tracking</p>
        <h1>Track your order</h1>
        <p>
          Enter your order number and the phone number or email used at
          checkout.
        </p>
      </div>

      <div className="bt-track-grid">
        <section className="bt-panel bt-form">
          <h2>Find an order</h2>
          <form className="bt-form" onSubmit={handleSubmit}>
            <label className="bt-label">
              Order number
              <input
                className="bt-input"
                value={orderId}
                onChange={(event) => setOrderId(event.target.value)}
                inputMode="numeric"
                placeholder="For example, 1007"
                required
              />
            </label>
            <label className="bt-label">
              Phone number or email
              <input
                className="bt-input"
                value={contact}
                onChange={(event) => setContact(event.target.value)}
                placeholder="017XXXXXXXX or you@example.com"
                required
              />
            </label>
            {error ? (
              <p className="bt-form-error" role="alert">
                {error}
              </p>
            ) : null}
            <button type="submit" className="bt-button">
              Track order
              <Icon name="arrow-right" size={17} />
            </button>
          </form>
          <p className="bt-summary-note">
            Signed in? Open <Link to="/account" className="bt-inline-link">your account</Link>{' '}
            to see every order.
          </p>
        </section>

        <section className="bt-panel">
          {result ? (
            <div className="bt-track-result">
              <div className="bt-order-head">
                <div>
                  <p className="bt-eyebrow">Order</p>
                  <h2>#{result.id}</h2>
                  <small>Placed {result.date}</small>
                </div>
                <StatusPill status={result.status} />
              </div>

              <OrderTimeline order={result} />

              <div className="bt-track-items">
                {(result.items || []).map((item) => (
                  <div key={`${result.id}-${item.id}`}>
                    <span>
                      <b>{item.name}</b>
                      <small>Qty {item.quantity || 1}</small>
                    </span>
                    <b>
                      {formatPrice(
                        Number(item.price) * (Number(item.quantity) || 1),
                        currency,
                      )}
                    </b>
                  </div>
                ))}
              </div>

              <div className="bt-track-meta">
                <div>
                  <small>Total</small>
                  <b>{formatPrice(result.total, currency)}</b>
                </div>
                <div>
                  <small>Payment</small>
                  <b>
                    {result.pay?.method || 'COD'} ({result.payStatus || 'Unpaid'})
                  </b>
                </div>
                <div>
                  <small>Courier</small>
                  <b>{result.courier || 'Not assigned yet'}</b>
                </div>
                {result.trackNo ? (
                  <div>
                    <small>Tracking number</small>
                    <b>{result.trackNo}</b>
                  </div>
                ) : null}
              </div>

              {result.ship ? (
                <div className="bt-track-address">
                  <h3>Delivery address</h3>
                  <p>
                    {result.ship.name}
                    <br />
                    {result.ship.address}
                    <br />
                    {[
                      result.ship.ward && `Ward ${result.ship.ward}`,
                      result.ship.upazila,
                      result.ship.district,
                      result.ship.division,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                    <br />
                    {result.ship.phone}
                  </p>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="bt-track-placeholder">
              <span>
                <Icon name="truck" size={32} />
              </span>
              <h2>Your delivery timeline</h2>
              <p>
                Once we find your order, its latest status and delivery details
                will appear here.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
