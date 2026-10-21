import { useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { useCart } from '../../hooks/useCart'
import { useCatalogQuery } from '../../hooks/queries/useCatalogQuery'
import {
  appendLog,
  getFields,
  money,
  moduleLabel,
  nextId,
  sortRows,
} from '../../lib/admin'
import Icon from '../ui/Icon'
import AdminForm from './AdminForm'

const SINGULAR = {
  products: 'product',
  categories: 'category',
  brands: 'brand',
  tags: 'tag',
  builder: 'builder step',
  orders: 'order',
  customers: 'customer',
  staff: 'staff account',
  coupons: 'coupon',
  offers: 'offer',
  promos: 'promo card',
  heroes: 'hero slide',
  banners: 'banner',
  sections: 'home section',
  pages: 'page',
  faqs: 'FAQ',
  testimonials: 'testimonial',
  showrooms: 'showroom',
  gallery: 'gallery item',
  purchases: 'purchase',
  suppliers: 'supplier',
  serials: 'serial number',
  reviews: 'review',
  questions: 'question',
}

const NO_ADD = new Set(['orders'])
const NO_DELETE = new Set(['orders'])

function collectionFor(section) {
  if (section === 'customers' || section === 'staff') return 'users'
  return section
}

function rowsFor(section, db) {
  const rows = db[collectionFor(section)] || []
  if (section === 'customers') return rows.filter((user) => user.role === 'customer')
  if (section === 'staff') return rows.filter((user) => user.role !== 'customer')
  return rows
}

function productName(db, id) {
  return (db.products || []).find((product) => Number(product.id) === Number(id))?.name || 'Deleted product'
}

function activeBadge(value) {
  return <span className={`bt-adm-badge ${value !== false ? 'g' : 'r'}`}>{value !== false ? 'Live' : 'Hidden'}</span>
}

function statusBadge(value) {
  const tone =
    value === 'Delivered' || value === 'Published' || value === 'Paid'
      ? 'g'
      : value === 'Cancelled' || value === 'Hidden'
        ? 'r'
        : value === 'Pending' || value === 'Unpaid' || value === 'Awaiting verification'
          ? 'o'
          : 'b'
  return <span className={`bt-adm-badge ${tone}`}>{value || '-'}</span>
}

function columnsFor(section, db, settings) {
  if (section === 'products') {
    return [
      {
        label: '',
        render: (row) =>
          row.images?.[0] ? (
            <img className="bt-adm-thumb" src={row.images[0]} alt="" />
          ) : (
            <span className="bt-adm-thumb icon">
              <Icon name={row.icon || 'pc'} size={17} />
            </span>
          ),
      },
      {
        label: 'Product',
        render: (row) => (
          <>
            <span className="main">{row.name}</span>
            <span className="sub">{row.code || `#${row.id}`}{row.part ? ` · ${row.part}` : ''}</span>
          </>
        ),
      },
      { label: 'Category', render: (row) => row.cat || '-' },
      { label: 'Brand', render: (row) => row.brand || '-' },
      { label: 'Price', render: (row) => money(row.flash ? row.flashPrice : row.price, settings) },
      {
        label: 'Stock',
        render: (row) => (
          <span className={`bt-adm-badge ${Number(row.stock) <= 0 ? 'r' : Number(row.stock) <= Number(settings.lowStock || 5) ? 'o' : 'g'}`}>
            {Number(row.stock) || 0}
          </span>
        ),
      },
      { label: 'Status', render: (row) => activeBadge(row.active) },
    ]
  }

  if (section === 'orders') {
    return [
      {
        label: 'Order',
        render: (row) => (
          <>
            <span className="main">#{row.id}</span>
            <span className="sub">{row.date}</span>
          </>
        ),
      },
      {
        label: 'Customer',
        render: (row) => (
          <>
            <span className="main">{row.customer}</span>
            <span className="sub">{row.email}</span>
          </>
        ),
      },
      { label: 'Items', render: (row) => (row.items || []).length },
      { label: 'Total', render: (row) => money(row.total, settings) },
      { label: 'Status', render: (row) => statusBadge(row.status) },
      { label: 'Payment', render: (row) => statusBadge(row.payStatus) },
      {
        label: 'Method',
        render: (row) => (
          <>
            <span>{row.pay?.method || '-'}</span>
            {row.pay?.trx ? <span className="sub">{row.pay.trx}</span> : null}
          </>
        ),
      },
    ]
  }

  if (section === 'customers') {
    return [
      {
        label: 'Customer',
        render: (row) => (
          <>
            <span className="main">{row.name}</span>
            <span className="sub">{row.email}</span>
          </>
        ),
      },
      { label: 'Phone', render: (row) => row.phone || '-' },
      {
        label: 'Orders',
        render: (row) => (db.orders || []).filter((order) => order.email === row.email).length,
      },
      {
        label: 'Spent',
        render: (row) =>
          money(
            (db.orders || [])
              .filter((order) => order.email === row.email && order.status !== 'Cancelled')
              .reduce((sum, order) => sum + Number(order.total || 0), 0),
            settings,
          ),
      },
      { label: 'Status', render: (row) => activeBadge(row.active) },
    ]
  }

  if (section === 'staff') {
    return [
      {
        label: 'Staff member',
        render: (row) => (
          <>
            <span className="main">{row.name}</span>
            <span className="sub">{row.email}</span>
          </>
        ),
      },
      { label: 'Role', render: (row) => <span className={`bt-adm-badge ${row.role === 'admin' ? 'o' : 'b'}`}>{row.role}</span> },
      { label: 'Modules', render: (row) => `${(row.perms || []).length || 'All'} access` },
      { label: 'Status', render: (row) => activeBadge(row.active) },
    ]
  }

  if (section === 'categories') {
    return [
      {
        label: 'Category',
        render: (row) => (
          <span className="bt-adm-inline">
            <span className="bt-adm-thumb icon"><Icon name={row.icon || 'pc'} size={16} /></span>
            <span className="main">{row.name}</span>
          </span>
        ),
      },
      {
        label: 'Products',
        render: (row) => (db.products || []).filter((product) => product.cat === row.name).length,
      },
    ]
  }

  if (section === 'brands') {
    return [
      {
        label: 'Brand',
        render: (row) => (
          <span className="bt-adm-inline">
            {row.logo ? <img className="bt-adm-thumb" src={row.logo} alt="" /> : <span className="bt-adm-thumb icon"><Icon name="tag" size={15} /></span>}
            <span className="main">{row.name}</span>
          </span>
        ),
      },
      {
        label: 'Products',
        render: (row) => (db.products || []).filter((product) => product.brand === row.name).length,
      },
      { label: 'Order', render: (row) => row.order ?? '-' },
    ]
  }

  if (section === 'tags') {
    return [
      { label: 'Tag', render: (row) => <span className="main">{row.name}</span> },
      {
        label: 'Products',
        render: (row) => (db.products || []).filter((product) => product.tag === row.name).length,
      },
    ]
  }

  if (section === 'builder') {
    return [
      {
        label: 'Step',
        render: (row) => (
          <span className="bt-adm-inline">
            <span className="bt-adm-thumb icon"><Icon name={row.icon || 'cpu'} size={16} /></span>
            <span className="main">{row.name}</span>
          </span>
        ),
      },
      {
        label: 'Products',
        render: (row) => (db.products || []).filter((product) => product.part === row.name).length,
      },
      { label: 'Max', render: (row) => row.max || 1 },
    ]
  }

  if (section === 'coupons') {
    return [
      { label: 'Code', render: (row) => <span className="main">{row.code}</span> },
      { label: 'Discount', render: (row) => `${row.percent}%` },
      { label: 'Status', render: (row) => activeBadge(row.active) },
    ]
  }

  if (section === 'offers') {
    return [
      {
        label: '',
        render: (row) =>
          row.logo ? <img className="bt-adm-thumb" src={row.logo} alt="" /> : <span className="bt-adm-thumb icon"><Icon name="sparkles" size={16} /></span>,
      },
      {
        label: 'Offer',
        render: (row) => (
          <>
            <span className="main">{row.name}</span>
            <span className="sub">{row.tag || row.desc?.slice(0, 44) || '-'}</span>
          </>
        ),
      },
      { label: 'Category', render: (row) => row.cat || '-' },
      { label: 'Price', render: (row) => money(row.price, settings) },
      { label: 'Ends', render: (row) => row.end || '-' },
      { label: 'Status', render: (row) => activeBadge(row.active) },
    ]
  }

  if (section === 'promos') {
    return [
      {
        label: 'Promo',
        render: (row) => (
          <>
            <span className="main">{row.title}</span>
            <span className="sub">{row.tag || row.btn || '-'}</span>
          </>
        ),
      },
      { label: 'Style', render: (row) => `${row.kind || 'side'} · ${row.bg || 'orange'}` },
      { label: 'Order', render: (row) => row.order ?? '-' },
      { label: 'Status', render: (row) => activeBadge(row.active) },
    ]
  }

  if (section === 'heroes') {
    return [
      { label: 'Headline', render: (row) => <span className="main">{row.title}</span> },
      { label: 'Align', render: (row) => row.align || 'left' },
      { label: 'Order', render: (row) => row.order ?? '-' },
      { label: 'Status', render: (row) => activeBadge(row.active) },
    ]
  }

  if (section === 'banners') {
    return [
      {
        label: 'Banner',
        render: (row) => (
          <>
            <span className="main">{row.title}</span>
            <span className="sub">{row.text?.slice(0, 60) || '-'}</span>
          </>
        ),
      },
      { label: 'Link', render: (row) => row.link || '-' },
      { label: 'Order', render: (row) => row.order ?? '-' },
      { label: 'Status', render: (row) => activeBadge(row.active) },
    ]
  }

  if (section === 'sections') {
    return [
      { label: 'Section', render: (row) => <span className="main">{row.title}</span> },
      {
        label: 'Source',
        render: (row) => (
          <>
            <span>{row.type}</span>
            <span className="sub">{row.value || '-'}</span>
          </>
        ),
      },
      { label: 'Products', render: (row) => row.count ?? '-' },
      { label: 'Order', render: (row) => row.order ?? '-' },
      { label: 'Status', render: (row) => activeBadge(row.active) },
    ]
  }

  if (section === 'pages') {
    return [
      { label: 'Page', render: (row) => <span className="main">{row.title}</span> },
      { label: 'Key', render: (row) => <code>{row.key}</code> },
      { label: 'Content', render: (row) => `${String(row.body || '').length} characters` },
    ]
  }

  if (section === 'faqs') {
    return [
      { label: 'Question', render: (row) => <span className="main">{row.q}</span> },
      { label: 'Answer', render: (row) => String(row.a || '').slice(0, 90) },
      { label: 'Order', render: (row) => row.order ?? '-' },
      { label: 'Status', render: (row) => activeBadge(row.active) },
    ]
  }

  if (section === 'testimonials') {
    return [
      { label: 'Customer', render: (row) => <><span className="main">{row.name}</span><span className="sub">{row.role || '-'}</span></> },
      { label: 'Rating', render: (row) => `${row.rating || 0} / 5` },
      { label: 'Quote', render: (row) => String(row.text || '').slice(0, 90) },
      { label: 'Status', render: (row) => activeBadge(row.active) },
    ]
  }

  if (section === 'showrooms') {
    return [
      { label: 'Showroom', render: (row) => <span className="main">{row.name}</span> },
      { label: 'Phone', render: (row) => row.phone || '-' },
      { label: 'Address', render: (row) => row.address || '-' },
      { label: 'Hours', render: (row) => row.hours || '-' },
    ]
  }

  if (section === 'gallery') {
    return [
      {
        label: '',
        render: (row) => row.logo ? <img className="bt-adm-thumb" src={row.logo} alt="" /> : <span className="bt-adm-thumb icon"><Icon name="image" size={15} /></span>,
      },
      { label: 'Caption', render: (row) => <span className="main">{row.title}</span> },
      { label: 'Order', render: (row) => row.order ?? '-' },
      { label: 'Status', render: (row) => activeBadge(row.active) },
    ]
  }

  if (section === 'purchases') {
    return [
      { label: 'Date', render: (row) => row.date || '-' },
      { label: 'Supplier', render: (row) => row.supplier || '-' },
      { label: 'Product', render: (row) => row.product || '-' },
      { label: 'Qty', render: (row) => row.qty },
      { label: 'Unit cost', render: (row) => money(row.cost, settings) },
      { label: 'Total', render: (row) => money(Number(row.qty) * Number(row.cost), settings) },
    ]
  }

  if (section === 'suppliers') {
    return [
      { label: 'Supplier', render: (row) => <span className="main">{row.name}</span> },
      { label: 'Phone', render: (row) => row.phone || '-' },
      { label: 'Email', render: (row) => row.email || '-' },
      { label: 'Note', render: (row) => row.note || '-' },
    ]
  }

  if (section === 'serials') {
    return [
      { label: 'Serial', render: (row) => <span className="main">{row.serial}</span> },
      { label: 'Product', render: (row) => row.product || productName(db, row.pid) },
      { label: 'Customer', render: (row) => row.customer || '-' },
      { label: 'Sold', render: (row) => row.date || '-' },
      { label: 'Warranty', render: (row) => `${row.months || 0} months` },
    ]
  }

  if (section === 'reviews') {
    return [
      {
        label: 'Review',
        render: (row) => (
          <>
            <span className="main">{productName(db, row.pid)}</span>
            <span className="sub">by {row.user} · {row.date}</span>
          </>
        ),
      },
      { label: 'Rating', render: (row) => `${row.rating || 0} / 5` },
      { label: 'Text', render: (row) => String(row.text || '').slice(0, 80) },
      { label: 'Status', render: (row) => statusBadge(row.status) },
    ]
  }

  if (section === 'questions') {
    return [
      {
        label: 'Question',
        render: (row) => (
          <>
            <span className="main">{productName(db, row.pid)}</span>
            <span className="sub">by {row.user} · {row.date}</span>
          </>
        ),
      },
      { label: 'Question', render: (row) => String(row.q || '').slice(0, 90) },
      { label: 'Answer', render: (row) => (row.answer ? <span className="bt-adm-badge g">Answered</span> : <span className="bt-adm-badge o">Waiting</span>) },
    ]
  }

  return [
    { label: 'Name', render: (row) => <span className="main">{row.name || row.title || row.id}</span> },
    { label: 'Date', render: (row) => row.date || '-' },
  ]
}

export default function AdminCollection({ section }) {
  const { db, updateDb } = useCatalogQuery()
  const { currentUser } = useCart()
  const { notify } = useOutletContext()
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null)
  const [formOpen, setFormOpen] = useState(false)

  const rows = useMemo(() => sortRows(rowsFor(section, db), section), [db, section])
  const columns = useMemo(() => columnsFor(section, db, db.settings), [db, section])
  const label = moduleLabel(section)
  const singular = SINGULAR[section] || section

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return rows
    return rows.filter((row) => {
      const extra =
        section === 'reviews' || section === 'questions' || section === 'serials'
          ? productName(db, row.pid)
          : ''
      return `${JSON.stringify(row)} ${extra}`.toLowerCase().includes(term)
    })
  }, [db, query, rows, section])

  function openNew() {
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(row) {
    setEditing(row)
    setFormOpen(true)
  }

  function saveRecord(record) {
    const collection = collectionFor(section)
    const email = String(record.email || '').trim().toLowerCase()
    if (collection === 'users' && email) {
      const duplicate = (db.users || []).some(
        (user) =>
          String(user.email || '').trim().toLowerCase() === email &&
          Number(user.id) !== Number(record.id),
      )
      if (duplicate) throw new Error('This email address is already used by another account.')
    }

    updateDb((currentDb) => {
      const list = currentDb[collection] || []
      const existing = list.find((row) => Number(row.id) === Number(record.id))
      let nextRecord

      if (existing) {
        nextRecord = { ...existing, ...record, id: existing.id }
      } else {
        nextRecord = {
          ...record,
          id: nextId(list),
          ...(section === 'products' && !record.code ? { code: `BT-${Date.now().toString().slice(-6)}` } : {}),
        }
      }

      if (section === 'orders' && existing) {
        const previous = existing.status
        if (record.status && record.status !== previous) {
          nextRecord.history = [
            ...(existing.history || []),
            { s: record.status, t: Date.now(), by: currentUser.name },
          ]
        }
      }

      let nextList = existing
        ? list.map((row) => (Number(row.id) === Number(existing.id) ? nextRecord : row))
        : [...list, nextRecord]

      const patch = { [collection]: nextList }

      if (
        existing &&
        nextRecord.name !== existing.name &&
        ['categories', 'brands', 'tags', 'builder'].includes(section)
      ) {
        const key = section === 'builder' ? 'part' : section === 'categories' ? 'cat' : section === 'brands' ? 'brand' : 'tag'
        patch.products = (currentDb.products || []).map((product) =>
          product[key] === existing.name ? { ...product, [key]: nextRecord.name } : product,
        )
      }

      patch.log = appendLog(
        currentDb,
        `${existing ? 'Updated' : 'Added'} ${singular} “${nextRecord.name || nextRecord.title || nextRecord.code || nextRecord.id}”`,
        currentUser,
      )
      return { ...currentDb, ...patch }
    })

    setFormOpen(false)
    notify(`${singular.charAt(0).toUpperCase()}${singular.slice(1)} ${record.id ? 'updated' : 'added'}.`)
  }

  function removeRecord(row) {
    const root = section === 'staff' && Number(row.id) === 1
    const self = section === 'staff' && Number(row.id) === Number(currentUser.id)
    if (root || self) {
      notify('The root admin and your own account cannot be deleted.')
      return
    }
    const name = row.name || row.title || row.code || row.id
    if (!window.confirm(`Delete ${singular} “${name}”? This cannot be undone.`)) return

    const collection = collectionFor(section)
    updateDb((currentDb) => ({
      ...currentDb,
      [collection]: (currentDb[collection] || []).filter(
        (item) => Number(item.id) !== Number(row.id),
      ),
      log: appendLog(currentDb, `Deleted ${singular} “${name}”`, currentUser),
    }))
    notify(`${name} deleted.`)
  }

  function toggleActive(row) {
    if (section === 'orders') return
    const collection = collectionFor(section)
    updateDb((currentDb) => ({
      ...currentDb,
      [collection]: (currentDb[collection] || []).map((item) =>
        Number(item.id) === Number(row.id)
          ? { ...item, active: item.active === false }
          : item,
      ),
      log: appendLog(
        currentDb,
        `${row.active === false ? 'Published' : 'Hid'} ${singular} “${row.name || row.title || row.code || row.id}”`,
        currentUser,
      ),
    }))
    notify(row.active === false ? 'Published on the storefront.' : 'Hidden from the storefront.')
  }

  const canToggle = section !== 'orders' && getFields(section, db).some((field) => field.key === 'active')

  return (
    <>
      <div className="bt-adm-head">
        <div>
          <h2>{label}</h2>
          <p>
            {filtered.length} {filtered.length === 1 ? 'record' : 'records'}
            {query ? ` matching “${query}”` : ''}.
          </p>
        </div>
        <div className="bt-adm-head-actions">
          <label className="bt-adm-search">
            <Icon name="search" size={14} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Search ${label.toLowerCase()}...`}
              aria-label={`Search ${label}`}
            />
          </label>
          {NO_ADD.has(section) ? null : (
            <button className="bt-adm-btn" type="button" onClick={openNew}>
              <Icon name="plus" size={14} />
              Add {singular}
            </button>
          )}
        </div>
      </div>

      <div className="bt-adm-card">
        {filtered.length ? (
          <div className="bt-adm-table-wrap">
            <table className="bt-adm-table">
              <thead>
                <tr>
                  {columns.map((column, index) => (
                    <th key={`${column.label}-${index}`}>{column.label}</th>
                  ))}
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={`${section}-${row.id}`}>
                    {columns.map((column, index) => (
                      <td key={`${column.label}-${index}`}>{column.render(row)}</td>
                    ))}
                    <td className="actions">
                      {canToggle ? (
                        <button
                          className="bt-adm-btn sm lt"
                          type="button"
                          onClick={() => toggleActive(row)}
                          title={row.active === false ? 'Publish' : 'Hide'}
                        >
                          <Icon name={row.active === false ? 'eye' : 'x'} size={12} />
                        </button>
                      ) : null}
                      <button className="bt-adm-btn sm lt" type="button" onClick={() => openEdit(row)}>
                        <Icon name="edit" size={12} />
                        Edit
                      </button>
                      {NO_DELETE.has(section) ||
                      (section === 'staff' && (Number(row.id) === 1 || Number(row.id) === Number(currentUser.id))) ? null : (
                        <button className="bt-adm-btn sm d" type="button" onClick={() => removeRecord(row)}>
                          <Icon name="trash" size={12} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bt-adm-empty">
            {query
              ? 'No records match this search.'
              : `No ${label.toLowerCase()} yet. ${NO_ADD.has(section) ? '' : `Add the first ${singular}.`}`}
          </div>
        )}
      </div>

      {formOpen ? (
        <AdminForm
          section={section}
          record={editing}
          db={db}
          onClose={() => setFormOpen(false)}
          onSave={saveRecord}
          title={`${editing ? 'Edit' : 'Add'} ${singular}`}
        />
      ) : null}
    </>
  )
}
