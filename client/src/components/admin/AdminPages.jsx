import { useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useOutletContext } from 'react-router-dom'
import { useCatalogQuery } from '../../hooks/queries/useCatalogQuery'
import { useAdminOrders } from '../../hooks/queries/useAdminResources'
import {
  updateAdminPaymentStatus,
  updateAdminProduct,
} from '../../lib/services/adminService'
import { queryKeys } from '../../lib/query/queryKeys'
import { money } from '../../lib/admin'
import { productCategoryNames } from '../../lib/catalog'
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
      : text === 'Cancelled' || text === 'Out'
        ? 'r'
        : text === 'Pending' || text === 'Unpaid' || text === 'Awaiting verification' || text === 'Low'
          ? 'o'
          : 'b'
  return <span className={`bt-adm-badge ${tone}`}>{text || '-'}</span>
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
      .filter((product) =>
        `${product.name} ${product.code} ${productCategoryNames(product).join(' ')}`
          .toLowerCase()
          .includes(term),
      )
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
                    <td>{productCategoryNames(product).join(', ')}</td>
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
  const adminOrders = useAdminOrders()
  const { notify } = useOutletContext()
  const queryClient = useQueryClient()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const settings = db.settings || {}
  const orders = adminOrders.data || []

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
    }[payStatus] || payStatus
    try {
      await updateAdminPaymentStatus({ id: order.id, paymentStatus })
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.orders })
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.order(order.id) })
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


