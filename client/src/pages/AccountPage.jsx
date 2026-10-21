import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import StatusPill from '../components/commerce/StatusPill'
import Icon from '../components/ui/Icon'
import { BD_LOCATIONS } from '../data/bdLocations'
import { useCart } from '../hooks/useCart'
import { useAuth } from '../hooks/queries/useAuth'
import { useCatalogQuery } from '../hooks/queries/useCatalogQuery'
import { useUser } from '../hooks/queries/useUser'
import { useCheckoutMutations, useOrders } from '../hooks/queries/useOrderResources'
import { formatPrice } from '../lib/format'

function safeRedirect(value) {
  const target = String(value || '')
  return target.startsWith('/') && !target.startsWith('//')
    ? target
    : '/account'
}

function tierFor(spent) {
  if (spent >= 600000) return 'Platinum'
  if (spent >= 300000) return 'Gold'
  if (spent >= 100000) return 'Silver'
  return 'Bronze'
}

function AccountAuth({ redirect }) {
  const { signIn, signUp } = useCart()
  const navigate = useNavigate()
  const [mode, setMode] = useState('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)

    try {
      if (mode === 'signup') {
        await signUp({ name, email, password })
      } else {
        await signIn({ email, password })
      }
      navigate(safeRedirect(redirect), { replace: true })
    } catch (authError) {
      setError(authError.message)
    } finally {
      setBusy(false)
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode)
    setError('')
  }

  return (
    <div className="bt-commerce-page">
      <div className="bt-auth-grid">
        <section className="bt-panel bt-auth-panel">
          <p className="bt-eyebrow">Account</p>
          <h1>{mode === 'signin' ? 'Welcome back' : 'Create your account'}</h1>
          <p className="bt-auth-lead">
            Sign in to check out faster, keep your addresses and track every
            order.
          </p>

          <div className="bt-tabs" role="tablist" aria-label="Account access">
            <button
              type="button"
              className={mode === 'signin' ? 'is-active' : ''}
              onClick={() => changeMode('signin')}
            >
              Sign in
            </button>
            <button
              type="button"
              className={mode === 'signup' ? 'is-active' : ''}
              onClick={() => changeMode('signup')}
            >
              Create account
            </button>
          </div>

          <form className="bt-form" onSubmit={handleSubmit}>
            {mode === 'signup' ? (
              <label className="bt-label">
                Full name
                <input
                  className="bt-input"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  placeholder="Your full name"
                  required
                />
              </label>
            ) : null}

            <label className="bt-label">
              Email
              <input
                className="bt-input"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                placeholder="you@example.com"
                required
              />
            </label>

            <label className="bt-label">
              Password
              <input
                className="bt-input"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                placeholder={
                  mode === 'signup'
                    ? 'At least 6 characters'
                    : 'Your password'
                }
                required
              />
            </label>

            {error ? (
              <p className="bt-form-error" role="alert">
                {error}
              </p>
            ) : null}

            <button type="submit" className="bt-button is-block" disabled={busy}>
              {busy
                ? 'Please wait'
                : mode === 'signin'
                  ? 'Sign in'
                  : 'Create account'}
              <Icon name="arrow-right" size={17} />
            </button>
          </form>

        </section>

        <aside className="bt-panel bt-auth-benefits">
          <span className="bt-auth-icon">
            <Icon name="shield" size={28} />
          </span>
          <h2>Why create an account?</h2>
          <ul>
            <li>Keep your cart and wishlist on this device.</li>
            <li>Save delivery addresses for faster checkout.</li>
            <li>Follow every order from confirmation to delivery.</li>
            <li>Keep your order history and invoices in one place.</li>
          </ul>
          <Link to="/support/track-order" className="bt-inline-link">
            Track an order without signing in
          </Link>
        </aside>
      </div>
    </div>
  )
}

function OrderList({ orders, onReorder }) {
  const { db } = useCatalogQuery()
  const { cancelMutation } = useCheckoutMutations()
  const [expandedId, setExpandedId] = useState(null)
  const [cancelError, setCancelError] = useState('')

  if (!orders.length) {
    return (
      <div className="bt-panel bt-account-empty">
        <h2>No orders yet</h2>
        <p>Your orders will show up here after checkout.</p>
        <Link to="/categories" className="bt-button">
          Start shopping
          <Icon name="arrow-right" size={17} />
        </Link>
      </div>
    )
  }

  return (
    <div className="bt-order-list">
      {orders.map((order) => (
        <article className="bt-order-card" key={order.id}>
          <div className="bt-order-head">
            <div>
              <b>Order #{order.id}</b>
              <small>{order.date}</small>
            </div>
            <StatusPill status={order.status} />
          </div>

          <div className="bt-order-items">
            {(order.items || []).map((item) => (
              <span key={`${order.id}-${item.id}`}>
                {item.name}
                {Number(item.quantity) > 1 ? ` x${item.quantity}` : ''}
              </span>
            ))}
          </div>

          <div className="bt-order-foot">
            <div>
              <small>
                {order.items?.length || 0} product
                {(order.items?.length || 0) === 1 ? '' : 's'}
              </small>
              <b>{formatPrice(order.total, db.settings?.currency)}</b>
            </div>
            <div className="bt-inline-actions">
              <Link
                to={`/support/track-order?order=${order.id}&contact=${encodeURIComponent(
                  order.email,
                )}`}
                className="bt-button is-light is-small"
              >
                Track
              </Link>
              <button
                type="button"
                className="bt-button is-light is-small"
                onClick={() => setExpandedId(expandedId === order.id ? null : order.id)}
              >
                {expandedId === order.id ? 'Hide details' : 'Details'}
              </button>
              <button
                type="button"
                className="bt-button is-light is-small"
                onClick={() => onReorder(order)}
              >
                Reorder
              </button>
            </div>
          </div>
          {expandedId === order.id ? (
            <div className="bt-order-details">
              <div className="bt-summary-items">
                {(order.items || []).map((item) => (
                  <div className="bt-summary-item" key={`${order.id}-detail-${item.id}`}>
                    <span><b>{item.name}</b><small>Qty {item.quantity}</small></span>
                    <b>{formatPrice(item.lineTotal || item.price * item.quantity, db.settings?.currency)}</b>
                  </div>
                ))}
              </div>
              <div className="bt-confirmation-totals">
                <span>Subtotal <b>{formatPrice(order.subtotal, db.settings?.currency)}</b></span>
                <span>Discount <b>-{formatPrice(order.discount, db.settings?.currency)}</b></span>
                <span>Delivery <b>{formatPrice(order.deliveryFee, db.settings?.currency)}</b></span>
                <strong>Total <b>{formatPrice(order.total, db.settings?.currency)}</b></strong>
              </div>
              {['Pending', 'Processing'].includes(order.status) ? (
                <button
                  type="button"
                  className="bt-button is-danger is-small"
                  disabled={cancelMutation.isPending}
                  onClick={() => {
                    setCancelError('')
                    cancelMutation.mutate(order.id, {
                      onError: (requestError) => setCancelError(requestError.apiError?.message || requestError.message),
                    })
                  }}
                >
                  {cancelMutation.isPending ? 'Cancelling...' : 'Cancel order'}
                </button>
              ) : null}
              {cancelError ? <p className="bt-form-error" role="alert">{cancelError}</p> : null}
            </div>
          ) : null}
        </article>
      ))}
    </div>
  )
}

function AccountDashboard({ user }) {
  const { db } = useCatalogQuery()
  const { addresses } = useUser()
  const {
    signOut,
    wishlistCount,
    updateProfile,
    updatePassword,
    addAddress,
    removeAddress,
    addManyToCart,
  } = useCart()
  const navigate = useNavigate()
  const [tab, setTab] = useState('overview')
  const [profile, setProfile] = useState({
    name: user.name || '',
    phone: user.phone || '',
  })
  const [passwordForm, setPasswordForm] = useState({
    current: '',
    next: '',
  })
  const [profileMessage, setProfileMessage] = useState('')
  const [passwordMessage, setPasswordMessage] = useState('')
  const [profileError, setProfileError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [addressError, setAddressError] = useState('')
  const [address, setAddress] = useState({
    label: 'Home',
    phone: user.phone || '',
    address: '',
    division: '',
    district: '',
    upazila: '',
    ward: '',
  })
  const ordersQuery = useOrders(Boolean(user))
  const orders = ordersQuery.data || []
  const spent = orders
    .filter((order) => order.status !== 'Cancelled')
    .reduce((total, order) => total + (Number(order.total) || 0), 0)
  const currency = db.settings?.currency
  const divisions = BD_LOCATIONS
  const selectedDivision = divisions.find(
    (item) => item.name === address.division,
  )
  const districts = selectedDivision?.districts || []
  const selectedDistrict = districts.find(
    (item) => item.name === address.district,
  )
  const upazilas = selectedDistrict?.upazilas || []

  const tabs = [
    ['overview', 'Overview'],
    ['orders', `Orders (${orders.length})`],
    ['addresses', `Addresses (${addresses.length})`],
    ['profile', 'Profile'],
  ]

  function handleReorder(order) {
    const added = addManyToCart(
      (order.items || []).map((item) => ({
        id: item.id,
        quantity: item.quantity || 1,
      })),
    )
    if (added) navigate('/cart')
  }

  async function saveProfile(event) {
    event.preventDefault()
    setProfileError('')
    setProfileMessage('')

    if (profile.name.trim().length < 2) {
      setProfileError('Enter your full name.')
      return
    }

    try {
      await updateProfile({
        name: profile.name.trim(),
        phone: profile.phone.trim(),
      })
      setProfileMessage('Your details were updated.')
    } catch (error) {
      setProfileError(error.message)
    }
  }

  async function savePassword(event) {
    event.preventDefault()
    setPasswordError('')
    setPasswordMessage('')

    try {
      await updatePassword(passwordForm.current, passwordForm.next)
      setPasswordForm({ current: '', next: '' })
      setPasswordMessage('Your password was updated.')
    } catch (error) {
      setPasswordError(error.message)
    }
  }

  function changeDivision(value) {
    setAddress((current) => ({
      ...current,
      division: value,
      district: '',
      upazila: '',
      ward: '',
    }))
  }

  function changeDistrict(value) {
    setAddress((current) => ({
      ...current,
      district: value,
      upazila: '',
      ward: '',
    }))
  }

  async function saveAddress(event) {
    event.preventDefault()
    setAddressError('')

    if (
      !address.label.trim() ||
      !address.address.trim() ||
      !address.division ||
      !address.district ||
      !address.upazila
    ) {
      setAddressError('Complete the label, address and location fields.')
      return
    }

    try {
      await addAddress({
        ...address,
        label: address.label.trim(),
        phone: address.phone.trim(),
        address: address.address.trim(),
        ward: address.ward.trim(),
      })
      setAddress({
        label: 'Home',
        phone: user.phone || '',
        address: '',
        division: '',
        district: '',
        upazila: '',
        ward: '',
      })
    } catch (error) {
      setAddressError(error.message)
    }
  }

  return (
    <div className="bt-commerce-page">
      <div className="bt-account-head">
        <div>
          <p className="bt-eyebrow">My account</p>
          <h1>{user.name}</h1>
          <p>{user.email}</p>
        </div>
        <div className="bt-inline-actions">
          <Link to="/wishlist" className="bt-button is-light">
            <Icon name="heart" size={17} />
            Wishlist ({wishlistCount})
          </Link>
          <button type="button" className="bt-button" onClick={signOut}>
            Sign out
          </button>
        </div>
      </div>

      <div className="bt-tabs bt-account-tabs" role="tablist">
        {tabs.map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            className={tab === value ? 'is-active' : ''}
            onClick={() => setTab(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' ? (
        <div className="bt-account-overview">
          <div className="bt-account-stats">
            <div className="bt-panel">
              <small>Orders</small>
              <b>{orders.length}</b>
              <span>Lifetime orders</span>
            </div>
            <div className="bt-panel">
              <small>Total spent</small>
              <b>{formatPrice(spent, currency)}</b>
              <span>Excluding cancelled orders</span>
            </div>
            <div className="bt-panel">
              <small>Customer tier</small>
              <b>{tierFor(spent)}</b>
              <span>Based on completed spend</span>
            </div>
            <div className="bt-panel">
              <small>Saved products</small>
              <b>{wishlistCount}</b>
              <span>
                <Link to="/wishlist" className="bt-inline-link">
                  Open wishlist
                </Link>
              </span>
            </div>
          </div>

          <div className="bt-account-columns">
            <section className="bt-panel">
              <div className="bt-panel-heading">
                <h2>Recent orders</h2>
                <button
                  type="button"
                  className="bt-inline-link"
                  onClick={() => setTab('orders')}
                >
                  View all
                </button>
              </div>
              <OrderList orders={orders.slice(0, 3)} onReorder={handleReorder} />
            </section>

            <section className="bt-panel">
              <div className="bt-panel-heading">
                <h2>Saved address</h2>
                <button
                  type="button"
                  className="bt-inline-link"
                  onClick={() => setTab('addresses')}
                >
                  Manage
                </button>
              </div>
              {addresses.length ? (
                <address className="bt-address-card">
                  <b>{addresses[0].label}</b>
                  <span>{addresses[0].address}</span>
                  <span>
                    {[
                      addresses[0].upazila,
                      addresses[0].district,
                      addresses[0].division,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                  {addresses[0].phone ? (
                    <span>{addresses[0].phone}</span>
                  ) : null}
                </address>
              ) : (
                <p className="bt-muted-copy">No saved address yet.</p>
              )}
              <Link to="/support/track-order" className="bt-inline-link">
                Track any order
              </Link>
            </section>
          </div>
        </div>
      ) : null}

      {tab === 'orders' ? (
        <OrderList orders={orders} onReorder={handleReorder} />
      ) : null}

      {tab === 'addresses' ? (
        <div className="bt-account-columns">
          <section className="bt-panel">
            <div className="bt-panel-heading">
              <h2>Saved addresses</h2>
            </div>
            {addresses.length ? (
              <div className="bt-address-grid">
                {addresses.map((item) => (
                  <div className="bt-address-card" key={item.id}>
                    <b>{item.label}</b>
                    <span>{item.address}</span>
                    <span>
                      {[item.upazila, item.district, item.division]
                        .filter(Boolean)
                        .join(', ')}
                    </span>
                    {item.phone ? <span>{item.phone}</span> : null}
                    <button
                      type="button"
                      className="bt-text-button"
                      onClick={() => removeAddress(item.id)}
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="bt-muted-copy">No saved address yet.</p>
            )}
          </section>

          <section className="bt-panel bt-form">
            <h2>Add an address</h2>
            <label className="bt-label">
              Label
              <input
                className="bt-input"
                value={address.label}
                onChange={(event) =>
                  setAddress((current) => ({
                    ...current,
                    label: event.target.value,
                  }))
                }
                placeholder="Home, Office"
              />
            </label>
            <label className="bt-label">
              Mobile
              <input
                className="bt-input"
                value={address.phone}
                onChange={(event) =>
                  setAddress((current) => ({
                    ...current,
                    phone: event.target.value,
                  }))
                }
                placeholder="01XXXXXXXXX"
              />
            </label>
            <div className="bt-form-row">
              <label className="bt-label">
                Division
                <select
                  className="bt-input"
                  value={address.division}
                  onChange={(event) => changeDivision(event.target.value)}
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
                  value={address.district}
                  onChange={(event) => changeDistrict(event.target.value)}
                  disabled={!selectedDivision}
                >
                  <option value="">Choose district</option>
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
                  value={address.upazila}
                  onChange={(event) =>
                    setAddress((current) => ({
                      ...current,
                      upazila: event.target.value,
                    }))
                  }
                  disabled={!selectedDistrict}
                >
                  <option value="">Choose upazila</option>
                  {address.upazila && !upazilas.includes(address.upazila) ? (
                    <option value={address.upazila}>{address.upazila}</option>
                  ) : null}
                  {upazilas.map((upazila) => (
                    <option key={upazila} value={upazila}>
                      {upazila}
                    </option>
                  ))}
                </select>
              </label>
              <label className="bt-label">
                Ward / union
                <input
                  className="bt-input"
                  value={address.ward}
                  onChange={(event) =>
                    setAddress((current) => ({
                      ...current,
                      ward: event.target.value,
                    }))
                  }
                  placeholder="Optional"
                />
              </label>
            </div>
            <label className="bt-label">
              Address
              <textarea
                className="bt-input bt-textarea"
                rows="2"
                value={address.address}
                onChange={(event) =>
                  setAddress((current) => ({
                    ...current,
                    address: event.target.value,
                  }))
                }
                placeholder="House, road, block and nearby landmark"
              />
            </label>
            {addressError ? (
              <p className="bt-form-error" role="alert">
                {addressError}
              </p>
            ) : null}
            <button type="button" className="bt-button" onClick={saveAddress}>
              Add address
            </button>
          </section>
        </div>
      ) : null}

      {tab === 'profile' ? (
        <div className="bt-account-columns">
          <form className="bt-panel bt-form" onSubmit={saveProfile}>
            <h2>Personal details</h2>
            <label className="bt-label">
              Full name
              <input
                className="bt-input"
                value={profile.name}
                onChange={(event) =>
                  setProfile((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
              />
            </label>
            <label className="bt-label">
              Mobile
              <input
                className="bt-input"
                value={profile.phone}
                onChange={(event) =>
                  setProfile((current) => ({
                    ...current,
                    phone: event.target.value,
                  }))
                }
                placeholder="01XXXXXXXXX"
              />
            </label>
            <label className="bt-label">
              Email
              <input
                className="bt-input"
                value={user.email}
                disabled
              />
            </label>
            {profileError ? (
              <p className="bt-form-error" role="alert">
                {profileError}
              </p>
            ) : null}
            {profileMessage ? (
              <p className="bt-form-help" role="status">
                {profileMessage}
              </p>
            ) : null}
            <button type="submit" className="bt-button">
              Save details
            </button>
          </form>

          <form className="bt-panel bt-form" onSubmit={savePassword}>
            <h2>Change password</h2>
            <label className="bt-label">
              Current password
              <input
                className="bt-input"
                type="password"
                value={passwordForm.current}
                onChange={(event) =>
                  setPasswordForm((current) => ({
                    ...current,
                    current: event.target.value,
                  }))
                }
                autoComplete="current-password"
                required
              />
            </label>
            <label className="bt-label">
              New password
              <input
                className="bt-input"
                type="password"
                value={passwordForm.next}
                onChange={(event) =>
                  setPasswordForm((current) => ({
                    ...current,
                    next: event.target.value,
                  }))
                }
                autoComplete="new-password"
                placeholder="At least 6 characters"
                required
              />
            </label>
            {passwordError ? (
              <p className="bt-form-error" role="alert">
                {passwordError}
              </p>
            ) : null}
            {passwordMessage ? (
              <p className="bt-form-help" role="status">
                {passwordMessage}
              </p>
            ) : null}
            <button type="submit" className="bt-button">
              Update password
            </button>
          </form>
        </div>
      ) : null}
    </div>
  )
}

export default function AccountPage() {
  const { currentUser, isLoading } = useAuth()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const redirect = safeRedirect(searchParams.get('redirect'))

  useEffect(() => {
    if (currentUser && redirect !== '/account') {
      navigate(redirect, { replace: true })
    }
  }, [currentUser, navigate, redirect])

  if (isLoading) {
    return (
      <section className="bt-empty-state" aria-live="polite">
        <p>Checking your session...</p>
      </section>
    )
  }

  if (!currentUser) {
    return <AccountAuth redirect={redirect} />
  }

  return <AccountDashboard key={currentUser.id} user={currentUser} />
}
