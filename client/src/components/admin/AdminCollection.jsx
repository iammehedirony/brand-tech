import { useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import {
  useAdminOrders,
  useAdminProducts,
  useAdminTags,
  useAdminUsers,
} from '../../hooks/queries/useAdminResources'
import { useCatalogQuery } from '../../hooks/queries/useCatalogQuery'
import {
  getFields,
  money,
  moduleLabel,
  sortRows,
} from '../../lib/admin'
import { productCategoryNames } from '../../lib/catalog'
import Icon from '../ui/Icon'
import AdminForm from './AdminForm'
import DeleteConfirmModal from './DeleteConfirmModal'
import {
  createAdminBanner,
  createAdminBrand,
  createAdminCategory,
  createAdminProduct,
  createAdminTag,
  createAdminUser,
  deleteAdminBanner,
  deleteAdminBrand,
  deleteAdminCategory,
  deleteAdminProduct,
  deleteAdminTag,
  deleteAdminUser,
  updateAdminBanner,
  updateAdminBrand,
  updateAdminCategory,
  updateAdminOrderStatus,
  updateAdminPaymentStatus,
  updateAdminProduct,
  updateAdminProductStatus,
  updateAdminTag,
  updateAdminTagStatus,
  updateAdminUser,
  updateAdminUserStatus,
} from '../../lib/services/adminService'
import { queryKeys } from '../../lib/query/queryKeys'

const SINGULAR = {
  products: 'product',
  categories: 'category',
  brands: 'brand',
  tags: 'tag',
  orders: 'order',
  customers: 'customer',
  banners: 'banner',
}

const NO_ADD = new Set(['orders'])
const NO_DELETE = new Set(['orders'])

const backendSections = new Set([
  'products',
  'categories',
  'brands',
  'tags',
  'banners',
  'orders',
  'customers',
])

function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`
}

function endOfTodayLocal() {
  const end = new Date()
  end.setHours(23, 59, 0, 0)
  const pad = (part) => String(part).padStart(2, '0')
  return `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}T${pad(end.getHours())}:${pad(end.getMinutes())}`
}

function isFutureDateTime(value) {
  if (!value) return false
  const time = new Date(value).getTime()
  return Number.isFinite(time) && time > Date.now()
}

const REMOTE_IMAGE = /^https?:\/\//i
const NEW_IMAGE_SLOT = '__new__'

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
  if (section === 'categories') {
    formData.append('description', record.description || '')
    formData.append('sortOrder', String(Number(record.sortOrder) || 0))
    formData.append(
      'parentId',
      record.parentId === '' || record.parentId === null || record.parentId === undefined
        ? ''
        : String(record.parentId),
    )
    formData.append(
      'brandIds',
      JSON.stringify(
        (Array.isArray(record.brandIds) ? record.brandIds : []).map(Number),
      ),
    )
  }
  if (section === 'brands') {
    formData.append(
      'categoryIds',
      JSON.stringify(
        (Array.isArray(record.categoryIds) ? record.categoryIds : []).map(Number),
      ),
    )
    if (files.logo) formData.append('image', files.logo)
    else if (record.id && !record.logo) formData.append('removeImage', 'true')
  }
  return formData
}

function specificationPayload(value) {
  return (Array.isArray(value) ? value : [])
    .map((group) => ({
      group: String(group?.group || '').trim(),
      items: (Array.isArray(group?.items) ? group.items : [])
        .map((item) => ({
          label: String(item?.label || '').trim(),
          value: String(item?.value || '').trim(),
        }))
        .filter((item) => item.label && item.value),
    }))
    .filter((group) => group.group && group.items.length)
}

function productFormData(record, db) {
  const categoryIds = (
    Array.isArray(record.categoryIds)
      ? record.categoryIds
      : (record.categories || []).map((category) => category.id)
  )
    .map(Number)
    .filter((id) => Number.isInteger(id) && id > 0)
  const primaryCategoryId =
    Number(record.primaryCategoryId) || categoryIds[0] || ''
  const brand = (db.brands || []).find((item) => item.name === record.brand)
  const tags = (db.tags || []).filter((item) => item.name === record.tag)
  const allImages = Array.isArray(record.images)
    ? record.images.map((url) => String(url || '')).filter(Boolean)
    : []
  const existingImages = []
  const newImages = []
  const imageOrder = []
  allImages.forEach((url) => {
    if (REMOTE_IMAGE.test(url)) {
      existingImages.push({
        url,
        altText: record.name || null,
        sortOrder: imageOrder.length,
      })
      imageOrder.push(url)
    } else if (url.startsWith('data:')) {
      newImages.push(url)
      imageOrder.push(NEW_IMAGE_SLOT)
    }
  })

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
  append('specifications', JSON.stringify(specificationPayload(record.specifications)))
  append('price', Number(record.price) || 0)
  formData.append('compareAtPrice', Number(record.old) > 0 ? String(Number(record.old)) : '')
  append('stock', Math.max(0, Number(record.stock) || 0))
  append('active', record.active !== false)
  formData.append('flashSale', String(record.flashSale === true))
  formData.append(
    'flashSaleEndsAt',
    record.flashSale === true
      ? record.flashSaleEndsAt || endOfTodayLocal()
      : '',
  )
  append('warranty', record.warranty)
  formData.append('categoryIds', JSON.stringify(categoryIds))
  formData.append('primaryCategoryId', String(primaryCategoryId || ''))
  formData.append('brandId', brand?.id ? String(brand.id) : '')
  formData.append('existingImages', JSON.stringify(existingImages))
  formData.append('imageOrder', JSON.stringify(imageOrder))
  formData.append('tagIds', JSON.stringify(tags.map((tag) => tag.id)))
  newImages.forEach((dataUrl, index) => {
    formData.append('images', dataUrlToFile(dataUrl, `product-${Date.now()}-${index}.webp`))
  })
  return formData
}

function collectionFor(section) {
  if (section === 'customers') return 'users'
  return section
}

function rowsFor(section, db) {
  const rows = db[collectionFor(section)] || []
  if (section === 'customers') {
    return rows.filter((user) =>
      ['customer', 'CUSTOMER'].includes(user.role),
    )
  }
  return rows
}

function ordersForCustomer(db, row) {
  const email = String(row.email || '').toLowerCase()
  return (db.orders || []).filter(
    (order) =>
      Number(order.userId) === Number(row.id) ||
      (email && String(order.email || '').toLowerCase() === email),
  )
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
            <span className="sub">{row.code || `#${row.id}`}</span>
          </>
        ),
      },
      {
        label: 'Categories',
        render: (row) =>
          productCategoryNames(row).join(', ') || '-',
      },
      { label: 'Brand', render: (row) => row.brand || '-' },
      {
        label: 'Badge',
        render: (row) =>
          row.tag ? <span className="bt-adm-badge b">{row.tag}</span> : '-',
      },
      { label: 'Price', render: (row) => money(row.price, settings) },
      {
        label: 'Stock',
        render: (row) => (
          <span className={`bt-adm-badge ${Number(row.stock) <= 0 ? 'r' : Number(row.stock) <= Number(settings.lowStock || 5) ? 'o' : 'g'}`}>
            {Number(row.stock) || 0}
          </span>
        ),
      },
      {
        label: 'Flash',
        render: (row) =>
          row.flashSaleActive ? (
            <span className="bt-adm-badge o">Flash sale</span>
          ) : row.flashSale ? (
            <span className="bt-adm-badge r">Ended</span>
          ) : (
            '-'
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
        render: (row) => ordersForCustomer(db, row).length,
      },
      {
        label: 'Spent',
        render: (row) =>
          money(
            ordersForCustomer(db, row)
              .filter((order) => order.status !== 'Cancelled')
              .reduce((sum, order) => sum + Number(order.total || 0), 0),
            settings,
          ),
      },
      { label: 'Status', render: (row) => activeBadge(row.active) },
    ]
  }

  if (section === 'categories') {
    return [
      {
        label: 'Category',
        render: (row) => (
          <>
            <span className="main">{row.name}</span>
            <span className="sub">{row.parent?.name || 'Top level'}</span>
          </>
        ),
      },
      {
        label: 'Products',
        render: (row) =>
          row._count?.products ??
          (db.products || []).filter((product) =>
            productCategoryNames(product).includes(row.name),
          ).length,
      },
      { label: 'Subcategories', render: (row) => row._count?.children ?? 0 },
      { label: 'Brands', render: (row) => row._count?.brands ?? 0 },
      { label: 'Status', render: (row) => activeBadge(row.active) },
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
        label: 'Categories',
        render: (row) =>
          (row.categories || []).length
            ? (row.categories || []).map((category) => category.name).join(', ')
            : '-',
      },
      {
        label: 'Products',
        render: (row) => (db.products || []).filter((product) => product.brand === row.name).length,
      },
      { label: 'Status', render: (row) => activeBadge(row.active) },
    ]
  }

  if (section === 'tags') {
    return [
      {
        label: 'Tag',
        render: (row) => (
          <>
            <span className="main">{row.name}</span>
            <span className="sub">/{row.slug}</span>
          </>
        ),
      },
      {
        label: 'Preview',
        render: (row) => <span className="bt-adm-badge b">{row.name}</span>,
      },
      {
        label: 'Products',
        render: (row) => row._count?.products ?? 0,
      },
      { label: 'Status', render: (row) => activeBadge(row.active) },
    ]
  }

  if (section === 'banners') {
    return [
      {
        label: 'Banner',
        render: (row) => (
          <span className="bt-adm-inline">
            {row.image || row.imageUrl ? (
              <img className="bt-adm-thumb" src={row.image || row.imageUrl} alt="" />
            ) : (
              <span className="bt-adm-thumb icon"><Icon name="image" size={15} /></span>
            )}
            <span className="main">{row.title}</span>
          </span>
        ),
      },
      { label: 'Link', render: (row) => row.link || '-' },
      { label: 'Order', render: (row) => row.order ?? '-' },
      { label: 'Status', render: (row) => activeBadge(row.active) },
    ]
  }

  return [
    { label: 'Name', render: (row) => <span className="main">{row.name || row.title || row.id}</span> },
    { label: 'Date', render: (row) => row.date || '-' },
  ]
}

function categoryParentColumns(categories) {
  return [
    {
      label: 'Parent Category',
      render: (row) => (
        <>
          <span className="main">{row.name}</span>
          {row.slug ? <span className="sub">/{row.slug}</span> : null}
        </>
      ),
    },
    {
      label: 'Sub-categories',
      render: (row) => {
        const children = categories.filter(
          (category) => Number(category.parentId) === Number(row.id),
        )
        if (!children.length) return '-'
        return (
          <span className="bt-adm-chip-list">
            {children.map((child) => (
              <span className="bt-adm-chip" key={child.id}>{child.name}</span>
            ))}
          </span>
        )
      },
    },
    {
      label: 'Products',
      render: (row) => row._count?.products ?? 0,
    },
    { label: 'Brands', render: (row) => row._count?.brands ?? 0 },
    { label: 'Status', render: (row) => activeBadge(row.active) },
  ]
}

function categorySubColumns(categories) {
  return [
    {
      label: 'Sub-category',
      render: (row) => (
        <>
          <span className="main">{row.name}</span>
          {row.slug ? <span className="sub">/{row.slug}</span> : null}
        </>
      ),
    },
    {
      label: 'Parent Category',
      render: (row) =>
        row.parent?.name ||
        categories.find((category) => Number(category.id) === Number(row.parentId))?.name ||
        '-',
    },
    { label: 'Products', render: (row) => row._count?.products ?? 0 },
    { label: 'Brands', render: (row) => row._count?.brands ?? 0 },
    { label: 'Status', render: (row) => activeBadge(row.active) },
  ]
}

export default function AdminCollection({ section }) {
  const { db } = useCatalogQuery()
  const needsOrders = section === 'orders' || section === 'customers'
  const adminProducts = useAdminProducts(section === 'products')
  const adminTags = useAdminTags(section === 'tags' || section === 'products')
  const adminOrders = useAdminOrders(needsOrders)
  const adminUsers = useAdminUsers({ role: 'CUSTOMER', limit: 100 }, section === 'customers')
  const viewDb = useMemo(() => {
    let next = db
    if (section === 'products' && adminProducts.data) {
      next = { ...next, products: adminProducts.data }
    }
    if (
      (section === 'tags' || section === 'products') &&
      adminTags.data
    ) {
      next = { ...next, tags: adminTags.data }
    }
    if (needsOrders && adminOrders.data) {
      next = { ...next, orders: adminOrders.data }
    }
    if (section === 'customers' && adminUsers.data?.users) {
      next = { ...next, users: adminUsers.data.users }
    }
    return next
  }, [
    db,
    section,
    needsOrders,
    adminProducts.data,
    adminTags.data,
    adminOrders.data,
    adminUsers.data,
  ])
  const { notify } = useOutletContext()
  const queryClient = useQueryClient()
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [subcategoryForm, setSubcategoryForm] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const rows = useMemo(() => sortRows(rowsFor(section, viewDb), section), [section, viewDb])
  const columns = useMemo(() => columnsFor(section, viewDb, viewDb.settings), [section, viewDb])
  const label = moduleLabel(section)
  const singular = SINGULAR[section] || section

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return rows
    return rows.filter((row) => JSON.stringify(row).toLowerCase().includes(term))
  }, [query, rows])

  const categories = useMemo(() => viewDb.categories || [], [viewDb.categories])
  const parentRows = useMemo(
    () => filtered.filter((row) => row.parentId === null || row.parentId === undefined),
    [filtered],
  )
  const subRows = useMemo(
    () => filtered.filter((row) => row.parentId !== null && row.parentId !== undefined),
    [filtered],
  )
  const parentColumns = useMemo(() => categoryParentColumns(categories), [categories])
  const subColumns = useMemo(() => categorySubColumns(categories), [categories])

  function openNew() {
    setEditing(null)
    setSubcategoryForm(false)
    setFormOpen(true)
  }

  function openNewSubcategory() {
    setEditing(null)
    setSubcategoryForm(true)
    setFormOpen(true)
  }

  function openEdit(row) {
    setEditing(row)
    setSubcategoryForm(false)
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setSubcategoryForm(false)
  }

  async function saveRecord(record, files = {}) {
    const email = String(record.email || '').trim().toLowerCase()
    if (collectionFor(section) === 'users' && email) {
      const duplicate = (viewDb.users || []).some(
        (user) =>
          String(user.email || '').trim().toLowerCase() === email &&
          Number(user.id) !== Number(record.id),
      )
      if (duplicate) throw new Error('This email address is already used by another account.')
    }

    if (backendSections.has(section)) {
      if (section === 'customers') {
        const payload = {
          name: record.name,
          email: record.email,
          phone: record.phone || null,
          active: record.active !== false,
        }
        if (record.password) payload.password = record.password
        if (record.id) await updateAdminUser({ id: record.id, ...payload })
        else await createAdminUser(payload)
      } else if (section === 'products') {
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
      } else if (section === 'tags') {
        const payload = {
          name: record.name,
          active: record.active !== false,
        }
        if (record.id) await updateAdminTag({ id: record.id, ...payload })
        else await createAdminTag(payload)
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
      }
      await queryClient.invalidateQueries({ queryKey: queryKeys.catalog.snapshot })
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.products })
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.tags })
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.orders })
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.usersRoot })
      closeForm()
      notify(`${singular.charAt(0).toUpperCase()}${singular.slice(1)} saved on the server.`)
      return
    }

    throw new Error(`The ${singular} editor is not connected to a backend endpoint yet.`)
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    const row = deleteTarget
    const name = row.name || row.title || row.code || row.id

    setDeleting(true)
    try {
      if (section === 'products') await deleteAdminProduct(row.id)
      else if (section === 'categories') await deleteAdminCategory(row.id)
      else if (section === 'brands') await deleteAdminBrand(row.id)
      else if (section === 'tags') await deleteAdminTag(row.id)
      else if (section === 'banners') await deleteAdminBanner(row.id)
      else if (section === 'customers') await deleteAdminUser(row.id)
      else throw new Error(`Deleting ${singular} is not supported by the backend.`)

      await queryClient.invalidateQueries({ queryKey: queryKeys.catalog.snapshot })
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.products })
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.tags })
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.usersRoot })
      notify(`${name} deleted on the server.`)
    } catch (error) {
      notify(error.apiError?.message || error.message)
    } finally {
      setDeleting(false)
      setDeleteTarget(null)
    }
  }

  function closeDelete() {
    if (!deleting) setDeleteTarget(null)
  }

  async function toggleFlash(row) {
    const next = row.flashSaleActive !== true
    const endsAt = isFutureDateTime(row.flashSaleEndsAt)
      ? row.flashSaleEndsAt
      : endOfTodayLocal()
    try {
      await updateAdminProduct({
        id: row.id,
        flashSale: next,
        ...(next ? { flashSaleEndsAt: endsAt } : {}),
      })
      await queryClient.invalidateQueries({ queryKey: queryKeys.catalog.snapshot })
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.products })
      notify(
        next
          ? 'Product added to the homepage Flash Sale. Edit it to extend the end time.'
          : 'Product moved back to featured products.',
      )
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
      else if (section === 'categories') await updateAdminCategory({ id: row.id, active: row.active === false })
      else if (section === 'brands') await updateAdminBrand({ id: row.id, active: row.active === false })
      else if (section === 'tags') await updateAdminTagStatus({ id: row.id, active: row.active === false })
      else if (section === 'customers') await updateAdminUserStatus({ id: row.id, active: row.active === false })
      else throw new Error(`Publishing ${singular} is not supported by the backend.`)
      await queryClient.invalidateQueries({ queryKey: queryKeys.catalog.snapshot })
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.products })
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.tags })
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.usersRoot })
        notify(
          section === 'customers'
            ? row.active === false
              ? 'Customer activated.'
              : 'Customer deactivated.'
            : row.active === false
              ? 'Published on the storefront.'
              : 'Hidden from the storefront.',
        )
        return
      }
      throw new Error(`The ${singular} editor is not connected to a backend endpoint yet.`)
    } catch (error) {
      notify(error.apiError?.message || error.message)
    }
  }

  const canToggle = section !== 'orders' && getFields(section, viewDb).some((field) => field.key === 'active')

  function renderActions(row) {
    return (
      <td className="actions">
        {section === 'products' ? (
          <button
            className={`bt-adm-btn sm ${row.flashSaleActive ? '' : 'lt'}`}
            type="button"
            onClick={() => toggleFlash(row)}
            title={
              row.flashSaleActive
                ? 'Remove from Flash Sale'
                : 'Add to Flash Sale (ends today)'
            }
          >
            <Icon name="bolt" size={12} />
          </button>
        ) : null}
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
        {NO_DELETE.has(section) ? null : (
          <button className="bt-adm-btn sm d" type="button" onClick={() => setDeleteTarget(row)}>
            <Icon name="trash" size={12} />
          </button>
        )}
      </td>
    )
  }

  function renderTable(tableRows, tableColumns, emptyText) {
    return (
      <div className="bt-adm-card">
        {tableRows.length ? (
          <div className="bt-adm-table-wrap">
            <table className="bt-adm-table">
              <thead>
                <tr>
                  {tableColumns.map((column, index) => (
                    <th key={`${column.label}-${index}`}>{column.label}</th>
                  ))}
                  <th />
                </tr>
              </thead>
              <tbody>
                {tableRows.map((row) => (
                  <tr key={`${section}-${row.id}`}>
                    {tableColumns.map((column, index) => (
                      <td key={`${column.label}-${index}`}>{column.render(row)}</td>
                    ))}
                    {renderActions(row)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bt-adm-empty">{emptyText}</div>
        )}
      </div>
    )
  }

  return (
    <>
      <div className="bt-adm-head">
        <div>
          <h2>{label}</h2>
          <p>
            {section === 'categories' ? (
              <>
                {parentRows.length} parent {parentRows.length === 1 ? 'category' : 'categories'} ·{' '}
                {subRows.length} {subRows.length === 1 ? 'sub-category' : 'sub-categories'}
              </>
            ) : (
              <>
                {filtered.length} {filtered.length === 1 ? 'record' : 'records'}
              </>
            )}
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
          {NO_ADD.has(section) ? null : section === 'categories' ? (
            <button className="bt-adm-btn" type="button" onClick={openNew}>
              <Icon name="plus" size={14} />
              Add parent category
            </button>
          ) : (
            <button className="bt-adm-btn" type="button" onClick={openNew}>
              <Icon name="plus" size={14} />
              Add {singular}
            </button>
          )}
        </div>
      </div>

      {section === 'categories' ? (
        <>
          <section className="bt-adm-section">
            <div className="bt-adm-section-head">
              <div>
                <h3>Parent Categories</h3>
                <p>Main categories shown at the top level of the storefront.</p>
              </div>
            </div>
            {renderTable(
              parentRows,
              parentColumns,
              query
                ? 'No parent categories match this search.'
                : 'No parent categories yet. Add the first parent category.',
            )}
          </section>

          <section className="bt-adm-section">
            <div className="bt-adm-section-head">
              <div>
                <h3>Sub-Categories</h3>
                <p>Sub-categories grouped under their parent categories.</p>
              </div>
              <button className="bt-adm-btn lt sm" type="button" onClick={openNewSubcategory}>
                <Icon name="plus" size={12} />
                Add subcategory
              </button>
            </div>
            {renderTable(
              subRows,
              subColumns,
              query
                ? 'No sub-categories match this search.'
                : 'No sub-categories yet. Add a subcategory under a parent category.',
            )}
          </section>
        </>
      ) : (
        renderTable(
          filtered,
          columns,
          query
            ? 'No records match this search.'
            : `No ${label.toLowerCase()} yet. ${NO_ADD.has(section) ? '' : `Add the first ${singular}.`}`,
        )
      )}

      {formOpen ? (
        <AdminForm
          section={section}
          record={editing}
          db={viewDb}
          onClose={closeForm}
          onSave={saveRecord}
          subcategory={subcategoryForm}
          title={
            editing
              ? `Edit ${section === 'categories' && editing.parentId ? 'subcategory' : singular}`
              : subcategoryForm
                ? 'Add subcategory'
                : `Add ${singular}`
          }
        />
      ) : null}

      {deleteTarget ? (
        <DeleteConfirmModal
          title={`Delete ${singular}?`}
          name={deleteTarget.name || deleteTarget.title || deleteTarget.code || deleteTarget.id}
          itemLabel={singular}
          busy={deleting}
          onCancel={closeDelete}
          onConfirm={confirmDelete}
        />
      ) : null}
    </>
  )
}


