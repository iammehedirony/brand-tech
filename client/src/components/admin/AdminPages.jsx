import { useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Link, useOutletContext } from 'react-router-dom'
import { useAuth } from '../../hooks/queries/useAuth'
import { useCatalogQuery } from '../../hooks/queries/useCatalogQuery'
import { useAdminReports } from '../../hooks/queries/useAdminResources'
import {
  updateAdminPaymentStatus,
  updateAdminProduct,
} from '../../lib/services/adminService'
import { queryKeys } from '../../lib/query/queryKeys'
import {
  appendLog,
  dateTimeLabel,
  downloadCsv,
  downloadJson,
  imageToDataUrl,
  money,
  today,
} from '../../lib/admin'
import Icon from '../ui/Icon'

function PageHead({ title, subtitle, children }) {
  return (
    <div className="bt-adm-head">
      <div>
        <h2>{title}</h2>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      {children ? <div className="bt-adm-head-actions">{children}</div> : null}
    </div>
  )
}

function Badge({ value }) {
  const text = String(value ?? '')
  const tone =
    text === 'Delivered' || text === 'Paid' || text === 'Published' || text === 'Notified'
      ? 'g'
      : text === 'Cancelled' || text === 'Refunded' || text === 'Out'
        ? 'r'
        : text === 'Pending' || text === 'Unpaid' || text === 'Awaiting verification' || text === 'Low'
          ? 'o'
          : 'b'
  return <span className={`bt-adm-badge ${tone}`}>{text || '-'}</span>
}

function productName(db, id) {
  return (db.products || []).find((product) => Number(product.id) === Number(id))?.name || 'Deleted product'
}

export function AdminInventory() {
  const { db } = useCatalogQuery()
  const { notify } = useOutletContext()
  const queryClient = useQueryClient()
  const [edits, setEdits] = useState({})
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const threshold = Number(db.settings?.lowStock || 5)

  const products = useMemo(() => {
    const term = query.trim().toLowerCase()
    return (db.products || [])
      .filter((product) => `${product.name} ${product.code} ${product.cat}`.toLowerCase().includes(term))
      .filter((product) => {
        const stock = edits[product.id] ?? product.stock
        if (filter === 'low') return Number(stock) > 0 && Number(stock) <= threshold
        if (filter === 'out') return Number(stock) <= 0
        return true
      })
      .slice()
      .sort((first, second) => Number(first.stock) - Number(second.stock))
  }, [db.products, edits, filter, query, threshold])

  const changed = Object.entries(edits).filter(([id, value]) => {
    const product = (db.products || []).find((item) => Number(item.id) === Number(id))
    return product && Number(product.stock) !== Number(value)
  })

  function setStock(id, value) {
    setEdits((current) => ({ ...current, [id]: value }))
  }

  async function save() {
    if (!changed.length) return
    try {
      await Promise.all(changed.map(([id, value]) => {
        const formData = new FormData()
        formData.append('stock', String(Math.max(0, Number(value) || 0)))
        return updateAdminProduct({ id, formData })
      }))
      await queryClient.invalidateQueries({ queryKey: queryKeys.catalog.snapshot })
      setEdits({})
      notify(`Stock saved for ${changed.length} product${changed.length === 1 ? '' : 's'}.`)
    } catch (error) {
      notify(error.apiError?.message || error.message)
    }
  }

  const low = (db.products || []).filter((product) => Number(product.stock) > 0 && Number(product.stock) <= threshold).length
  const out = (db.products || []).filter((product) => Number(product.stock) <= 0).length

  return (
    <>
      <PageHead title="Inventory" subtitle="Adjust stock without opening each product form.">
        <label className="bt-adm-search">
          <Icon name="search" size={14} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products..." />
        </label>
        <select
          className="bt-adm-btn lt"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          aria-label="Stock filter"
        >
          <option value="all">All stock</option>
          <option value="low">Low stock</option>
          <option value="out">Out of stock</option>
        </select>
        <button className="bt-adm-btn" type="button" onClick={save} disabled={!changed.length}>
          <Icon name="save" size={14} />
          Save {changed.length ? `${changed.length} change${changed.length === 1 ? '' : 's'}` : 'changes'}
        </button>
      </PageHead>

      <div className="bt-adm-stats">
        <div className="bt-adm-stat"><span>Products</span><b>{db.products?.length || 0}</b><small>Across the catalog</small></div>
        <div className="bt-adm-stat"><span>Low stock</span><b>{low}</b><small>At or below {threshold} units</small></div>
        <div className="bt-adm-stat"><span>Out of stock</span><b>{out}</b><small>Cannot be purchased</small></div>
        <div className="bt-adm-stat"><span>Inventory value</span><b>{money((db.products || []).reduce((sum, product) => sum + Number(product.stock || 0) * Number(product.price || 0), 0), db.settings)}</b><small>Retail value of current stock</small></div>
      </div>

      <div className="bt-adm-card">
        <div className="bt-adm-table-wrap">
          <table className="bt-adm-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => {
                const value = edits[product.id] ?? product.stock
                const stock = Number(value) || 0
                return (
                  <tr key={product.id} className="bt-adm-stock-row">
                    <td>
                      <span className="main">{product.name}</span>
                      <span className="sub">{product.code || `#${product.id}`}</span>
                    </td>
                    <td>{product.cat}</td>
                    <td>{money(product.price, db.settings)}</td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        value={value}
                        onChange={(event) => setStock(product.id, event.target.value)}
                        aria-label={`Stock for ${product.name}`}
                      />
                    </td>
                    <td>
                      <Badge value={stock <= 0 ? 'Out' : stock <= threshold ? 'Low' : 'In stock'} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {products.length ? null : <div className="bt-adm-empty">No products match this filter.</div>}
      </div>
    </>
  )
}

export function AdminPayments() {
  const { db } = useCatalogQuery()
  const { notify } = useOutletContext()
  const queryClient = useQueryClient()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const settings = db.settings || {}
  const orders = db.orders || []

  const rows = orders
    .filter((order) => filter === 'all' || order.payStatus === filter)
    .filter((order) => `${order.id} ${order.customer} ${order.email} ${order.pay?.trx || ''} ${order.pay?.method || ''}`.toLowerCase().includes(query.toLowerCase()))
    .slice()
    .sort((first, second) => Number(second.id) - Number(first.id))

  const total = orders.reduce((sum, order) => sum + Number(order.total || 0), 0)
  const paid = orders.filter((order) => order.payStatus === 'Paid').reduce((sum, order) => sum + Number(order.total || 0), 0)
  const awaiting = orders.filter((order) => order.payStatus === 'Awaiting verification')
  const outstanding = orders.filter((order) => order.payStatus === 'Unpaid')

  async function setPayStatus(order, payStatus) {
    const paymentStatus = {
      Unpaid: 'UNPAID',
      'Awaiting verification': 'AWAITING_VERIFICATION',
      Paid: 'PAID',
      Refunded: 'REFUNDED',
    }[payStatus] || payStatus
    try {
      await updateAdminPaymentStatus({ id: order.id, paymentStatus })
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.orders })
      notify(`Order #${order.id} marked ${payStatus.toLowerCase()}.`)
    } catch (error) {
      notify(error.apiError?.message || error.message)
    }
  }

  return (
    <>
      <PageHead title="Payments" subtitle="Verify bKash transactions and keep payment status in sync with orders.">
        <label className="bt-adm-search">
          <Icon name="search" size={14} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search order or TrxID..." />
        </label>
        <select className="bt-adm-btn lt" value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="all">All payments</option>
          <option value="Awaiting verification">Awaiting verification</option>
          <option value="Unpaid">Unpaid</option>
          <option value="Paid">Paid</option>
          <option value="Refunded">Refunded</option>
        </select>
      </PageHead>

      <div className="bt-adm-stats">
        <div className="bt-adm-stat"><span>Order value</span><b>{money(total, settings)}</b><small>{orders.length} orders</small></div>
        <div className="bt-adm-stat"><span>Collected</span><b>{money(paid, settings)}</b><small>{orders.filter((order) => order.payStatus === 'Paid').length} paid</small></div>
        <div className="bt-adm-stat"><span>Awaiting verification</span><b>{awaiting.length}</b><small>bKash or transfer receipts</small></div>
        <div className="bt-adm-stat"><span>Outstanding</span><b>{outstanding.length}</b><small>{money(outstanding.reduce((sum, order) => sum + Number(order.total || 0), 0), settings)} unpaid</small></div>
      </div>

      <div className="bt-adm-card">
        <div className="bt-adm-table-wrap">
          <table className="bt-adm-table">
            <thead>
              <tr><th>Order</th><th>Customer</th><th>Method</th><th>Transaction</th><th>Total</th><th>Payment</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {rows.map((order) => (
                <tr key={order.id}>
                  <td><span className="main">#{order.id}</span><span className="sub">{order.date}</span></td>
                  <td><span className="main">{order.customer}</span><span className="sub">{order.email}</span></td>
                  <td>{order.pay?.method || '-'}</td>
                  <td>{order.pay?.trx || <span className="sub">No TrxID</span>}</td>
                  <td><span className="main">{money(order.total, settings)}</span></td>
                  <td><Badge value={order.payStatus} /></td>
                  <td className="actions">
                    {order.payStatus !== 'Paid' ? (
                      <button className="bt-adm-btn sm lt" type="button" onClick={() => setPayStatus(order, 'Paid')}>
                        <Icon name="check" size={12} /> Mark paid
                      </button>
                    ) : null}
                    {order.payStatus === 'Paid' ? (
                      <button className="bt-adm-btn sm d" type="button" onClick={() => setPayStatus(order, 'Refunded')}>
                        Refund
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length ? null : <div className="bt-adm-empty">No payments match this filter.</div>}
      </div>
    </>
  )
}

export function AdminReports() {
  const { db } = useCatalogQuery()
  const { notify } = useOutletContext()
  const adminReports = useAdminReports({}, true)
  const settings = db.settings || {}
  const active = (db.orders || []).filter((order) => order.status !== 'Cancelled')
  const revenue = active.reduce((sum, order) => sum + Number(order.total || 0), 0)
  const average = active.length ? Math.round(revenue / active.length) : 0

  const categories = {}
  const products = {}
  active.forEach((order) => {
    ;(order.items || []).forEach((item) => {
      const product = (db.products || []).find((entry) => Number(entry.id) === Number(item.id))
      const category = product?.cat || 'Other'
      categories[category] = (categories[category] || 0) + Number(item.price || 0) * Number(item.quantity || 1)
      if (!products[item.name]) products[item.name] = { units: 0, revenue: 0 }
      products[item.name].units += Number(item.quantity || 1)
      products[item.name].revenue += Number(item.price || 0) * Number(item.quantity || 1)
    })
  })

  const categoryRows = Object.entries(categories).sort((first, second) => second[1] - first[1])
  const productRows = Object.entries(products).sort((first, second) => second[1].units - first[1].units)
  const serverSales = adminReports.sales.data?.report
  const serverProducts = adminReports.products.data?.products
  const reportRevenue = serverSales?.totals?.revenue ?? revenue
  const reportOrders = serverSales?.totals?.orders ?? active.length
  const maxCategory = Math.max(1, ...categoryRows.map((row) => row[1]))
  const statusCounts = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map((status) => [
    status,
    (db.orders || []).filter((order) => order.status === status).length,
  ])

  function exportReport() {
    const rows = [
      ['BrandTech report', today()],
      [],
      ['Metric', 'Value'],
      ['Revenue (excl. cancelled)', reportRevenue],
      ['Orders (excl. cancelled)', reportOrders],
      ['Average order', average],
      ['Customers', (db.users || []).filter((user) => user.role === 'customer').length],
      [],
      ['Revenue by category', 'BDT'],
      ...categoryRows,
      [],
      ['Top products', 'Units', 'Revenue'],
      ...productRows.map(([name, stats]) => [name, stats.units, stats.revenue]),
      [],
      ['Orders by status', 'Count'],
      ...statusCounts,
    ]
    downloadCsv(`brandtech-report-${today()}.csv`, rows)
    notify('Report downloaded as CSV.')
  }

  return (
    <>
      <PageHead title="Reports" subtitle="Revenue, order value and product performance at a glance.">
        <button className="bt-adm-btn" type="button" onClick={exportReport}>
          <Icon name="download" size={14} /> Download CSV
        </button>
      </PageHead>

      <div className="bt-adm-stats">
        <div className="bt-adm-stat"><span>Revenue</span><b>{money(reportRevenue, settings)}</b><small>Server report · excluding cancelled</small></div>
        <div className="bt-adm-stat"><span>Active orders</span><b>{reportOrders}</b><small>{db.orders?.length || 0} orders total</small></div>
        <div className="bt-adm-stat"><span>Average order</span><b>{money(average, settings)}</b><small>Across active orders</small></div>
        <div className="bt-adm-stat"><span>Customers</span><b>{(db.users || []).filter((user) => user.role === 'customer').length}</b><small>Registered customers</small></div>
      </div>
      {adminReports.sales.error || adminReports.products.error ? (
        <div className="bt-adm-login-note" role="alert">
          Some live report data is unavailable. Cached values are being shown.
        </div>
      ) : null}

      <div className="bt-adm-report-grid">
        <section className="bt-adm-panel">
          <div className="bt-adm-panel-head"><h3>Sales by category</h3><span className="bt-adm-badge b">{categoryRows.length} categories</span></div>
          <div className="bt-adm-bars">
            {categoryRows.length ? categoryRows.map(([name, value]) => (
              <div key={name}>
                <div className="bt-adm-bar-label"><span>{name}</span><b>{money(value, settings)}</b></div>
                <div className="bt-adm-bar"><i style={{ width: `${(value / maxCategory) * 100}%` }} /></div>
              </div>
            )) : <p className="bt-adm-empty">No sales yet.</p>}
          </div>
        </section>

        <section className="bt-adm-panel">
          <div className="bt-adm-panel-head"><h3>Orders by status</h3></div>
          <div className="bt-adm-bars">
            {statusCounts.map(([status, count]) => (
              <div key={status}>
                <div className="bt-adm-bar-label"><span>{status}</span><b>{count}</b></div>
                <div className="bt-adm-bar"><i style={{ width: `${(count / Math.max(1, db.orders?.length || 1)) * 100}%` }} /></div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="bt-adm-panel" style={{ marginTop: 14 }}>
        <div className="bt-adm-panel-head"><h3>Top products</h3><span className="bt-adm-badge b">{productRows.length} products sold</span></div>
        <div className="bt-adm-table-wrap">
          <table className="bt-adm-table">
            <thead><tr><th>#</th><th>Product</th><th>Units sold</th><th>Revenue</th></tr></thead>
            <tbody>
              {(serverProducts?.length
                ? serverProducts.map((item) => [item.name, { units: item.unitsSold, revenue: item.revenue }])
                : productRows
              ).slice(0, 12).map(([name, stats], index) => (
                <tr key={name}>
                  <td>{index + 1}</td>
                  <td><span className="main">{name}</span></td>
                  <td>{stats.units}</td>
                  <td><span className="main">{money(stats.revenue, settings)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          {productRows.length ? null : <div className="bt-adm-empty">No product sales yet.</div>}
        </div>
      </section>
    </>
  )
}

const SETTING_GROUPS = [
  {
    title: 'Store details',
    fields: [
      ['phone', 'Phone number'],
      ['adminEmail', 'Main admin email', 'email'],
      ['notice', 'Top bar message', 'text', 'wide'],
      ['address', 'Store address', 'text', 'wide'],
      ['wa', 'WhatsApp number', 'text'],
      ['bkash', 'bKash number', 'text'],
      ['currency', 'Currency symbol'],
    ],
  },
  {
    title: 'Delivery & stock',
    fields: [
      ['deliveryMode', 'Delivery mode', 'select', '', ['Free above order amount', 'Free for all orders', 'Charge all orders']],
      ['lowStock', 'Low stock threshold', 'number'],
      ['chargeDhaka', 'Dhaka delivery charge', 'number'],
      ['chargeOther', 'Other district charge', 'number'],
      ['freeOver', 'Free delivery above', 'number'],
    ],
  },
  {
    title: 'Homepage labels',
    fields: [
      ['brandTitle', 'Brand strip title'],
      ['flashTitle', 'Flash sale title'],
      ['flashEnd', 'Flash sale end (YYYY-MM-DD HH:mm)'],
      ['spotTag', 'Spotlight eyebrow'],
      ['spotSub', 'Spotlight subtitle', 'text', 'wide'],
      ['spotProduct', 'Spotlight product name', 'text', 'wide'],
    ],
  },
  {
    title: 'SEO',
    fields: [
      ['seoTitle', 'SEO title', 'text', 'wide'],
      ['seoDesc', 'Meta description', 'textarea', 'wide'],
    ],
  },
  {
    title: 'Analytics & tracking',
    fields: [
      ['ga4Id', 'Google Analytics 4', 'text', '', [], 'G-XXXXXXXXXX'],
      ['googleAdsId', 'Google Ads', 'text', '', [], 'AW-123456789'],
      ['gtmId', 'Google Tag Manager', 'text', '', [], 'GTM-XXXXXXX'],
      ['googleSiteVerification', 'Search Console token', 'text', 'wide'],
      ['metaPixelId', 'Meta Pixel ID', 'text', '', [], '123456789012345'],
    ],
  },
  {
    title: 'Social proof',
    fields: [
      ['statCustomers', 'Happy customers', 'number'],
      ['statOrders', 'Orders delivered', 'number'],
      ['signName', 'Signature label'],
      ['sign', 'Signature image URL', 'text', 'wide'],
    ],
  },
]

function SettingField({ field, value, onChange }) {
  const [key, label, type = 'text', size = '', options = [], placeholder = ''] = field
  const wide = size === 'wide'
  return (
    <label className={`bt-adm-field${wide ? ' wide' : ''}`}>
      <span>{label}</span>
      {type === 'textarea' ? (
        <textarea value={value ?? ''} onChange={(event) => onChange(key, event.target.value)} />
      ) : type === 'select' ? (
        <select value={value ?? ''} onChange={(event) => onChange(key, event.target.value)}>
          {options.map((option) => <option key={option}>{option}</option>)}
        </select>
      ) : (
        <input
          type={type}
          value={value ?? ''}
          placeholder={placeholder}
          onChange={(event) => onChange(key, event.target.value)}
        />
      )}
    </label>
  )
}

export function AdminSettings() {
  const { db, updateDb } = useCatalogQuery()
  const { currentUser } = useAuth()
  const { notify } = useOutletContext()
  const [form, setForm] = useState({ ...db.settings })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef(null)

  function set(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function validate() {
    const checks = [
      ['ga4Id', /^G-[A-Z0-9]+$/i, 'Google Analytics ID should look like G-XXXXXXXXXX.'],
      ['googleAdsId', /^AW-\d+$/i, 'Google Ads ID should look like AW-123456789.'],
      ['gtmId', /^GTM-[A-Z0-9]+$/i, 'Google Tag Manager ID should look like GTM-XXXXXXX.'],
      ['googleSiteVerification', /^[A-Za-z0-9_-]{20,200}$/, 'Search Console token format looks incorrect.'],
      ['metaPixelId', /^\d{5,20}$/, 'Meta Pixel ID must contain only its numeric ID.'],
    ]
    for (const [key, pattern, message] of checks) {
      const value = String(form[key] || '').trim()
      if (value && !pattern.test(value)) return message
    }
    return ''
  }

  function save(event) {
    event.preventDefault()
    const message = validate()
    if (message) {
      setError(message)
      return
    }
    setError('')
    setBusy(true)
    updateDb((currentDb) => ({
      ...currentDb,
      settings: { ...currentDb.settings, ...form },
      log: appendLog(currentDb, 'Updated store settings', currentUser),
    }))
    setBusy(false)
    notify('Store settings saved.')
  }

  async function uploadLogo(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      set('logo', await imageToDataUrl(file, 600, 0.9))
    } catch {
      setError('Could not read that image.')
    }
  }

  return (
    <>
      <PageHead title="Settings" subtitle="Store identity, delivery, analytics and storefront labels.">
        <button className="bt-adm-btn" type="submit" form="bt-settings-form" disabled={busy}>
          <Icon name="save" size={14} /> {busy ? 'Saving...' : 'Save settings'}
        </button>
      </PageHead>

      <form id="bt-settings-form" onSubmit={save}>
        {error ? <div className="bt-adm-card" style={{ marginBottom: 14, padding: 12, color: '#cf2e2e', fontSize: 11 }}>{error}</div> : null}
        <div className="bt-adm-settings-grid">
          <section className="bt-adm-panel">
            <h3>Store logo</h3>
            <div className="bt-adm-image-input">
              {form.logo ? <img src={form.logo} alt="" /> : <div className="none">No logo</div>}
              <div>
                <button className="bt-adm-btn lt sm" type="button" onClick={() => fileRef.current?.click()}>
                  <Icon name="upload" size={12} /> Upload logo
                </button>
                {form.logo ? <button className="bt-adm-btn sm d" type="button" style={{ marginLeft: 6 }} onClick={() => set('logo', '')}>Remove</button> : null}
                <input ref={fileRef} type="file" accept="image/*" hidden onChange={uploadLogo} />
                <small>Stored with the store settings.</small>
              </div>
            </div>
          </section>

          {SETTING_GROUPS.map((group) => (
            <section className="bt-adm-panel" key={group.title}>
              <h3>{group.title}</h3>
              <div className="bt-adm-settings-fields">
                {group.fields.map((field) => (
                  <SettingField key={field[0]} field={field} value={form[field[0]]} onChange={set} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </form>

      <section className="bt-adm-panel" style={{ marginTop: 14 }}>
        <h3>Store information</h3>
        <div className="bt-adm-inline" style={{ color: '#70717c', fontSize: 10.5, lineHeight: 1.9 }}>
          <span>Schema v{db.schemaVersion}</span>
          <span>·</span>
          <span>{db.products?.length || 0} products</span>
          <span>·</span>
          <span>{db.users?.length || 0} accounts</span>
          <span>·</span>
          <Link to="/admin/backup" style={{ color: '#ff6a00', fontWeight: 600 }}>Open backup & restore</Link>
        </div>
      </section>
    </>
  )
}

const HOME_LAYOUT_OPTIONS = {
  heroLayout: ['classic', 'minimal', 'split'],
  catStyle: ['tiles', 'chips', 'cards'],
  menuStyle: ['mega', 'simple', 'compact'],
  gridCols: ['auto', '3', '4', '5'],
  brandShow: ['both', 'logos', 'names'],
  brandStyle: ['marquee', 'grid', 'slider'],
  brandDir: ['left', 'right'],
  brandPause: ['yes', 'no'],
}

export function AdminHomepage() {
  const { db, updateDb } = useCatalogQuery()
  const { currentUser } = useAuth()
  const { notify } = useOutletContext()
  const [form, setForm] = useState({
    heroLayout: db.settings?.heroLayout || 'classic',
    catStyle: db.settings?.catStyle || 'tiles',
    menuStyle: db.settings?.menuStyle || 'mega',
    gridCols: db.settings?.gridCols || 'auto',
    brandTitle: db.settings?.brandTitle || 'Shop by brand',
    brandShow: db.settings?.brandShow || 'both',
    brandStyle: db.settings?.brandStyle || 'marquee',
    brandDir: db.settings?.brandDir || 'left',
    brandSpeed: db.settings?.brandSpeed || '34',
    brandPause: db.settings?.brandPause || 'yes',
    flashTitle: db.settings?.flashTitle || 'Flash sale',
    flashEnd: db.settings?.flashEnd || '',
    spotTag: db.settings?.spotTag || '',
    spotSub: db.settings?.spotSub || '',
    spotProduct: db.settings?.spotProduct || '',
  })

  const banners = (db.banners || []).slice().sort((first, second) => Number(first.order) - Number(second.order))
  const sections = (db.sections || []).slice().sort((first, second) => Number(first.order) - Number(second.order))
  const brands = (db.brands || []).slice().sort((first, second) => Number(first.order) - Number(second.order))

  function set(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function save() {
    updateDb((currentDb) => ({
      ...currentDb,
      settings: { ...currentDb.settings, ...form },
      log: appendLog(currentDb, 'Updated homepage layout', currentUser),
    }))
    notify('Homepage layout saved.')
  }

  function toggle(collection, row, key = 'active') {
    updateDb((currentDb) => ({
      ...currentDb,
      [collection]: (currentDb[collection] || []).map((item) =>
        Number(item.id) === Number(row.id) ? { ...item, [key]: item[key] === false } : item,
      ),
      log: appendLog(
        currentDb,
        `${row[key] === false ? 'Enabled' : 'Disabled'} ${collection.slice(0, -1)} “${row.title || row.name}” on the homepage`,
        currentUser,
      ),
    }))
    notify('Homepage content updated.')
  }

  function move(collection, row, direction) {
    const list = (db[collection] || []).slice().sort((first, second) => Number(first.order) - Number(second.order))
    const index = list.findIndex((item) => Number(item.id) === Number(row.id))
    const swap = list[index + direction]
    if (!swap) return
    updateDb((currentDb) => ({
      ...currentDb,
      [collection]: (currentDb[collection] || []).map((item) => {
        if (Number(item.id) === Number(row.id)) return { ...item, order: Number(swap.order) || index + direction + 1 }
        if (Number(item.id) === Number(swap.id)) return { ...item, order: Number(row.order) || index + 1 }
        return item
      }),
      log: appendLog(currentDb, `Reordered ${collection} on the homepage`, currentUser),
    }))
  }

  return (
    <>
      <PageHead title="Homepage" subtitle="Control the layout and every block shown on the storefront home page.">
        <button className="bt-adm-btn" type="button" onClick={save}>
          <Icon name="save" size={14} /> Save layout
        </button>
        <Link className="bt-adm-btn lt" to="/" target="_blank" rel="noreferrer">
          <Icon name="eye" size={14} /> Preview
        </Link>
      </PageHead>

      <div className="bt-adm-grid-2">
        <section className="bt-adm-panel">
          <h3 style={{ margin: '0 0 12px', fontSize: 12 }}>Homepage layout</h3>
          <div className="bt-adm-settings-fields">
            <label className="bt-adm-field"><span>Hero layout</span><select value={form.heroLayout} onChange={(e) => set('heroLayout', e.target.value)}>{HOME_LAYOUT_OPTIONS.heroLayout.map((v) => <option key={v}>{v}</option>)}</select></label>
            <label className="bt-adm-field"><span>Category style</span><select value={form.catStyle} onChange={(e) => set('catStyle', e.target.value)}>{HOME_LAYOUT_OPTIONS.catStyle.map((v) => <option key={v}>{v}</option>)}</select></label>
            <label className="bt-adm-field"><span>Menu style</span><select value={form.menuStyle} onChange={(e) => set('menuStyle', e.target.value)}>{HOME_LAYOUT_OPTIONS.menuStyle.map((v) => <option key={v}>{v}</option>)}</select></label>
            <label className="bt-adm-field"><span>Product grid</span><select value={form.gridCols} onChange={(e) => set('gridCols', e.target.value)}>{HOME_LAYOUT_OPTIONS.gridCols.map((v) => <option key={v}>{v}</option>)}</select></label>
            <label className="bt-adm-field"><span>Brand strip title</span><input value={form.brandTitle} onChange={(e) => set('brandTitle', e.target.value)} /></label>
            <label className="bt-adm-field"><span>Brand display</span><select value={form.brandShow} onChange={(e) => set('brandShow', e.target.value)}>{HOME_LAYOUT_OPTIONS.brandShow.map((v) => <option key={v}>{v}</option>)}</select></label>
            <label className="bt-adm-field"><span>Brand style</span><select value={form.brandStyle} onChange={(e) => set('brandStyle', e.target.value)}>{HOME_LAYOUT_OPTIONS.brandStyle.map((v) => <option key={v}>{v}</option>)}</select></label>
            <label className="bt-adm-field"><span>Brand direction</span><select value={form.brandDir} onChange={(e) => set('brandDir', e.target.value)}>{HOME_LAYOUT_OPTIONS.brandDir.map((v) => <option key={v}>{v}</option>)}</select></label>
            <label className="bt-adm-field"><span>Marquee speed</span><input type="number" value={form.brandSpeed} onChange={(e) => set('brandSpeed', e.target.value)} /></label>
            <label className="bt-adm-field"><span>Pause on hover</span><select value={form.brandPause} onChange={(e) => set('brandPause', e.target.value)}><option value="yes">Yes</option><option value="no">No</option></select></label>
            <label className="bt-adm-field"><span>Flash sale title</span><input value={form.flashTitle} onChange={(e) => set('flashTitle', e.target.value)} /></label>
            <label className="bt-adm-field"><span>Flash sale ends</span><input value={form.flashEnd} onChange={(e) => set('flashEnd', e.target.value)} placeholder="2026-10-23 19:41" /></label>
            <label className="bt-adm-field wide"><span>Spotlight eyebrow</span><input value={form.spotTag} onChange={(e) => set('spotTag', e.target.value)} /></label>
            <label className="bt-adm-field wide"><span>Spotlight subtitle</span><input value={form.spotSub} onChange={(e) => set('spotSub', e.target.value)} /></label>
            <label className="bt-adm-field wide"><span>Spotlight product</span><input value={form.spotProduct} onChange={(e) => set('spotProduct', e.target.value)} /></label>
          </div>
        </section>

        <section className="bt-adm-home-preview">
          <span className="bt-adm-badge o">Live preview</span>
          <h3 style={{ marginTop: 10 }}>{banners.find((banner) => banner.active !== false)?.title || 'Your hero headline'}</h3>
          <p>{banners.find((banner) => banner.active !== false)?.text || 'Add an active banner to control this area.'}</p>
          <div className="row"><i /><i /><i /><i /><i /><i /></div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
            <span className="bt-adm-badge g">{banners.filter((banner) => banner.active !== false).length} active banners</span>
            <span className="bt-adm-badge b">{sections.filter((section) => section.active !== false).length} active sections</span>
            <span className="bt-adm-badge o">{db.settings?.flashTitle || 'Flash sale'}</span>
          </div>
        </section>
      </div>

      <div className="bt-adm-report-grid" style={{ marginTop: 14 }}>
        <section className="bt-adm-panel">
          <div className="bt-adm-panel-head"><h3>Hero banners</h3><Link to="/admin/banners">Manage banners</Link></div>
          <div className="bt-adm-list">
            {banners.map((banner, index) => (
              <div className="bt-adm-list-row" key={banner.id}>
                <span className="grow"><b>{banner.title}</b><small>{banner.btn || 'No button'} · order {banner.order}</small></span>
                <button className="bt-adm-btn sm lt" type="button" onClick={() => move('banners', banner, -1)} disabled={!index}><Icon name="chevron-left" size={11} /></button>
                <button className="bt-adm-btn sm lt" type="button" onClick={() => move('banners', banner, 1)} disabled={index === banners.length - 1}><Icon name="chevron-right" size={11} /></button>
                <button className="bt-adm-btn sm lt" type="button" onClick={() => toggle('banners', banner)}>{banner.active === false ? 'Enable' : 'Disable'}</button>
              </div>
            ))}
            {banners.length ? null : <div className="bt-adm-empty">No banners yet.</div>}
          </div>
        </section>

        <section className="bt-adm-panel">
          <div className="bt-adm-panel-head"><h3>Product sections</h3><Link to="/admin/sections">Manage sections</Link></div>
          <div className="bt-adm-list">
            {sections.map((section, index) => (
              <div className="bt-adm-list-row" key={section.id}>
                <span className="grow"><b>{section.title}</b><small>{section.type}{section.value ? ` · ${section.value}` : ''} · {section.count} products</small></span>
                <button className="bt-adm-btn sm lt" type="button" onClick={() => move('sections', section, -1)} disabled={!index}><Icon name="chevron-left" size={11} /></button>
                <button className="bt-adm-btn sm lt" type="button" onClick={() => move('sections', section, 1)} disabled={index === sections.length - 1}><Icon name="chevron-right" size={11} /></button>
                <button className="bt-adm-btn sm lt" type="button" onClick={() => toggle('sections', section)}>{section.active === false ? 'Enable' : 'Disable'}</button>
              </div>
            ))}
            {sections.length ? null : <div className="bt-adm-empty">No sections yet.</div>}
          </div>
        </section>
      </div>

      <section className="bt-adm-panel" style={{ marginTop: 14 }}>
        <div className="bt-adm-panel-head"><h3>Brand strip</h3><Link to="/admin/brands">Manage brands</Link></div>
        <div className="bt-adm-table-wrap">
          <table className="bt-adm-table">
            <thead><tr><th>Brand</th><th>Products</th><th>Order</th><th>Visible</th><th /></tr></thead>
            <tbody>
              {brands.map((brand) => (
                <tr key={brand.id}>
                  <td><span className="main">{brand.name}</span></td>
                  <td>{(db.products || []).filter((product) => product.brand === brand.name).length}</td>
                  <td>{brand.order ?? '-'}</td>
                  <td><span className={`bt-adm-badge ${brand.show === false ? 'r' : 'g'}`}>{brand.show === false ? 'Hidden' : 'Visible'}</span></td>
                  <td className="actions">
                    <button className="bt-adm-btn sm lt" type="button" onClick={() => toggle('brands', brand, 'show')}>{brand.show === false ? 'Show' : 'Hide'}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}

export function AdminMedia() {
  const { db, updateDb } = useCatalogQuery()
  const { currentUser } = useAuth()
  const { notify } = useOutletContext()
  const [busy, setBusy] = useState(false)
  const [query, setQuery] = useState('')
  const media = db.media || []
  const rows = media.filter((item) => String(item.name || '').toLowerCase().includes(query.toLowerCase()))

  async function upload(event) {
    const files = [...(event.target.files || [])]
    event.target.value = ''
    if (!files.length) return
    setBusy(true)
    const additions = []
    try {
      for (const file of files) {
        additions.push({
          id: Date.now() + additions.length,
          name: file.name,
          data: await imageToDataUrl(file, 1000, 0.8),
        })
      }
      updateDb((currentDb) => ({
        ...currentDb,
        media: [...(currentDb.media || []), ...additions],
        log: appendLog(currentDb, `Uploaded ${additions.length} image${additions.length === 1 ? '' : 's'} to the media library`, currentUser),
      }))
      notify(`${additions.length} image${additions.length === 1 ? '' : 's'} uploaded.`)
    } catch {
      notify('Could not read one of those images.')
    } finally {
      setBusy(false)
    }
  }

  function remove(item) {
    if (!window.confirm(`Delete “${item.name}” from the media library?`)) return
    updateDb((currentDb) => ({
      ...currentDb,
      media: (currentDb.media || []).filter((entry) => Number(entry.id) !== Number(item.id)),
      log: appendLog(currentDb, `Deleted media “${item.name}”`, currentUser),
    }))
    notify('Image deleted.')
  }

  async function copy(item) {
    try {
      await navigator.clipboard.writeText(item.data)
      notify('Image data copied. Paste it into an image URL field.')
    } catch {
      notify('The browser could not copy this image. Open it in a new tab instead.')
    }
  }

  return (
    <>
      <PageHead title="Media library" subtitle="Upload reusable storefront imagery. Images are compressed before they are stored.">
        <label className="bt-adm-search">
          <Icon name="search" size={14} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search images..." />
        </label>
        <label className="bt-adm-btn" style={{ cursor: 'pointer' }}>
          <Icon name="upload" size={14} />
          {busy ? 'Uploading...' : 'Upload images'}
          <input type="file" accept="image/*" multiple hidden onChange={upload} disabled={busy} />
        </label>
      </PageHead>

      {rows.length ? (
        <div className="bt-adm-media-grid">
          {rows.map((item) => (
            <article className="bt-adm-media-card" key={item.id}>
              <img src={item.data} alt={item.name} />
              <div>
                <small title={item.name}>{item.name}</small>
                <button className="bt-adm-btn sm lt" type="button" onClick={() => copy(item)} title="Copy image data"><Icon name="copy" size={11} /></button>
                <button className="bt-adm-btn sm d" type="button" onClick={() => remove(item)} title="Delete"><Icon name="trash" size={11} /></button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="bt-adm-card"><div className="bt-adm-empty">{query ? 'No images match this search.' : 'No images yet. Upload the first one.'}</div></div>
      )}
    </>
  )
}

export function AdminBackup() {
  const { db, replaceDb } = useCatalogQuery()
  const { currentUser } = useAuth()
  const { notify } = useOutletContext()
  const inputRef = useRef(null)
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState('')
  const bytes = new Blob([JSON.stringify(db)]).size

  function exportAll() {
    downloadJson(`brandtech-backup-${today()}.json`, db)
    notify('Full backup downloaded.')
  }

  function chooseFile(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const reader = new FileReader()
    reader.onerror = () => setError('Could not read that file.')
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'))
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.products) || !Array.isArray(parsed.users)) {
          throw new Error('This does not look like a BrandTech backup.')
        }
        if (!parsed.users.some((user) => user.role && user.role !== 'customer')) {
          throw new Error('The backup has no staff account. Restore aborted.')
        }
        setError('')
        setPreview(parsed)
      } catch (err) {
        setPreview(null)
        setError(err.message || 'Invalid backup file.')
      }
    }
    reader.readAsText(file)
  }

  function restore() {
    if (!preview) return
    if (!window.confirm('Restore this backup? It replaces every current record, product and account.')) return
    replaceDb(preview)
    setPreview(null)
    notify('Backup restored. Reloading the admin panel...')
    window.setTimeout(() => window.location.reload(), 550)
  }

  return (
    <>
      <PageHead title="Backup & restore" subtitle="Download the complete store database or restore a previous export." />

      <div className="bt-adm-stats">
        <div className="bt-adm-stat"><span>Database size</span><b>{Math.round(bytes / 1024)} KB</b><small>Stored in this browser</small></div>
        <div className="bt-adm-stat"><span>Products</span><b>{db.products?.length || 0}</b><small>Catalog records</small></div>
        <div className="bt-adm-stat"><span>Orders</span><b>{db.orders?.length || 0}</b><small>Commerce records</small></div>
        <div className="bt-adm-stat"><span>Accounts</span><b>{db.users?.length || 0}</b><small>Customers and staff</small></div>
      </div>

      <div className="bt-adm-report-grid">
        <section className="bt-adm-panel">
          <h3 style={{ margin: '0 0 5px', fontSize: 13 }}>Download backup</h3>
          <p style={{ margin: '0 0 14px', color: '#70717c', fontSize: 10.5, lineHeight: 1.7 }}>
            Exports products, orders, users, content, settings and the activity log as one JSON file.
          </p>
          <button className="bt-adm-btn" type="button" onClick={exportAll}>
            <Icon name="download" size={14} /> Download full backup
          </button>
        </section>

        <section className="bt-adm-panel">
          <h3 style={{ margin: '0 0 5px', fontSize: 13 }}>Restore backup</h3>
          <p style={{ margin: '0 0 14px', color: '#70717c', fontSize: 10.5, lineHeight: 1.7 }}>
            Import a BrandTech JSON backup. Existing data will be replaced after confirmation.
          </p>
          <button className="bt-adm-btn lt" type="button" onClick={() => inputRef.current?.click()}>
            <Icon name="upload" size={14} /> Choose backup file
          </button>
          <input ref={inputRef} type="file" accept="application/json,.json" hidden onChange={chooseFile} />
          {error ? <p style={{ color: '#cf2e2e', fontSize: 10.5, margin: '12px 0 0' }}>{error}</p> : null}
          {preview ? (
            <div style={{ marginTop: 12, borderTop: '1px solid #e5e6eb', paddingTop: 12 }}>
              <p style={{ margin: '0 0 8px', color: '#55565f', fontSize: 10.5 }}>
                {preview.products.length} products · {preview.orders?.length || 0} orders · {preview.users.length} accounts
              </p>
              <button className="bt-adm-btn d" type="button" onClick={restore}>
                <Icon name="database" size={13} /> Restore this backup
              </button>
            </div>
          ) : null}
        </section>
      </div>

      <section className="bt-adm-panel" style={{ marginTop: 14 }}>
        <h3 style={{ margin: '0 0 10px', fontSize: 12 }}>Automatic safety</h3>
        <p style={{ margin: 0, color: '#70717c', fontSize: 10.5, lineHeight: 1.8 }}>
          Data is saved to browser storage after every change. Download a backup before importing
          products in bulk, replacing content, or clearing browser storage. Signed in as {currentUser.name}.
        </p>
      </section>
    </>
  )
}

export function AdminLog() {
  const { db, updateDb } = useCatalogQuery()
  const { notify } = useOutletContext()
  const [query, setQuery] = useState('')
  const rows = (db.log || [])
    .filter((entry) => `${entry.message || entry.action || entry.msg || ''} ${entry.user || entry.who || ''}`.toLowerCase().includes(query.toLowerCase()))

  function clear() {
    if (!window.confirm('Clear the activity log? This does not delete any products or orders.')) return
    updateDb((currentDb) => ({ ...currentDb, log: [] }))
    notify('Activity log cleared.')
  }

  function exportLog() {
    downloadCsv(`brandtech-activity-${today()}.csv`, [
      ['Date', 'User', 'Activity'],
      ...(db.log || []).map((entry) => [
        entry.date || entry.at || '',
        entry.user || entry.who || 'System',
        entry.message || entry.action || entry.msg || '',
      ]),
    ])
    notify('Activity log downloaded.')
  }

  return (
    <>
      <PageHead title="Activity log" subtitle="Every admin change is recorded here.">
        <label className="bt-adm-search">
          <Icon name="search" size={14} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search activity..." />
        </label>
        <button className="bt-adm-btn lt" type="button" onClick={exportLog}>
          <Icon name="download" size={14} /> Export
        </button>
        <button className="bt-adm-btn d" type="button" onClick={clear} disabled={!db.log?.length}>
          <Icon name="trash" size={14} /> Clear
        </button>
      </PageHead>

      <div className="bt-adm-card">
        <div className="bt-adm-table-wrap">
          <table className="bt-adm-table">
            <thead><tr><th>When</th><th>User</th><th>Activity</th></tr></thead>
            <tbody>
              {rows.map((entry) => (
                <tr key={entry.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{dateTimeLabel(entry.date || entry.at)}</td>
                  <td><span className="bt-adm-badge b">{entry.user || entry.who || 'System'}</span></td>
                  <td><span className="main">{entry.message || entry.action || entry.msg}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length ? null : <div className="bt-adm-empty">{query ? 'No activity matches this search.' : 'No activity recorded yet.'}</div>}
      </div>
    </>
  )
}

export function AdminAlerts() {
  const { db, updateDb } = useCatalogQuery()
  const { notify } = useOutletContext()
  const [filter, setFilter] = useState('all')
  const alerts = (db.alerts || [])
    .filter((alert) => filter === 'all' || (filter === 'waiting' ? !alert.done : alert.done))
    .slice()
    .sort((first, second) => Number(second.id) - Number(first.id))

  function mark(alert) {
    updateDb((currentDb) => ({
      ...currentDb,
      alerts: (currentDb.alerts || []).map((entry) =>
        Number(entry.id) === Number(alert.id) ? { ...entry, done: true, msg: entry.msg || 'Notified', at: today() } : entry,
      ),
    }))
    notify('Alert marked as notified.')
  }

  function remove(alert) {
    updateDb((currentDb) => ({
      ...currentDb,
      alerts: (currentDb.alerts || []).filter((entry) => Number(entry.id) !== Number(alert.id)),
    }))
    notify('Alert deleted.')
  }

  return (
    <>
      <PageHead title="Stock alerts" subtitle="Customers waiting for stock or a price drop.">
        <select className="bt-adm-btn lt" value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="all">All alerts</option>
          <option value="waiting">Waiting</option>
          <option value="notified">Notified</option>
        </select>
      </PageHead>

      <div className="bt-adm-card">
        <div className="bt-adm-table-wrap">
          <table className="bt-adm-table">
            <thead><tr><th>Product</th><th>Customer</th><th>Type</th><th>Target price</th><th>Status</th><th>Date</th><th /></tr></thead>
            <tbody>
              {alerts.map((alert) => {
                const customer = (db.users || []).find((user) => Number(user.id) === Number(alert.uid))
                return (
                  <tr key={alert.id}>
                    <td><span className="main">{productName(db, alert.pid)}</span></td>
                    <td>{customer?.name || 'Guest'}</td>
                    <td><span className="bt-adm-badge b">{alert.type || 'stock'}</span></td>
                    <td>{alert.price ? money(alert.price, db.settings) : '-'}</td>
                    <td><Badge value={alert.done ? 'Notified' : 'Waiting'} /></td>
                    <td>{alert.at || '-'}</td>
                    <td className="actions">
                      {alert.done ? null : <button className="bt-adm-btn sm lt" type="button" onClick={() => mark(alert)}>Mark notified</button>}
                      <button className="bt-adm-btn sm d" type="button" onClick={() => remove(alert)}><Icon name="trash" size={11} /></button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {alerts.length ? null : <div className="bt-adm-empty">No alerts in this view.</div>}
      </div>
    </>
  )
}
