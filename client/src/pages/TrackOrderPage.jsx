import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import StatusPill from '../components/commerce/StatusPill'
import Icon from '../components/ui/Icon'
import { ORDER_STATUS_STEPS } from '../data/commerceConstants'
import { useCatalogQuery } from '../hooks/queries/useCatalogQuery'
import { useAuth } from '../hooks/queries/useAuth'
import { useOrder } from '../hooks/queries/useOrderResources'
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
  const { currentUser } = useAuth()
  const serverOrderQuery = useOrder(initialId, Boolean(currentUser))
  const [orderId, setOrderId] = useState(initialId)
  const [contact, setContact] = useState(initialContact)
  const [result, setResult] = useState(() =>
    findOrder(db.orders, initialId, initialContact),
  )
  const [error, setError] = useState('')
  const currency = db.settings?.currency

  const displayResult = serverOrderQuery.data || result
  const displayError = serverOrderQuery.error
    ? serverOrderQuery.error.apiError?.message || serverOrderQuery.error.message
    : error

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
            {displayError ? (
              <p className="bt-form-error" role="alert">
                {displayError}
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
          {displayResult ? (
            <div className="bt-track-result">
              <div className="bt-order-head">
                <div>
                  <p className="bt-eyebrow">Order</p>
                  <h2>#{displayResult.id}</h2>
                  <small>Placed {displayResult.date}</small>
                </div>
                <StatusPill status={displayResult.status} />
              </div>

              <OrderTimeline order={displayResult} />

              <div className="bt-track-items">
                {(displayResult.items || []).map((item) => (
                  <div key={`${displayResult.id}-${item.id}`}>
                    <span>
                      <b>{item.name}</b>
                      <small>Qty {item.quantity || 1}</small>
                    </span>
                    <b>
                      {formatPrice(
                        Number(item.price || item.unitPrice) * (Number(item.quantity) || 1),
                        currency,
                      )}
                    </b>
                  </div>
                ))}
              </div>

              <div className="bt-track-meta">
                <div>
                  <small>Total</small>
                  <b>{formatPrice(displayResult.total, currency)}</b>
                </div>
                <div>
                  <small>Payment</small>
                  <b>
                    {displayResult.pay?.method || 'COD'} ({displayResult.payStatus || 'Unpaid'})
                  </b>
                </div>
                <div>
                  <small>Courier</small>
                  <b>{displayResult.courier || 'Not assigned yet'}</b>
                </div>
                {displayResult.trackNo ? (
                  <div>
                    <small>Tracking number</small>
                    <b>{displayResult.trackNo}</b>
                  </div>
                ) : null}
              </div>

              {displayResult.ship ? (
                <div className="bt-track-address">
                  <h3>Delivery address</h3>
                  <p>
                    {displayResult.ship.name}
                    <br />
                    {displayResult.ship.address}
                    <br />
                    {[
                      displayResult.ship.ward && `Ward ${displayResult.ship.ward}`,
                      displayResult.ship.upazila,
                      displayResult.ship.district,
                      displayResult.ship.division,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                    <br />
                    {displayResult.ship.phone}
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
