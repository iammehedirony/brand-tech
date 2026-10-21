import { useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../hooks/queries/useAuth'
import { useAdminProducts } from '../../hooks/queries/useAdminResources'
import { useCatalogQuery } from '../../hooks/queries/useCatalogQuery'
import {
  getFields,
  money,
  moduleLabel,
  sortRows,
} from '../../lib/admin'
import Icon from '../ui/Icon'
import AdminForm from './AdminForm'
import {
  createAdminBanner,
  createAdminBrand,
  createAdminCategory,
  createAdminCoupon,
  createAdminFaq,
  createAdminProduct,
  deleteAdminBanner,
  deleteAdminBrand,
  deleteAdminCategory,
  deleteAdminFaq,
  deleteAdminOffer,
  deleteAdminCoupon,
  deleteAdminProduct,
  createAdminOffer,
  updateAdminBanner,
  updateAdminBrand,
  updateAdminCategory,
  updateAdminCoupon,
  updateAdminFaq,
  updateAdminOffer,
  updateAdminOrderStatus,
  updateAdminPaymentStatus,
  updateAdminProduct,
  updateAdminProductStatus,
} from '../../lib/services/adminService'
import { queryKeys } from '../../lib/query/queryKeys'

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

const backendSections = new Set([
  'products',
  'categories',
  'brands',
  'banners',
  'faqs',
  'offers',
  'coupons',
  'orders',
])

function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`
}

function builderPart(value) {
  const map = {
    CPU: 'CPU',
    'CPU Cooler': 'COOLER',
    Cooler: 'COOLER',
    Motherboard: 'MOTHERBOARD',
    RAM: 'MEMORY',
    Memory: 'MEMORY',
    Storage: 'STORAGE',
    'Graphics Card': 'GPU',
    GPU: 'GPU',
    'Power Supply': 'PSU',
    Casing: 'CASE',
    Case: 'CASE',
  }
  return map[value] || value || 'OTHER'
}

const REMOTE_IMAGE = /^https?:\/\//i

function dataUrlToFile(dataUrl, filename) {
  const [header, encoded] = String(dataUrl).split(',')
  const mime = header.match(/data:(.*?)(;|$)/)?.[1] || 'image/webp'
  const binary = atob(encoded || '')
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return new File([bytes], filename, { type: mime })
}

function taxonomyFormData(record, section, files = {}) {
  const formData = new FormData()
  formData.append('name', record.name || '')
  formData.append('slug', record.slug || slugify(record.name))
  formData.append('active', String(record.active !== false))
  if (section !== 'brands') {
    formData.append('description', record.description || '')
  }
  if (files.logo) formData.append('image', files.logo)
  return formData
}

function productFormData(record, db) {
  const category = (db.categories || []).find((item) => item.name === record.cat)
  const brand = (db.brands || []).find((item) => item.name === record.brand)
  const tags = (db.tags || []).filter((item) => item.name === record.tag)
  const allImages = Array.isArray(record.images) ? record.images : []
  const existingImages = allImages
    .filter((url) => REMOTE_IMAGE.test(String(url)))
    .map((url, index) => ({ url, altText: record.name || null, sortOrder: index }))
  const newImages = allImages.filter((url) => String(url).startsWith('data:'))

  const formData = new FormData()
  const append = (key, value) => {
    if (value === undefined || value === null || value === '') return
    formData.append(key, String(value))
  }

  append('name', record.name)
  append('slug', record.slug || slugify(record.name))
  append('code', record.code || `BT-${Date.now().toString().slice(-6)}`)
  append('description', record.desc || record.description)
  append('features', record.features)
  append('price', Number(record.price) || 0)
  formData.append('compareAtPrice', Number(record.old) > 0 ? String(Number(record.old)) : '')
  append('stock', Math.max(0, Number(record.stock) || 0))
  append('active', record.active !== false)
  append('part', builderPart(record.part))
  if (typeof record.specs === 'string') {
    if (record.specs.trim()) append('specifications', record.specs)
  } else if (record.specs && Object.keys(record.specs).length) {
    append('specifications', JSON.stringify(record.specs))
  }
  append('warranty', record.warranty)
  append('categoryId', category?.id ?? '')
  append('brandId', brand?.id ?? '')
  formData.append('existingImages', JSON.stringify(existingImages))
  formData.append('tagIds', JSON.stringify(tags.map((tag) => tag.id)))
  newImages.forEach((dataUrl, index) => {
    formData.append('images', dataUrlToFile(dataUrl, `product-${Date.now()}-${index}.webp`))
  })
  return formData
}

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
  const { db } = useCatalogQuery()
  const adminProducts = useAdminProducts()
  const viewDb = useMemo(
    () => (adminProducts.data ? { ...db, products: adminProducts.data } : db),
    [db, adminProducts.data],
  )
  const { currentUser } = useAuth()
  const { notify } = useOutletContext()
  const queryClient = useQueryClient()
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null)
  const [formOpen, setFormOpen] = useState(false)

  const rows = useMemo(() => sortRows(rowsFor(section, viewDb), section), [section, viewDb])
  const columns = useMemo(() => columnsFor(section, viewDb, viewDb.settings), [section, viewDb])
  const label = moduleLabel(section)
  const singular = SINGULAR[section] || section

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return rows
    return rows.filter((row) => {
      const extra =
        section === 'reviews' || section === 'questions' || section === 'serials'
          ? productName(viewDb, row.pid)
          : ''
      return `${JSON.stringify(row)} ${extra}`.toLowerCase().includes(term)
    })
  }, [query, rows, section, viewDb])

  function openNew() {
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(row) {
    setEditing(row)
    setFormOpen(true)
  }

  async function saveRecord(record, files = {}) {
    const email = String(record.email || '').trim().toLowerCase()
    if (collectionFor(section) === 'users' && email) {
      const duplicate = (db.users || []).some(
        (user) =>
          String(user.email || '').trim().toLowerCase() === email &&
          Number(user.id) !== Number(record.id),
      )
      if (duplicate) throw new Error('This email address is already used by another account.')
    }

    if (backendSections.has(section)) {
      if (section === 'products') {
        const formData = productFormData(record, viewDb)
        if (record.id) await updateAdminProduct({ id: record.id, formData })
        else await createAdminProduct(formData)
      } else if (section === 'categories' || section === 'brands') {
        const formData = taxonomyFormData(record, section, files)
        if (record.id) {
          if (section === 'categories') await updateAdminCategory({ id: record.id, formData })
          else await updateAdminBrand({ id: record.id, formData })
        } else if (section === 'categories') {
          await createAdminCategory(formData)
        } else {
          await createAdminBrand(formData)
        }
      } else if (section === 'banners') {
        const payload = {
          title: record.title,
          linkUrl: record.link || record.linkUrl || null,
          active: record.active !== false,
          sortOrder: Number(record.order) || 0,
        }
        if (!record.id && !files.logo) throw new Error('A banner image is required.')
        if (record.id) await updateAdminBanner({ id: record.id, file: files.logo, ...payload })
        else await createAdminBanner({ file: files.logo, ...payload })
      } else if (section === 'faqs') {
        const payload = {
          question: record.q || record.question,
          answer: record.a || record.answer,
          active: record.active !== false,
          sortOrder: Number(record.order) || 0,
        }
        if (record.id) await updateAdminFaq({ id: record.id, ...payload })
        else await createAdminFaq(payload)
      } else if (section === 'offers') {
        const payload = {
          name: record.name,
          description: record.desc || null,
          percentOff: Number(record.percent) || null,
          amountOff: null,
          startsAt: record.start || new Date().toISOString(),
          endsAt: record.end || new Date(Date.now() + 86400000).toISOString(),
          active: record.active !== false,
          productIds: [],
          categoryIds: [],
        }
        if (record.id) await updateAdminOffer({ id: record.id, ...payload })
        else await createAdminOffer(payload)
      } else if (section === 'orders') {
        const statusMap = {
          Pending: 'PENDING',
          Processing: 'PROCESSING',
          Shipped: 'SHIPPED',
          Delivered: 'DELIVERED',
          Cancelled: 'CANCELLED',
        }
        const paymentMap = {
          Unpaid: 'UNPAID',
          'Awaiting verification': 'AWAITING_VERIFICATION',
          Paid: 'PAID',
          Refunded: 'REFUNDED',
        }
        if (record.status) {
          await updateAdminOrderStatus({
            id: record.id,
            status: statusMap[record.status] || record.status,
            note: record.note,
          })
        }
        if (record.payStatus) {
          await updateAdminPaymentStatus({
            id: record.id,
            paymentStatus: paymentMap[record.payStatus] || record.payStatus,
            note: record.note,
          })
        }
      } else if (section === 'coupons') {
        const payload = {
          code: record.code,
          percentOff: Number(record.percent) || null,
          amountOff: null,
          minOrderValue: Number(record.minOrderValue) || 0,
          maxUses: record.maxUses ? Number(record.maxUses) : null,
          perUserLimit: record.perUserLimit ? Number(record.perUserLimit) : null,
          active: record.active !== false,
        }
        if (record.id) await updateAdminCoupon({ id: record.id, ...payload })
        else await createAdminCoupon(payload)
      }
      await queryClient.invalidateQueries({ queryKey: queryKeys.catalog.snapshot })
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.products })
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.orders })
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.summary })
      await queryClient.invalidateQueries({ queryKey: queryKeys.cms.home })
      setFormOpen(false)
      notify(`${singular.charAt(0).toUpperCase()}${singular.slice(1)} saved on the server.`)
      return
    }

    throw new Error(`The ${singular} editor is not connected to a backend endpoint yet.`)
  }

  async function removeRecord(row) {
    const root = section === 'staff' && Number(row.id) === 1
    const self = section === 'staff' && Number(row.id) === Number(currentUser.id)
    if (root || self) {
      notify('The root admin and your own account cannot be deleted.')
      return
    }
    const name = row.name || row.title || row.code || row.id
    if (!window.confirm(`Delete ${singular} “${name}”? This cannot be undone.`)) return

    try {
      if (backendSections.has(section)) {
      if (section === 'products') await deleteAdminProduct(row.id)
      else if (section === 'categories') await deleteAdminCategory(row.id)
      else if (section === 'brands') await deleteAdminBrand(row.id)
      else if (section === 'banners') await deleteAdminBanner(row.id)
      else if (section === 'faqs') await deleteAdminFaq(row.id)
      else if (section === 'offers') await deleteAdminOffer(row.id)
      else if (section === 'coupons') await deleteAdminCoupon(row.id)
      else throw new Error(`Deleting ${singular} is not supported by the backend.`)
      await queryClient.invalidateQueries({ queryKey: queryKeys.catalog.snapshot })
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.products })
      await queryClient.invalidateQueries({ queryKey: queryKeys.cms.home })
        notify(`${name} deleted on the server.`)
        return
      }
      throw new Error(`The ${singular} editor is not connected to a backend endpoint yet.`)
    } catch (error) {
      notify(error.apiError?.message || error.message)
    }
  }

  async function toggleActive(row) {
    if (section === 'orders') return
    try {
      if (backendSections.has(section)) {
      if (section === 'products') await updateAdminProductStatus({ id: row.id, active: row.active === false })
      else if (section === 'banners') await updateAdminBanner({ id: row.id, active: row.active === false })
      else if (section === 'faqs') await updateAdminFaq({ id: row.id, active: row.active === false })
      else if (section === 'categories') await updateAdminCategory({ id: row.id, active: row.active === false })
      else if (section === 'brands') await updateAdminBrand({ id: row.id, active: row.active === false })
      else throw new Error(`Publishing ${singular} is not supported by the backend.`)
      await queryClient.invalidateQueries({ queryKey: queryKeys.catalog.snapshot })
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.products })
      await queryClient.invalidateQueries({ queryKey: queryKeys.cms.home })
        notify(row.active === false ? 'Published on the storefront.' : 'Hidden from the storefront.')
        return
      }
      throw new Error(`The ${singular} editor is not connected to a backend endpoint yet.`)
    } catch (error) {
      notify(error.apiError?.message || error.message)
    }
  }

  const canToggle = section !== 'orders' && getFields(section, viewDb).some((field) => field.key === 'active')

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
          db={viewDb}
          onClose={() => setFormOpen(false)}
          onSave={saveRecord}
          title={`${editing ? 'Edit' : 'Add'} ${singular}`}
        />
      ) : null}
    </>
  )
}
