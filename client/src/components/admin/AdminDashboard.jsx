import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/queries/useAuth'
import { useCatalogQuery } from '../../hooks/queries/useCatalogQuery'
import { useAdminSummary } from '../../hooks/queries/useAdminResources'
import { canAccess, money } from '../../lib/admin'
import Icon from '../ui/Icon'

function buildDays(orders) {
  return Array.from({ length: 14 }, (_, index) => {
    const date = new Date()
    date.setHours(0, 0, 0, 0)
    date.setDate(date.getDate() - (13 - index))
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    const total = orders
      .filter((order) => order.date === key)
      .reduce((sum, order) => sum + Number(order.total || 0), 0)
    return {
      key,
      label: String(date.getDate()),
      title: date.toLocaleDateString('en-BD', { day: 'numeric', month: 'short' }),
      total,
    }
  })
}

function badge(status) {
  const tone =
    status === 'Delivered'
      ? 'g'
      : status === 'Cancelled'
        ? 'r'
        : status === 'Pending'
          ? 'o'
          : 'b'
  return <span className={`bt-adm-badge ${tone}`}>{status}</span>
}

export default function AdminDashboard() {
  const { db } = useCatalogQuery()
  const { currentUser } = useAuth()
  const summaryQuery = useAdminSummary(Boolean(currentUser))
  const settings = db.settings || {}
  const orders = db.orders || []
  const products = db.products || []
  const customers = (db.users || []).filter((user) => user.role === 'customer')
  const activeOrders = orders.filter((order) => order.status !== 'Cancelled')
  const revenue = activeOrders.reduce((sum, order) => sum + Number(order.total || 0), 0)
  const pending = orders.filter((order) => order.status === 'Pending').length
  const lowStock = products.filter(
    (product) => Number(product.stock) <= Number(settings.lowStock || 5),
  )
  const outOfStock = products.filter((product) => Number(product.stock) <= 0)
  const average = activeOrders.length ? Math.round(revenue / activeOrders.length) : 0
  const summary = summaryQuery.data

  const days = buildDays(activeOrders)
  const maxDay = Math.max(1, ...days.map((day) => day.total))

  const recent = orders.slice().sort((first, second) => Number(second.id) - Number(first.id)).slice(0, 6)

  const quick = [
    ['products', 'Add a product', 'box'],
    ['orders', 'Review orders', 'cart'],
    ['offers', 'Manage offers', 'sparkles'],
    ['settings', 'Store settings', 'settings'],
  ].filter(([key]) => canAccess(currentUser, key))

  return (
    <>
      <div className="bt-adm-head">
        <div>
          <h2>Welcome back, {String(currentUser.name || '').split(' ')[0]}.</h2>
          <p>Here is what is happening across BrandTech today.</p>
        </div>
        <div className="bt-adm-head-actions">
          <Link className="bt-adm-btn lt" to="/" target="_blank" rel="noreferrer">
            <Icon name="eye" size={14} />
            View storefront
          </Link>
          <Link className="bt-adm-btn" to="/admin/orders">
            <Icon name="cart" size={14} />
            Manage orders
          </Link>
        </div>
      </div>

      <div className="bt-adm-stats">
        <div className="bt-adm-stat">
          <span><Icon name="chart" size={11} /> Total revenue</span>
          <b>{money(summary?.sales?.revenue ?? revenue, settings)}</b>
          <small>Excluding cancelled orders</small>
        </div>
        <div className="bt-adm-stat">
          <span><Icon name="cart" size={11} /> Orders</span>
          <b>{summary?.orders?.total ?? orders.length}</b>
          <small>{summary?.orders?.statusBreakdown?.PENDING ?? pending} pending · {activeOrders.length} active</small>
        </div>
        <div className="bt-adm-stat">
          <span><Icon name="user" size={11} /> Customers</span>
          <b>{summary?.customers?.total ?? customers.length}</b>
          <small>{average ? `${money(average, settings)} average order` : 'No sales yet'}</small>
        </div>
        {summaryQuery.error ? (
          <div className="bt-adm-login-note" role="alert">
            Live dashboard metrics are unavailable. Showing cached catalog data.
          </div>
        ) : null}
        <div className="bt-adm-stat">
          <span><Icon name="alert" size={11} /> Stock attention</span>
          <b>{lowStock.length}</b>
          <small>{outOfStock.length} out of stock</small>
        </div>
      </div>

      <div className="bt-adm-grid-2">
        <section className="bt-adm-panel">
          <div className="bt-adm-panel-head">
            <h3>Sales · last 14 days</h3>
            <span className="bt-adm-badge g">{money(revenue, settings)} total</span>
          </div>
          <div className="bt-adm-chart">
            {days.map((day) => (
              <div
                className="bt-adm-chart-bar"
                key={day.key}
                title={`${day.title}: ${money(day.total, settings)}`}
              >
                <i style={{ height: `${Math.max(day.total ? 8 : 2, (day.total / maxDay) * 100)}%` }} />
                <small>{day.label}</small>
              </div>
            ))}
          </div>
        </section>

        <section className="bt-adm-panel">
          <div className="bt-adm-panel-head">
            <h3>Quick actions</h3>
          </div>
          <div className="bt-adm-quick">
            {quick.map(([key, label, icon]) => (
              <Link key={key} to={key === 'dashboard' ? '/admin' : `/admin/${key}`}>
                <Icon name={icon} size={15} />
                {label}
              </Link>
            ))}
          </div>

          <div className="bt-adm-panel-head" style={{ marginTop: 18 }}>
            <h3>Low stock</h3>
            <Link to="/admin/inventory">Open inventory</Link>
          </div>
          <div className="bt-adm-card" style={{ margin: '0 -16px -16px', border: 0, borderTop: '1px solid #e5e6eb', borderRadius: 0 }}>
            <div className="bt-adm-list">
              {lowStock.slice(0, 5).map((product) => (
                <div className="bt-adm-list-row" key={product.id}>
                  <span className="grow">
                    <b>{product.name}</b>
                    <small>{product.cat} · {product.brand || 'No brand'}</small>
                  </span>
                  <span className={`bt-adm-badge ${Number(product.stock) <= 0 ? 'r' : 'o'}`}>
                    {Number(product.stock) <= 0 ? 'Out' : `${product.stock} left`}
                  </span>
                </div>
              ))}
              {lowStock.length ? null : (
                <div className="bt-adm-list-row">
                  <span className="grow">
                    <b>Stock levels look healthy.</b>
                    <small>No products below the alert threshold.</small>
                  </span>
                  <span className="bt-adm-badge g">OK</span>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      <section className="bt-adm-panel" style={{ marginTop: 14 }}>
        <div className="bt-adm-panel-head">
          <h3>Recent orders</h3>
          <Link to="/admin/orders">View all orders</Link>
        </div>
        <div className="bt-adm-table-wrap">
          <table className="bt-adm-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Status</th>
                <th>Payment</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((order) => (
                <tr key={order.id}>
                  <td><span className="main">#{order.id}</span></td>
                  <td>
                    <span className="main">{order.customer}</span>
                    <span className="sub">{order.email}</span>
                  </td>
                  <td>{(order.items || []).length}</td>
                  <td><span className="main">{money(order.total, settings)}</span></td>
                  <td>{badge(order.status)}</td>
                  <td>{badge(order.payStatus)}</td>
                  <td>{order.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
