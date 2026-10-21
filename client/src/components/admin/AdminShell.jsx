import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/queries/useAuth'
import { useAuthMutations } from '../../hooks/mutations/useAuthMutations'
import { useCatalogQuery } from '../../hooks/queries/useCatalogQuery'
import {
  ADMIN_NAV,
  canAccess,
  isStaff,
  moduleLabel,
  permissionsFor,
} from '../../lib/admin'
import Icon from '../ui/Icon'
import '../../styles/admin.css'

function AdminLogin({ customer }) {
  const { signIn, signOut } = useAuthMutations()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const user = await signIn({ email, password })
      if (!isStaff(user)) {
        signOut()
        throw new Error('This account is a customer account. Staff access is required.')
      }
    } catch (err) {
      setError(err.message || 'Could not sign in.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="bt-adm-login">
      <section className="bt-adm-login-art">
        <div className="mark">
          Brand<span>Tech</span> CMS
        </div>
        <h1>
          Run the store <em>without</em> touching the code.
        </h1>
        <p>
          Products, orders, inventory, offers and every storefront section live in one
          connected workspace.
        </p>
      </section>

      <section className="bt-adm-login-panel">
        <div className="bt-adm-login-card">
          <h2>Staff sign in</h2>
          <p>Use your BrandTech staff account to open the admin panel.</p>

          <form onSubmit={submit}>
            <label className="bt-adm-field">
              <span>Email address</span>
              <input
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@brandtech.com"
                required
                autoFocus
              />
            </label>
            <label className="bt-adm-field">
              <span>Password</span>
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Your password"
                required
              />
            </label>

            {error ? <div className="bt-adm-login-note" style={{ color: '#cf2e2e' }}>{error}</div> : null}

            <button className="bt-adm-btn" type="submit" disabled={busy}>
              <Icon name="shield" size={15} />
              {busy ? 'Signing in...' : 'Open admin panel'}
            </button>
          </form>

          {customer ? (
            <div className="bt-adm-login-note">
              Signed in as <b>{customer.name}</b> ({customer.email}). This is a customer
              account.{' '}
              <button
                type="button"
                onClick={signOut}
                style={{
                  border: 0,
                  background: 'none',
                  color: '#cf2e2e',
                  font: 'inherit',
                  fontWeight: 700,
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                Sign out
              </button>
            </div>
          ) : (
            <div className="bt-adm-login-note">
              Demo root account: <b>brandtechbd26@gmail.com</b> / <b>1234</b>. Staff accounts
              are managed from the Staff module.
            </div>
          )}

          <div style={{ marginTop: 14 }}>
            <Link to="/" style={{ color: '#70717c', fontSize: 10, textDecoration: 'none' }}>
              Back to the storefront
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

function Denied({ user, signOut }) {
  return (
    <div className="bt-admin">
      <div className="bt-adm-denied">
        <Icon name="shield" size={38} />
        <h2>No module access</h2>
        <p>
          {user.name} is signed in, but this account has no admin permissions. Ask an
          administrator to grant access from Staff accounts.
        </p>
        <div className="bt-adm-inline">
          <button className="bt-adm-btn lt" type="button" onClick={signOut}>
            <Icon name="out" size={14} />
            Sign out
          </button>
          <Link className="bt-adm-btn" to="/">
            View storefront
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function AdminShell() {
  const { signOut } = useAuthMutations()
  const { currentUser, isLoading } = useAuth()
  const { db } = useCatalogQuery()
  const location = useLocation()
  const [navOpen, setNavOpen] = useState(false)
  const [toast, setToast] = useState('')
  const timer = useRef(null)

  const section = location.pathname.split('/')[2] || 'dashboard'
  const staff = isStaff(currentUser)
  const adminAuthorized = Boolean(
    currentUser &&
      (currentUser.role === 'ADMIN' ||
        currentUser.role === 'admin' ||
        Number(currentUser.id) === 1),
  )
  const allowed = adminAuthorized && canAccess(currentUser, section)
  const firstAllowed =
    adminAuthorized &&
    (ADMIN_NAV.flatMap((group) => group.items).find(([key]) =>
      canAccess(currentUser, key),
    )?.[0] ||
      '')

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(''), 2600)
    return () => window.clearTimeout(timer.current)
  }, [toast])

  function notify(message) {
    setToast(message)
  }

  if (isLoading) {
    return (
      <div className="bt-admin">
        <div className="bt-adm-denied" aria-live="polite">
          <h2>Checking your session...</h2>
        </div>
      </div>
    )
  }

  if (!staff) return <AdminLogin customer={currentUser} />

  if (!currentUser || !firstAllowed) {
    return <Denied user={currentUser} signOut={signOut} />
  }

  const groups = ADMIN_NAV.map((group) => ({
    ...group,
    items: group.items.filter(([key]) => canAccess(currentUser, key)),
  })).filter((group) => group.items.length)

  const currentInfo = moduleLabel(section)
  const initials = String(currentUser.name || 'BT')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

  return (
    <div className="bt-admin">
      {navOpen ? (
        <button
          type="button"
          className="bt-admin-scrim"
          aria-label="Close admin navigation"
          onClick={() => setNavOpen(false)}
        />
      ) : null}

      <aside className={`bt-admin-sidebar${navOpen ? ' open' : ''}`}>
        <Link className="bt-admin-brand" to="/admin" onClick={() => setNavOpen(false)}>
          <span
            style={{
              display: 'grid',
              width: 30,
              height: 30,
              placeItems: 'center',
              borderRadius: 8,
              background: '#ff6a00',
              color: '#fff',
              fontSize: 15,
            }}
          >
            B
          </span>
          <div>
            Brand<span>Tech</span>
            <small>Admin workspace</small>
          </div>
        </Link>

        <nav className="bt-admin-nav" aria-label="Admin modules">
          {groups.map((group) => (
            <div key={group.label}>
              <div className="bt-admin-nav-group">{group.label}</div>
              {group.items.map(([key, label, icon]) => (
                <NavLink
                  key={key}
                  to={key === 'dashboard' ? '/admin' : `/admin/${key}`}
                  end={key === 'dashboard'}
                  onClick={() => setNavOpen(false)}
                  className={({ isActive }) =>
                    isActive || (key === section) ? 'on' : ''
                  }
                >
                  <Icon name={icon} size={15} />
                  {label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="bt-admin-side-foot">
          <Link to="/">
            <Icon name="pc" size={15} />
            View storefront
          </Link>
          <button type="button" onClick={signOut}>
            <Icon name="out" size={15} />
            Sign out
          </button>
        </div>
      </aside>

      <div className="bt-admin-main">
        <header className="bt-admin-top">
          <button
            type="button"
            className="bt-admin-menu"
            aria-label="Open admin navigation"
            onClick={() => setNavOpen(true)}
          >
            <Icon name="menu" size={19} />
          </button>
          <h1>
            {currentInfo}
            <small>
              {db.orders?.length || 0} orders · {db.products?.length || 0} products ·{' '}
              {permissionsFor(currentUser).length} modules
            </small>
          </h1>
          <div className="bt-admin-top-right">
            <Link
              to="/admin/settings"
              className="bt-adm-btn lt sm"
              title="Store settings"
              aria-label="Store settings"
            >
              <Icon name="settings" size={14} />
            </Link>
            <div className="bt-admin-user">
              <div className="bt-admin-avatar">{initials || 'BT'}</div>
              <div>
                <b>{currentUser.name}</b>
                <small>{currentUser.role}</small>
              </div>
            </div>
          </div>
        </header>

        <main className="bt-admin-content">
          {allowed ? (
            <Outlet context={{ notify }} />
          ) : (
            <div className="bt-adm-denied">
              <Icon name="shield" size={36} />
              <h2>Access denied</h2>
              <p>
                Your account does not have permission to open {currentInfo}. Choose another
                module from the sidebar.
              </p>
              <Link className="bt-adm-btn" to={`/admin/${firstAllowed}`}>
                Open {moduleLabel(firstAllowed)}
              </Link>
            </div>
          )}
        </main>
      </div>

      {toast ? (
        <div className="bt-adm-toast" role="status">
          <Icon name="check" size={16} />
          {toast}
        </div>
      ) : null}
    </div>
  )
}
