import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  cleanRecord,
  defaultsFor,
  getFields,
  imageToDataUrl,
  money,
  prepareUserRecord,
  printInvoice,
  validateRecord,
} from '../../lib/admin'
import Icon from '../ui/Icon'

const MAX_PRODUCT_IMAGES = 10
const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
])

function ImageField({ value, onChange, onFile, label }) {
  const [busy, setBusy] = useState(false)

  async function choose(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy(true)
    try {
      onFile?.(file)
      onChange(await imageToDataUrl(file, 1400, 0.86))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="bt-adm-image-input">
        {value ? <img src={value} alt="" /> : <div className="none">No image</div>}
        <div>
          <label>
            <Icon name="upload" size={13} />
            {busy ? 'Processing...' : value ? 'Replace image' : 'Upload image'}
            <input type="file" accept=".jpg,.jpeg,.png,.webp,.avif,image/jpeg,image/png,image/webp,image/avif" onChange={choose} disabled={busy} />
          </label>
          {value ? (
            <button
              type="button"
              className="bt-adm-btn sm d"
              style={{ marginLeft: 6 }}
              onClick={() => onChange('')}
            >
              Remove
            </button>
          ) : null}
          <small>{label || 'Images are compressed and stored with this record.'}</small>
        </div>
      </div>
    </div>
  )
}

function SpecificationsField({ value, onChange }) {
  const groups = Array.isArray(value) ? value : []

  function updateGroup(groupIndex, updates) {
    onChange(
      groups.map((group, index) =>
        index === groupIndex ? { ...group, ...updates } : group,
      ),
    )
  }

  function updateItem(groupIndex, itemIndex, key, nextValue) {
    const items = Array.isArray(groups[groupIndex]?.items)
      ? groups[groupIndex].items
      : []
    updateGroup(groupIndex, {
      items: items.map((item, index) =>
        index === itemIndex ? { ...item, [key]: nextValue } : item,
      ),
    })
  }

  function addGroup() {
    onChange([
      ...groups,
      { group: '', items: [{ label: '', value: '' }] },
    ])
  }

  function addItem(groupIndex) {
    const items = Array.isArray(groups[groupIndex]?.items)
      ? groups[groupIndex].items
      : []
    updateGroup(groupIndex, { items: [...items, { label: '', value: '' }] })
  }

  function removeGroup(groupIndex) {
    onChange(groups.filter((_, index) => index !== groupIndex))
  }

  function removeItem(groupIndex, itemIndex) {
    const items = Array.isArray(groups[groupIndex]?.items)
      ? groups[groupIndex].items
      : []
    updateGroup(groupIndex, {
      items: items.filter((_, index) => index !== itemIndex),
    })
  }

  return (
    <div className="bt-adm-specs">
      {groups.length ? (
        groups.map((group, groupIndex) => (
          <div className="bt-adm-spec-group" key={groupIndex}>
            <div className="bt-adm-spec-head">
              <input
                value={group.group || ''}
                placeholder="Group name (e.g. Memory)"
                onChange={(event) =>
                  updateGroup(groupIndex, { group: event.target.value })
                }
              />
              <button
                type="button"
                className="bt-adm-btn sm d"
                onClick={() => removeGroup(groupIndex)}
              >
                Remove group
              </button>
            </div>

            <div className="bt-adm-spec-rows">
              {(group.items || []).map((item, itemIndex) => (
                <div className="bt-adm-spec-edit-row" key={itemIndex}>
                  <input
                    value={item.label || ''}
                    placeholder="Label (e.g. Memory Size)"
                    aria-label="Specification label"
                    onChange={(event) =>
                      updateItem(groupIndex, itemIndex, 'label', event.target.value)
                    }
                  />
                  <input
                    value={item.value || ''}
                    placeholder="Value (e.g. 8GB)"
                    aria-label="Specification value"
                    onChange={(event) =>
                      updateItem(groupIndex, itemIndex, 'value', event.target.value)
                    }
                  />
                  <button
                    type="button"
                    className="bt-adm-spec-del"
                    aria-label="Remove specification row"
                    onClick={() => removeItem(groupIndex, itemIndex)}
                  >
                    <Icon name="x" size={12} />
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              className="bt-adm-btn lt sm"
              onClick={() => addItem(groupIndex)}
            >
              <Icon name="plus" size={12} /> Add row
            </button>
          </div>
        ))
      ) : (
        <p className="bt-adm-specs-empty">No specifications added yet.</p>
      )}

      <button type="button" className="bt-adm-btn lt sm" onClick={addGroup}>
        <Icon name="plus" size={12} /> Add specification group
      </button>
    </div>
  )
}

function ImagesField({ value, onChange }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const images = Array.isArray(value) ? value : []
  const remaining = Math.max(0, MAX_PRODUCT_IMAGES - images.length)

  async function choose(event) {
    const files = [...(event.target.files || [])]
    event.target.value = ''
    if (!files.length) return

    setError('')
    if (!remaining) {
      setError(`You can upload up to ${MAX_PRODUCT_IMAGES} images per product.`)
      return
    }

    setBusy(true)
    const next = [...images]
    const rejected = []
    try {
      for (const file of files) {
        if (next.length >= MAX_PRODUCT_IMAGES) {
          rejected.push(`${file.name}: limit reached`)
          continue
        }
        if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
          rejected.push(`${file.name}: unsupported format`)
          continue
        }
        if (file.size > MAX_IMAGE_BYTES) {
          rejected.push(`${file.name}: larger than 5 MB`)
          continue
        }
        try {
          next.push(await imageToDataUrl(file, 1200, 0.85))
        } catch {
          rejected.push(`${file.name}: could not be processed`)
        }
      }
      if (next.length !== images.length) onChange(next)
      if (rejected.length) {
        setError(
          `${rejected.slice(0, 3).join(' · ')}${rejected.length > 3 ? ` · +${rejected.length - 3} more` : ''}`,
        )
      }
    } finally {
      setBusy(false)
    }
  }

  function remove(index) {
    setError('')
    onChange(images.filter((_, position) => position !== index))
  }

  function makeMain(index) {
    const next = images.slice()
    const [selected] = next.splice(index, 1)
    onChange([selected, ...next])
  }

  return (
    <div>
      {images.length ? (
        <div className="bt-adm-images">
          {images.map((image, index) => (
            <div key={`${image.slice(-20)}-${index}`}>
              <img src={image} alt="" />
              {index === 0 ? <em>Main</em> : (
                <button
                  type="button"
                  className="make"
                  onClick={() => makeMain(index)}
                >
                  Make main
                </button>
              )}
              <button type="button" onClick={() => remove(index)} aria-label="Remove image">
                <Icon name="x" size={10} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <small style={{ color: '#999aa3', fontSize: 10 }}>No images uploaded yet.</small>
      )}
      <label className="bt-adm-btn lt sm" style={{ cursor: 'pointer' }}>
        <Icon name="upload" size={13} />
        {busy
          ? 'Processing...'
          : images.length
            ? 'Add more images'
            : 'Add images'}
        <input
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.avif,image/jpeg,image/png,image/webp,image/avif"
          multiple
          onChange={choose}
          disabled={busy || !remaining}
          style={{ display: 'none' }}
        />
      </label>
      <small style={{ marginLeft: 6 }}>
        {images.length} / {MAX_PRODUCT_IMAGES} images. Select multiple files at
        once. The first image is the main image.
      </small>
      {error ? <small className="bt-adm-images-error">{error}</small> : null}
    </div>
  )
}

export default function AdminForm({
  section,
  record,
  db,
  onClose,
  onSave,
  title,
  subcategory = false,
}) {
  const fields = useMemo(() => {
    const base = getFields(section, db, record)
    if (section !== 'categories') return base

    const editingSubcategory = Boolean(record?.id && record?.parentId)
    const isSubcategory = subcategory || editingSubcategory
    if (!isSubcategory) {
      return base.filter((field) => field.key !== 'parentId')
    }

    return base.map((field) =>
      field.key === 'parentId'
        ? {
            ...field,
            required: true,
            requiredMessage: 'Choose the parent category for this subcategory.',
            hint: 'This subcategory will appear under the selected parent.',
            options: [
              {
                value: '',
                label: 'Select a parent category',
                disabled: true,
              },
              ...(field.options || []).filter(
                (option) =>
                  option.value !== '' && Number(option.value) !== Number(record?.id),
              ),
            ],
          }
        : field,
    )
  }, [section, db, record, subcategory])
  const categoryRows = useMemo(
    () =>
      (db.categories || []).filter(
        (category) => category && typeof category === 'object',
      ),
    [db.categories],
  )
  const brandRows = useMemo(
    () => (db.brands || []).filter((brand) => brand && typeof brand === 'object'),
    [db.brands],
  )

  const componentIdsFor = useCallback(
    (categoryIds) => {
      const categoryById = new Map(
        categoryRows.map((category) => [Number(category.id), category]),
      )
      const parentIds = new Set()
      for (const value of Array.isArray(categoryIds) ? categoryIds : []) {
        const id = Number(value)
        const category = categoryById.get(id)
        if (!category) continue
        if (category.parentId === null || category.parentId === undefined) {
          parentIds.add(id)
        } else {
          parentIds.add(Number(category.parentId))
        }
      }
      return new Set(
        categoryRows
          .filter(
            (category) =>
              category.parentId !== null &&
              category.parentId !== undefined &&
              parentIds.has(Number(category.parentId)),
          )
          .map((category) => Number(category.id)),
      )
    },
    [categoryRows],
  )

  const brandNamesFor = useCallback(
    (categoryIds) => {
      const selectedIds = new Set(
        (Array.isArray(categoryIds) ? categoryIds : []).map(Number),
      )
      const categoryById = new Map(
        categoryRows.map((category) => [Number(category.id), category]),
      )
      const names = new Set()
      for (const id of selectedIds) {
        const category = categoryById.get(id)
        for (const brand of Array.isArray(category?.brands) ? category.brands : []) {
          if (brand && typeof brand === 'object' && brand.name) {
            names.add(brand.name)
          }
        }
      }
      for (const brand of brandRows) {
        const categories = Array.isArray(brand.categories) ? brand.categories : []
        const connected = categories.some((category) =>
          selectedIds.has(
            Number(typeof category === 'object' ? category.id : category),
          ),
        )
        if (connected) names.add(brand.name)
      }
      return names
    },
    [categoryRows, brandRows],
  )

  const [values, setValues] = useState(() => {
    const base = defaultsFor(section, db)
    const next = { ...base, ...(record || {}) }
    if (section === 'categories') {
      next.brandIds = Array.isArray(record?.brandIds)
        ? record.brandIds
        : (record?.brands || []).map((brand) => brand.id)
    }
    if (section === 'products') {
      next.categoryIds = Array.isArray(record?.categoryIds)
        ? [...record.categoryIds]
        : (record?.categories || []).map((category) => category.id)
      const initialCategoryIds = next.categoryIds.map(Number)
      const initialComponents = componentIdsFor(initialCategoryIds)
      const currentPrimary = Number(record?.primaryCategoryId)
      next.primaryCategoryId = initialComponents.has(currentPrimary)
        ? currentPrimary
        : initialCategoryIds.find((id) => initialComponents.has(id)) || ''
      if (
        next.primaryCategoryId &&
        !next.categoryIds.map(Number).includes(Number(next.primaryCategoryId))
      ) {
        next.categoryIds.push(next.primaryCategoryId)
      }
    }
    if (section === 'brands') {
      next.logo = record?.logo || record?.imageUrl || ''
      next.categoryIds = Array.isArray(record?.categoryIds)
        ? record.categoryIds
        : (record?.categories || []).map((category) => category.id)
    }
    if (section === 'banners') {
      next.logo = record?.logo || record?.image || ''
    }
    if (section === 'customers') next.password = ''
    return next
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [imageFiles, setImageFiles] = useState({})
  const isNew = !record?.id

  useEffect(() => {
    function keydown(event) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', keydown)
    return () => document.removeEventListener('keydown', keydown)
  }, [onClose])

  function update(key, value) {
    setValues((current) => {
      if (section === 'products' && key === 'primaryCategoryId') {
        const primaryCategoryId = value === '' ? '' : Number(value)
        const categoryIds = Array.isArray(current.categoryIds)
          ? current.categoryIds.map(Number)
          : []
        if (primaryCategoryId && !categoryIds.includes(primaryCategoryId)) {
          categoryIds.push(primaryCategoryId)
        }
        return { ...current, categoryIds, primaryCategoryId }
      }
      if (section === 'products' && key === 'categoryIds') {
        const categoryIds = Array.isArray(value) ? value.map(Number) : []
        const allowedComponents = componentIdsFor(categoryIds)
        const currentPrimary = Number(current.primaryCategoryId)
        const primaryCategoryId =
          categoryIds.includes(currentPrimary) &&
          allowedComponents.has(currentPrimary)
            ? currentPrimary
            : categoryIds.find((id) => allowedComponents.has(id)) || ''
        const allowedBrands = brandNamesFor(categoryIds)
        const brand = allowedBrands.has(current.brand) ? current.brand : ''
        return { ...current, categoryIds, primaryCategoryId, brand }
      }
      return { ...current, [key]: value }
    })
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    const message = validateRecord(fields, values, isNew)
    if (message) {
      setError(message)
      return
    }

    const cleaned = cleanRecord(section, fields, values)
    if (section === 'customers') cleaned.role = 'customer'

    setBusy(true)
    try {
      if (section === 'customers') {
        const prepared = await prepareUserRecord(
          { ...cleaned, password: values.password },
          record,
        )
        await onSave(prepared, imageFiles, record?.id)
      } else {
        await onSave(cleaned, imageFiles, record?.id)
      }
    } catch (err) {
      setError(err.message || 'Could not save this record.')
    } finally {
      setBusy(false)
    }
  }

  const renderedFields = useMemo(() => {
    if (section !== 'products') return fields

    const categoryIds = Array.isArray(values.categoryIds)
      ? values.categoryIds.map(Number)
      : []
    const allowedComponents = componentIdsFor(categoryIds)
    const allowedBrands = brandNamesFor(categoryIds)
    const categoryById = new Map(
      categoryRows.map((category) => [Number(category.id), category]),
    )
    const componentOptions = categoryRows
      .filter((category) => allowedComponents.has(Number(category.id)))
      .map((category) => {
        const parent = categoryById.get(Number(category.parentId))
        return {
          value: category.id,
          label: parent?.name ? `${parent.name} / ${category.name}` : category.name,
        }
      })
    const brandOptions = brandRows
      .filter((brand) => allowedBrands.has(brand.name))
      .map((brand) => ({ value: brand.name, label: brand.name }))

    return fields.map((field) => {
      if (field.key === 'primaryCategoryId') {
        return {
          ...field,
          options: [
            {
              value: '',
              label: categoryIds.length
                ? 'Select a subcategory'
                : 'Select a category first',
              disabled: true,
            },
            ...componentOptions,
          ],
        }
      }
      if (field.key === 'brand') {
        return {
          ...field,
          options: [
            {
              value: '',
              label: categoryIds.length
                ? 'Select a brand'
                : 'Select a category first',
            },
            ...brandOptions,
          ],
        }
      }
      return field
    })
  }, [fields, values.categoryIds, section, categoryRows, brandRows, componentIdsFor, brandNamesFor])

  const mainFields = renderedFields.filter((field) => !field.advanced)
  const advancedFields = renderedFields.filter((field) => field.advanced)

  function renderField(field) {
    const value = values[field.key]
    const required = field.required || (field.key === 'password' && isNew)

    if (field.type === 'image') {
      return (
        <div className={`bt-adm-field${field.wide ? ' wide' : ''}`} key={field.key}>
          <span>
            {field.label}
            {required ? <em> *</em> : null}
          </span>
          <ImageField
            value={value || ''}
            onChange={(next) => {
              update(field.key, next)
              if (!next) {
                setImageFiles((current) => {
                  const remaining = { ...current }
                  delete remaining[field.key]
                  return remaining
                })
              }
            }}
            onFile={(file) => setImageFiles((current) => ({ ...current, [field.key]: file }))}
          />
        </div>
      )
    }

    if (field.type === 'images') {
      return (
        <div className={`bt-adm-field${field.wide ? ' wide' : ''}`} key={field.key}>
          <span>
            {field.label}
            {required ? <em> *</em> : null}
          </span>
          <ImagesField
            value={value}
            onChange={(next) => update(field.key, next)}
          />
          {field.hint ? <small>{field.hint}</small> : null}
        </div>
      )
    }

    if (field.type === 'multiselect') {
      const options = field.options || []
      const selected = Array.isArray(value) ? value.map(Number) : []

      return (
        <div className={`bt-adm-field${field.wide ? ' wide' : ''}`} key={field.key}>
          <span>{field.label}</span>
          <div className="bt-adm-check-list">
            {options.map((option) => {
              const item =
                typeof option === 'object'
                  ? option
                  : { value: option, label: option }
              const checked = selected.includes(Number(item.value))
              return (
                <label className="bt-adm-check" key={`${field.key}-${item.value}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      update(
                        field.key,
                        checked
                          ? selected.filter(
                              (current) => current !== Number(item.value),
                            )
                          : [...selected, Number(item.value)],
                      )
                    }
                  />
                  {item.label}
                </label>
              )
            })}
          </div>
          {field.hint ? <small>{field.hint}</small> : null}
        </div>
      )
    }

    if (field.type === 'specifications') {
      return (
        <div className={`bt-adm-field${field.wide ? ' wide' : ''}`} key={field.key}>
          <span>{field.label}</span>
          <SpecificationsField
            value={value}
            onChange={(next) => update(field.key, next)}
          />
          {field.hint ? <small>{field.hint}</small> : null}
        </div>
      )
    }

    if (field.type === 'checkbox') {
      return (
        <div className={`bt-adm-field${field.wide ? ' wide' : ''}`} key={field.key}>
          <span>{field.label}</span>
          <label className="bt-adm-check">
            <input
              type="checkbox"
              checked={Boolean(value)}
              onChange={(event) => update(field.key, event.target.checked)}
            />
            {field.label}
          </label>
        </div>
      )
    }

    if (field.type === 'select') {
      const options = field.options || []
      return (
        <label className={`bt-adm-field${field.wide ? ' wide' : ''}`} key={field.key}>
          <span>
            {field.label}
            {required ? <em> *</em> : null}
          </span>
          <select
            value={value ?? ''}
            onChange={(event) => update(field.key, event.target.value)}
          >
            {options.map((option) => {
              const item =
                typeof option === 'object'
                  ? option
                  : { value: option, label: option || 'None' }
              return (
                <option
                  key={`${field.key}-${item.value}`}
                  value={item.value}
                  disabled={item.disabled}
                >
                  {item.label}
                </option>
              )
            })}
          </select>
          {field.hint ? <small>{field.hint}</small> : null}
        </label>
      )
    }

    if (field.type === 'textarea') {
      return (
        <label className={`bt-adm-field${field.wide ? ' wide' : ''}`} key={field.key}>
          <span>
            {field.label}
            {required ? <em> *</em> : null}
          </span>
          <textarea
            rows={field.rows || 3}
            value={value ?? ''}
            placeholder={field.placeholder || ''}
            onChange={(event) => update(field.key, event.target.value)}
          />
          {field.hint ? <small>{field.hint}</small> : null}
        </label>
      )
    }

    return (
      <label className={`bt-adm-field${field.wide ? ' wide' : ''}`} key={field.key}>
        <span>
          {field.label}
          {required ? <em> *</em> : null}
        </span>
        <input
          type={field.type || 'text'}
          value={value ?? ''}
          placeholder={field.placeholder || ''}
          onChange={(event) => update(field.key, event.target.value)}
          autoComplete={field.type === 'password' ? 'new-password' : 'off'}
        />
        {field.hint ? <small>{field.hint}</small> : null}
      </label>
    )
  }

  return (
    <div className="bt-adm-modal-wrap" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <form className="bt-adm-modal" onSubmit={submit}>
        <header className="bt-adm-modal-head">
          <div>
            <h2>{title || (isNew ? `Add ${section}` : `Edit ${section}`)}</h2>
            <small style={{ color: '#999aa3', fontSize: 9.5 }}>
              Changes save directly to the live storefront database.
            </small>
          </div>
          <button type="button" onClick={onClose} aria-label="Close">
            <Icon name="x" size={15} />
          </button>
        </header>

        <div className="bt-adm-form">
          {section === 'orders' && record ? (
            <div className="bt-adm-order">
              <div className="bt-adm-order-head">
                <div>
                  <span className="bt-adm-badge o">Order #{record.id}</span>
                  <b>{record.customer}</b>
                  <small>{record.email} · {record.date}</small>
                </div>
                <button
                  type="button"
                  className="bt-adm-btn lt sm"
                  onClick={() => printInvoice(record, db.settings)}
                >
                  <Icon name="download" size={12} /> Print invoice
                </button>
              </div>

              <div className="bt-adm-order-items">
                {(record.items || []).map((item) => (
                  <div key={`${item.id}-${item.name}`}>
                    <span>{item.name}</span>
                    <em>× {item.quantity || 1}</em>
                    <b>{money(Number(item.price || 0) * Number(item.quantity || 1), db.settings)}</b>
                  </div>
                ))}
              </div>

              <div className="bt-adm-order-totals">
                <span>Subtotal <b>{money(record.sub, db.settings)}</b></span>
                <span>Delivery <b>{money(record.delivery, db.settings)}</b></span>
                <span className="grand">Total <b>{money(record.total, db.settings)}</b></span>
              </div>

              <div className="bt-adm-order-ship">
                <div>
                  <small>Ship to</small>
                  <b>{record.ship?.name || record.customer}</b>
                  <span>{record.ship?.address}</span>
                  <span>{[record.ship?.area, record.ship?.upazila, record.ship?.district, record.ship?.division].filter(Boolean).join(', ')}</span>
                  <span>{record.ship?.phone}</span>
                </div>
                <div>
                  <small>Payment</small>
                  <b>{record.pay?.method || '-'}</b>
                  <span>{record.payStatus || '-'}</span>
                  {record.pay?.trx ? <span>TrxID: {record.pay.trx}</span> : null}
                </div>
              </div>
            </div>
          ) : null}

          <div className="bt-adm-field-grid">{mainFields.map(renderField)}</div>

          {advancedFields.length ? (
            <details className="bt-adm-advanced">
              <summary>More options</summary>
              <div className="bt-adm-field-grid">{advancedFields.map(renderField)}</div>
            </details>
          ) : null}
        </div>

        <footer className="bt-adm-modal-foot">
          {error ? <span className="err">{error}</span> : null}
          <button className="bt-adm-btn lt" type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="bt-adm-btn" type="submit" disabled={busy}>
            <Icon name="save" size={14} />
            {busy ? 'Saving...' : 'Save changes'}
          </button>
        </footer>
      </form>
    </div>
  )
}

