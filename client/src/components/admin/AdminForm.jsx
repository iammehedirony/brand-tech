import { useEffect, useMemo, useState } from 'react'
import {
  ADMIN_NAV,
  cleanRecord,
  defaultsFor,
  getFields,
  imageToDataUrl,
  money,
  prepareUserRecord,
  printInvoice,
  ROLE_PERMISSIONS,
  validateRecord,
} from '../../lib/admin'
import Icon from '../ui/Icon'

function MediaPicker({ library, onPick }) {
  const items = (library || []).filter((item) => item.data)

  return (
    <div className="bt-adm-library">
      <div className="bt-adm-library-head">
        <b>Media library</b>
        <small>{items.length} reusable image{items.length === 1 ? '' : 's'}</small>
      </div>
      {items.length ? (
        <div className="bt-adm-library-grid">
          {items.map((item) => (
            <button
              type="button"
              key={item.id}
              onClick={() => onPick(item.data)}
              title={`Use ${item.name}`}
              aria-label={`Use ${item.name}`}
            >
              <img src={item.data} alt="" />
            </button>
          ))}
        </div>
      ) : (
        <p>No images in the library yet. Upload some under Media.</p>
      )}
    </div>
  )
}

function ImageField({ value, onChange, onFile, label, library }) {
  const [busy, setBusy] = useState(false)
  const [libraryOpen, setLibraryOpen] = useState(false)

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
          {(library || []).length ? (
            <button
              type="button"
              className="bt-adm-btn sm lt"
              style={{ marginLeft: 6 }}
              onClick={() => setLibraryOpen((open) => !open)}
            >
              <Icon name="image" size={12} /> Library
            </button>
          ) : null}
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
      {libraryOpen ? (
        <MediaPicker
          library={library}
          onPick={(image) => {
            onChange(image)
            setLibraryOpen(false)
          }}
        />
      ) : null}
    </div>
  )
}

function ImagesField({ value, onChange, library }) {
  const [busy, setBusy] = useState(false)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const images = Array.isArray(value) ? value : []

  async function choose(event) {
    const files = [...(event.target.files || [])]
    event.target.value = ''
    if (!files.length) return
    setBusy(true)
    const next = [...images]
    try {
      for (const file of files) {
        if (next.length >= 6) break
        next.push(await imageToDataUrl(file, 900, 0.82))
      }
      onChange(next)
    } finally {
      setBusy(false)
    }
  }

  function remove(index) {
    onChange(images.filter((_, position) => position !== index))
  }

  function makeMain(index) {
    const next = images.slice()
    const [selected] = next.splice(index, 1)
    onChange([selected, ...next])
  }

  function addFromLibrary(image) {
    if (images.length >= 6 || images.includes(image)) return
    onChange([...images, image])
    if (images.length + 1 >= 6) setLibraryOpen(false)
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
        {busy ? 'Processing...' : 'Add images'}
        <input
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.avif,image/jpeg,image/png,image/webp,image/avif"
          multiple
          onChange={choose}
          disabled={busy || images.length >= 6}
          style={{ display: 'none' }}
        />
      </label>
      {(library || []).length ? (
        <button
          type="button"
          className="bt-adm-btn lt sm"
          style={{ marginLeft: 6 }}
          onClick={() => setLibraryOpen((open) => !open)}
          disabled={images.length >= 6}
        >
          <Icon name="image" size={13} /> From library
        </button>
      ) : null}
      <small style={{ marginLeft: 6 }}>Up to 6 images. The first image is the main image.</small>
      {libraryOpen ? <MediaPicker library={library} onPick={addFromLibrary} /> : null}
    </div>
  )
}

export default function AdminForm({ section, record, db, onClose, onSave, title }) {
  const fields = useMemo(() => getFields(section, db), [section, db])
  const [values, setValues] = useState(() => {
    const base = defaultsFor(section, db)
    const next = { ...base, ...(record || {}) }
    if (section === 'categories' || section === 'brands') {
      next.logo = record?.logo || record?.imageUrl || ''
    }
    if (section === 'banners') {
      next.logo = record?.logo || record?.image || ''
    }
    if (section === 'staff') {
      next.perms = Array.isArray(record?.perms) && record.perms.length
        ? record.perms
        : ROLE_PERMISSIONS[next.role] || ROLE_PERMISSIONS.editor
    }
    if (section === 'customers' || section === 'staff') next.password = ''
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
      const next = { ...current, [key]: value }
      if (key === 'role' && ROLE_PERMISSIONS[value]) {
        next.perms = [...ROLE_PERMISSIONS[value]]
      }
      return next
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
    if (section === 'staff') cleaned.perms = values.perms || []
    if (section === 'customers') cleaned.role = 'customer'

    setBusy(true)
    try {
      if (section === 'customers' || section === 'staff') {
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

  const mainFields = fields.filter((field) => !field.advanced)
  const advancedFields = fields.filter((field) => field.advanced)

  function renderField(field) {
    const value = values[field.key]
    const required = field.required || (field.key === 'password' && isNew)

    if (field.type === 'permissions') {
      return (
        <div className="bt-adm-field wide" key={field.key}>
          <span>{field.label}</span>
          <div className="bt-adm-permissions">
            {ADMIN_NAV.map((group) => (
              <div key={group.label} style={{ gridColumn: '1 / -1' }}>
                <small style={{ color: '#999aa3', fontSize: 8.5, textTransform: 'uppercase', letterSpacing: '.07em' }}>
                  {group.label}
                </small>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6, marginTop: 4 }}>
                  {group.items.map(([key, label]) => (
                    <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 9.5 }}>
                      <input
                        type="checkbox"
                        checked={(values.perms || []).includes(key)}
                        onChange={(event) => {
                          const current = new Set(values.perms || [])
                          if (event.target.checked) current.add(key)
                          else current.delete(key)
                          update('perms', [...current])
                        }}
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )
    }

    if (field.type === 'image') {
      return (
        <div className={`bt-adm-field${field.wide ? ' wide' : ''}`} key={field.key}>
          <span>
            {field.label}
            {required ? <em> *</em> : null}
          </span>
          <ImageField
            value={value || ''}
            library={section === 'banners' ? [] : db.media || []}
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
          <span>{field.label}</span>
          <ImagesField
            value={value}
            library={db.media || []}
            onChange={(next) => update(field.key, next)}
          />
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
                <option key={`${field.key}-${item.value}`} value={item.value}>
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
                <span>Discount <b>{money(record.disc, db.settings)}</b></span>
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
