import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ProductVisual from '../components/catalog/ProductVisual'
import Icon from '../components/ui/Icon'
import { BD_LOCATIONS } from '../data/bdLocations'
import { PAYMENT_METHODS } from '../data/commerceConstants'
import { useCart } from '../hooks/useCart'
import { useCatalogQuery } from '../hooks/queries/useCatalogQuery'
import {
  calculateTotals,
  getCouponByCode,
} from '../lib/commerce'
import { formatPrice } from '../lib/format'

function addressToForm(address, user) {
  return {
    name: user?.name || '',
    phone: address?.phone || user?.phone || '',
    division: address?.division || '',
    district: address?.district || '',
    upazila: address?.upazila || '',
    ward: address?.ward || '',
    address: address?.address || '',
  }
}

export default function CheckoutPage() {
  const { db } = useCatalogQuery()
  const { currentUser, cartLines, subtotal, createOrder } = useCart()
  const navigate = useNavigate()
  const savedAddress = currentUser?.addrs?.[0] || null
  const [savedId, setSavedId] = useState(
    savedAddress ? String(savedAddress.id) : '',
  )
  const [form, setForm] = useState(() =>
    addressToForm(savedAddress, currentUser),
  )
  const [couponCode, setCouponCode] = useState('')
  const [coupon, setCoupon] = useState(null)
  const [couponMessage, setCouponMessage] = useState('')
  const [payMethod, setPayMethod] = useState('COD')
  const [trx, setTrx] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const initializedFor = useRef(null)

  useEffect(() => {
    if (!currentUser) {
      initializedFor.current = null
      return
    }
    if (initializedFor.current === currentUser.id) return

    const address = currentUser.addrs?.[0] || null
    setSavedId(address ? String(address.id) : '')
    setForm(addressToForm(address, currentUser))
    initializedFor.current = currentUser.id
  }, [currentUser])

  const currency = db.settings?.currency
  const divisions = BD_LOCATIONS
  const selectedDivision = divisions.find(
    (division) => division.name === form.division,
  )
  const districts = selectedDivision?.districts || []
  const selectedDistrict = districts.find(
    (district) => district.name === form.district,
  )
  const upazilas = selectedDistrict?.upazilas || []
  const totals = calculateTotals({
    subtotal,
    coupon,
    settings: db.settings,
    district: form.district,
  })

  if (!cartLines.length) {
    return (
      <section className="bt-empty-state">
        <span>
          <Icon name="cart" size={30} />
        </span>
        <h1>Your cart is empty</h1>
        <p>Add a product before starting checkout.</p>
        <Link to="/categories" className="bt-button">
          Browse products
          <Icon name="arrow-right" size={17} />
        </Link>
      </section>
    )
  }

  if (!currentUser) {
    return (
      <div className="bt-commerce-page">
        <div className="bt-page-heading">
          <p className="bt-eyebrow">Checkout</p>
          <h1>Sign in to place your order</h1>
          <p>Your cart is saved and ready when you return.</p>
        </div>
        <section className="bt-panel bt-auth-prompt">
          <span>
            <Icon name="user" size={28} />
          </span>
          <h2>One account, faster checkout</h2>
          <p>
            Sign in to confirm your delivery details, place the order and track
            it from your account.
          </p>
          <div className="bt-inline-actions">
            <Link
              to="/account?redirect=/checkout"
              className="bt-button"
            >
              Sign in or create account
            </Link>
            <Link to="/cart" className="bt-button is-light">
              Back to cart
            </Link>
          </div>
        </section>
      </div>
    )
  }

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function applySavedAddress(value) {
    setSavedId(value)
    const address = currentUser.addrs?.find(
      (item) => String(item.id) === String(value),
    )
    if (address) setForm(addressToForm(address, currentUser))
  }

  function changeDivision(value) {
    setForm((current) => ({
      ...current,
      division: value,
      district: '',
      upazila: '',
      ward: '',
    }))
  }

  function changeDistrict(value) {
    setForm((current) => ({
      ...current,
      district: value,
      upazila: '',
      ward: '',
    }))
  }

  function applyCoupon() {
    const found = getCouponByCode(db, couponCode)
    if (!found) {
      setCoupon(null)
      setCouponMessage('That coupon is not available.')
      return
    }

    setCoupon(found)
    setCouponMessage(`${found.code} applied: ${found.percent}% off.`)
  }

  function removeCoupon() {
    setCoupon(null)
    setCouponCode('')
    setCouponMessage('')
  }

  function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const phone = String(form.phone || '').replace(/[^\d]/g, '')
    if (
      !form.name.trim() ||
      !form.address.trim() ||
      !form.division ||
      !form.district ||
      !form.upazila
    ) {
      setError(
        'Complete your name, mobile, division, district, upazila and address.',
      )
      return
    }
    if (!/^01\d{9}$/.test(phone)) {
      setError('Enter a valid mobile number, like 01712345678.')
      return
    }
    if (payMethod === 'bKash' && trx.trim().length < 6) {
      setError('Enter the bKash TrxID after you send the payment.')
      return
    }

    try {
      const order = createOrder({
        ship: {
          ...form,
          name: form.name.trim(),
          phone,
          address: form.address.trim(),
          ward: form.ward.trim(),
        },
        payMethod,
        trx: trx.trim(),
        coupon,
        note: note.trim(),
      })

      navigate(
        `/support/track-order?order=${order.id}&contact=${encodeURIComponent(
          order.email,
        )}`,
        { replace: true },
      )
    } catch (orderError) {
      setError(orderError.message)
    }
  }

  return (
    <div className="bt-commerce-page">
      <nav className="bt-breadcrumb" aria-label="Breadcrumb">
        <Link to="/cart">Cart</Link>
        <span>/</span>
        <b>Checkout</b>
      </nav>

      <div className="bt-page-heading">
        <p className="bt-eyebrow">Secure checkout</p>
        <h1>Checkout</h1>
        <p>Confirm your delivery details and choose how you want to pay.</p>
      </div>

      <form className="bt-commerce-grid bt-checkout-grid" onSubmit={handleSubmit}>
        <div className="bt-checkout-form">
          <section className="bt-panel bt-form">
            <div className="bt-panel-heading">
              <h2>Delivery information</h2>
              <span className="bt-panel-kicker">Step 1 of 2</span>
            </div>

            {currentUser.addrs?.length ? (
              <label className="bt-label">
                Saved address
                <select
                  className="bt-input"
                  value={savedId}
                  onChange={(event) => applySavedAddress(event.target.value)}
                >
                  <option value="">Choose a saved address</option>
                  {currentUser.addrs.map((address) => (
                    <option key={address.id} value={address.id}>
                      {address.label} - {address.address}, {address.district}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            <div className="bt-form-row">
              <label className="bt-label">
                Full name
                <input
                  className="bt-input"
                  value={form.name}
                  onChange={(event) => updateField('name', event.target.value)}
                  autoComplete="name"
                  placeholder="Your full name"
                  required
                />
              </label>
              <label className="bt-label">
                Mobile number
                <input
                  className="bt-input"
                  value={form.phone}
                  onChange={(event) => updateField('phone', event.target.value)}
                  autoComplete="tel"
                  inputMode="tel"
                  placeholder="01XXXXXXXXX"
                  required
                />
              </label>
            </div>

            <div className="bt-form-row">
              <label className="bt-label">
                Division
                <select
                  className="bt-input"
                  value={form.division}
                  onChange={(event) => changeDivision(event.target.value)}
                  required
                >
                  <option value="">Choose division</option>
                  {divisions.map((division) => (
                    <option key={division.name} value={division.name}>
                      {division.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="bt-label">
                District
                <select
                  className="bt-input"
                  value={form.district}
                  onChange={(event) => changeDistrict(event.target.value)}
                  disabled={!selectedDivision}
                  required
                >
                  <option value="">
                    {selectedDivision
                      ? 'Choose district'
                      : 'Choose division first'}
                  </option>
                  {districts.map((district) => (
                    <option key={district.name} value={district.name}>
                      {district.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="bt-form-row">
              <label className="bt-label">
                Upazila / thana
                <select
                  className="bt-input"
                  value={form.upazila}
                  onChange={(event) => updateField('upazila', event.target.value)}
                  disabled={!selectedDistrict}
                  required
                >
                  <option value="">
                    {selectedDistrict
                      ? 'Choose upazila'
                      : 'Choose district first'}
                  </option>
                  {form.upazila && !upazilas.includes(form.upazila) ? (
                    <option value={form.upazila}>{form.upazila}</option>
                  ) : null}
                  {upazilas.map((upazila) => (
                    <option key={upazila} value={upazila}>
                      {upazila}
                    </option>
                  ))}
                </select>
              </label>
              <label className="bt-label">
                Ward number / union
                <input
                  className="bt-input"
                  value={form.ward}
                  onChange={(event) => updateField('ward', event.target.value)}
                  placeholder="Optional"
                />
              </label>
            </div>

            <label className="bt-label">
              Detailed address
              <textarea
                className="bt-input bt-textarea"
                rows="3"
                value={form.address}
                onChange={(event) => updateField('address', event.target.value)}
                autoComplete="street-address"
                placeholder="House/building name, road or lane, block, and a nearby landmark"
                required
              />
            </label>
          </section>

          <section className="bt-panel bt-form">
            <div className="bt-panel-heading">
              <h2>Payment method</h2>
              <span className="bt-panel-kicker">Step 2 of 2</span>
            </div>

            <div className="bt-pay-options">
              {PAYMENT_METHODS.map((method) => (
                <button
                  key={method.id}
                  type="button"
                  className={`bt-pay-option ${
                    payMethod === method.id ? 'is-active' : ''
                  }`}
                  aria-pressed={payMethod === method.id}
                  onClick={() => {
                    setPayMethod(method.id)
                    setError('')
                  }}
                >
                  <i />
                  <span>
                    <b>{method.label}</b>
                    <small>{method.detail}</small>
                  </span>
                </button>
              ))}
            </div>

            {payMethod === 'bKash' ? (
              <label className="bt-label">
                bKash TrxID
                <input
                  className="bt-input"
                  value={trx}
                  onChange={(event) => setTrx(event.target.value)}
                  placeholder="Enter the transaction ID"
                />
              </label>
            ) : null}

            <label className="bt-label">
              Order note
              <textarea
                className="bt-input bt-textarea"
                rows="2"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Optional delivery instructions"
              />
            </label>
          </section>
        </div>

        <aside className="bt-panel bt-summary-card">
          <div className="bt-panel-heading">
            <h2>Your order</h2>
            <Link to="/cart" className="bt-inline-link">
              Edit cart
            </Link>
          </div>

          <div className="bt-summary-items">
            {cartLines.map((line) => (
              <div className="bt-summary-item" key={line.id}>
                <ProductVisual product={line.product} iconSize={26} />
                <span>
                  <b>{line.product.name}</b>
                  <small>Qty {line.quantity}</small>
                </span>
                <b>{formatPrice(line.lineTotal, currency)}</b>
              </div>
            ))}
          </div>

          <div className="bt-coupon">
            <label className="bt-label">
              Coupon code
              <div className="bt-coupon-row">
                <input
                  className="bt-input"
                  value={couponCode}
                  onChange={(event) => setCouponCode(event.target.value)}
                  placeholder="Enter coupon code"
                />
                {coupon ? (
                  <button
                    type="button"
                    className="bt-button is-light"
                    onClick={removeCoupon}
                  >
                    Remove
                  </button>
                ) : (
                  <button
                    type="button"
                    className="bt-button is-light"
                    onClick={applyCoupon}
                  >
                    Apply
                  </button>
                )}
              </div>
            </label>
            {couponMessage ? (
              <p className={coupon ? 'bt-form-help' : 'bt-form-error'}>
                {couponMessage}
              </p>
            ) : null}
          </div>

          <div className="bt-summary-row">
            <span>Subtotal</span>
            <b>{formatPrice(totals.sub, currency)}</b>
          </div>
          {totals.disc ? (
            <div className="bt-summary-row">
              <span>Coupon ({coupon.code})</span>
              <b>-{formatPrice(totals.disc, currency)}</b>
            </div>
          ) : null}
          <div className="bt-summary-row">
            <span>Delivery</span>
            <span>
              {totals.free
                ? 'Free'
                : totals.deliveryKnown
                  ? formatPrice(totals.delivery, currency)
                  : 'Select district'}
            </span>
          </div>
          <div className="bt-summary-total">
            <span>Total</span>
            <b>{formatPrice(totals.total, currency)}</b>
          </div>

          {error ? (
            <p className="bt-form-error" role="alert">
              {error}
            </p>
          ) : null}

          <button type="submit" className="bt-button is-block">
            Place order
            <Icon name="check" size={17} />
          </button>
          <p className="bt-summary-note">
            We will call to confirm your order. Delivery charges are collected
            with cash-on-delivery orders.
          </p>
        </aside>
      </form>
    </div>
  )
}
