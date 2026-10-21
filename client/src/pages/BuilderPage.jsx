import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import AutoBuilder from '../components/builder/AutoBuilder'
import BuilderRow from '../components/builder/BuilderRow'
import BuilderPrintPreview from '../components/builder/BuilderPrintPreview'
import BuilderSummary from '../components/builder/BuilderSummary'
import PartPicker from '../components/builder/PartPicker'
import ReadyBuilds from '../components/builder/ReadyBuilds'
import { useCart } from '../hooks/useCart'
import { useCatalogQuery } from '../hooks/queries/useCatalogQuery'
import {
  useBuilderMutations,
  useBuilderPartsQuery,
  useSavedBuildsQuery,
} from '../hooks/queries/useBuilderResources'
import { getSellingPrice } from '../lib/catalog'
import {
  buildItems,
  buildPowerMeter,
  buildTotal,
  checkBuild,
  getBuilderSlots,
  getSlotProduct,
  getSlotQuantity,
  makeSharePayload,
  parseSharePayload,
  selectedSlotCount,
} from '../lib/builder'
import {
  downloadBuildImage,
  downloadBuildPdf,
} from '../lib/builderQuote'

export default function BuilderPage() {
  const { db } = useCatalogQuery()
  const { addManyToCart, currentUser } = useCart()
  const partsQuery = useBuilderPartsQuery()
  const savedBuildsQuery = useSavedBuildsQuery(Boolean(currentUser))
  const {
    validateMutation,
    estimateMutation,
    createMutation,
    deleteMutation,
  } = useBuilderMutations()
  const { payload } = useParams()
  const navigate = useNavigate()

  const products = useMemo(() => partsQuery.data || [], [partsQuery.data])
  const productMap = useMemo(
    () => new Map(products.map((product) => [Number(product.id), product])),
    [products],
  )
  const slots = useMemo(() => getBuilderSlots({}), [])
  const shared = useMemo(
    () => parseSharePayload(payload, slots, products),
    [payload, products, slots],
  )
  const [selected, setSelected] = useState(shared.selected)
  const [quantities, setQuantities] = useState(shared.quantities)
  const [picker, setPicker] = useState(null)
  const [printOpen, setPrintOpen] = useState(false)
  const [printDate, setPrintDate] = useState('')
  const [serverValidation, setServerValidation] = useState(null)
  const [serverEstimate, setServerEstimate] = useState(null)
  const [toast, setToast] = useState(() =>
    Object.keys(shared.selected).length
      ? { message: 'Shared build loaded', id: 0 }
      : null,
  )
  const rowsRef = useRef(null)

  const notify = (message) => {
    setToast({ message, id: Date.now() })
  }

  useEffect(() => {
    if (!toast) return undefined

    const timer = window.setTimeout(() => setToast(null), 2200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const items = buildItems(selected, quantities, slots, productMap, db.settings)
  const total = serverEstimate?.totalEstimatedPrice ?? buildTotal(
    selected,
    quantities,
    slots,
    productMap,
    db.settings,
  )
  const chosen = selectedSlotCount(selected, slots, productMap)
  const issues =
    Object.keys(selected).length && serverValidation
      ? [...(serverValidation.errors || []), ...(serverValidation.warnings || [])]
      : checkBuild(selected, quantities, slots, products)
  const power = buildPowerMeter(
    selected,
    quantities,
    slots,
    products,
    productMap,
  )
  const savedBuilds = savedBuildsQuery.data || []

  useEffect(() => {
    if (!Object.keys(selected).length) {
      return undefined
    }

    const input = { selections: selected, quantities }
    const timer = window.setTimeout(() => {
      validateMutation.mutate(input, {
        onSuccess: setServerValidation,
      })
      estimateMutation.mutate(input, {
        onSuccess: setServerEstimate,
      })
    }, 250)

    return () => window.clearTimeout(timer)
  }, [selected, quantities, estimateMutation, validateMutation])

  function scrollToRows() {
    window.setTimeout(() => {
      rowsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 30)
  }

  function selectPart(productId) {
    setSelected((current) => ({ ...current, [picker]: productId }))
    setQuantities((current) => ({ ...current, [picker]: 1 }))
    setPicker(null)
  }

  function removePart(index) {
    setSelected((current) => {
      const next = { ...current }
      delete next[index]
      return next
    })
    setQuantities((current) => {
      const next = { ...current }
      delete next[index]
      return next
    })
  }

  function changeQuantity(index, delta) {
    setQuantities((current) => ({
      ...current,
      [index]: Math.max(
        1,
        Math.min(
          slots[index].max,
          getSlotQuantity(current, slots, index) + delta,
        ),
      ),
    }))
  }

  function clearBuild() {
    setSelected({})
    setQuantities({})
  }

  function loadReadyBuild(build) {
    const nextSelected = {}
    const nextQuantities = {}
    let missing = 0

    Object.entries(build.parts).forEach(([slotName, id]) => {
      const index = slots.findIndex((slot) => slot.name === slotName)
      const product = productMap.get(Number(id))
      if (
        index < 0 ||
        !product ||
        product.active === false ||
        Number(product.stock) <= 0
      ) {
        missing += 1
        return
      }

      nextSelected[index] = product.id
      nextQuantities[index] = 1
    })

    setSelected(nextSelected)
    setQuantities(nextQuantities)
    scrollToRows()
    notify(
      missing
        ? `Build loaded. ${missing} part(s) are out of stock and were skipped.`
        : 'Build loaded. You can change any part.',
    )
  }

  function addReadyBuild(build) {
    const inStock = Object.values(build.parts)
      .map((id) => productMap.get(Number(id)))
      .filter((product) => product && Number(product.stock) > 0)

    if (!inStock.length) {
      notify('These parts are out of stock')
      return
    }

    addManyToCart(inStock.map((product) => ({ id: product.id, quantity: 1 })))
    navigate('/cart')
  }

  function addAutoParts(parts) {
    const count = addManyToCart(
      parts.map((product) => ({ id: product.id, quantity: 1 })),
    )
    if (!count) {
      notify('These parts are out of stock')
      return
    }

    navigate('/cart')
  }

  function loadAutoParts(parts) {
    const nextSelected = {}
    const nextQuantities = {}

    parts.forEach((product) => {
      const index = slots.findIndex((slot) => slot.name === product.part)
      if (index < 0) return
      nextSelected[index] = product.id
      nextQuantities[index] = 1
    })

    setSelected(nextSelected)
    setQuantities(nextQuantities)
    scrollToRows()
    notify('Build loaded. You can change any part.')
  }

  function addBuildToCart() {
    if (!items.length) {
      notify('Choose at least one part first')
      return
    }

    const count = addManyToCart(
      items.map((item) => ({
        id: item.product.id,
        quantity: item.quantity,
      })),
    )
    notify(`${count} item${count === 1 ? '' : 's'} added to cart`)
  }

  function saveBuild() {
    if (!items.length) {
      notify('Choose at least one part first')
      return
    }

    if (!currentUser) {
      notify('Sign in to save your build')
      return
    }

    createMutation.mutate(
      {
        name: `Build ${savedBuilds.length + 1}`,
        selections: selected,
        quantities,
      },
      {
        onSuccess: () => notify('Build saved'),
        onError: (error) => notify(error.apiError?.message || error.message),
      },
    )
  }

  function loadSavedBuild(build) {
    setSelected({ ...(build.selections || {}) })
    setQuantities({ ...(build.quantities || {}) })
    scrollToRows()
    notify('Build loaded')
  }

  function deleteSavedBuild(build) {
    deleteMutation.mutate(build.id, {
      onSuccess: () => notify('Build deleted'),
      onError: (error) => notify(error.apiError?.message || error.message),
    })
  }

  async function shareBuild() {
    if (!items.length) {
      notify('Choose at least one part first')
      return
    }

    const sharePayload = makeSharePayload(selected, quantities, slots)
    const url = `${window.location.origin}${window.location.pathname}#/b/${sharePayload}`

    try {
      await navigator.clipboard.writeText(url)
      notify('Share link copied')
    } catch {
      const input = document.createElement('textarea')
      input.value = url
      input.style.position = 'fixed'
      input.style.opacity = '0'
      document.body.appendChild(input)
      input.select()

      try {
        document.execCommand('copy')
        notify('Share link copied')
      } catch {
        notify('Could not copy the link')
      }

      input.remove()
    }
  }

  function openPrint() {
    if (!items.length) {
      notify('Choose at least one part first')
      return
    }

    setPrintDate(new Date().toISOString().slice(0, 10))
    setPrintOpen(true)
    window.scrollTo(0, 0)
  }

  function printPage() {
    try {
      window.print()
    } catch {
      notify('Printing is not available here. Use the PDF or image quote.')
    }
  }

  async function downloadQuote() {
    if (!items.length) {
      notify('Choose at least one part first')
      return
    }

    const saved = await downloadBuildImage(
      items,
      total,
      issues,
      db.settings,
    )
    if (!saved) notify('Could not create the image')
  }

  async function downloadQuotePdf() {
    if (!items.length) {
      notify('Choose at least one part first')
      return
    }

    const saved = await downloadBuildPdf(items, total, issues, db.settings)
    if (!saved) notify('Could not create the PDF')
  }

  const pickerSlot = picker === null ? null : slots[picker]

  if (partsQuery.isLoading) {
    return <div className="bt-empty-state" aria-live="polite">Loading builder parts...</div>
  }

  if (partsQuery.error) {
    return <div className="bt-empty-state" role="alert">Could not load builder parts.</div>
  }

  if (printOpen) {
    return (
      <>
        <BuilderPrintPreview
          items={items}
          total={total}
          issues={issues}
          settings={db.settings}
          date={printDate}
          onPrint={printPage}
          onBack={() => setPrintOpen(false)}
        />

        <div
          className={`bt-builder-toast ${toast ? 'is-visible' : ''}`}
          role="status"
          aria-live="polite"
        >
          {toast?.message}
        </div>
      </>
    )
  }

  return (
    <section className="bt-builder">
      <h1>PC Builder</h1>
      <p className="bt-builder-sub">
        Choose a part for each step. Your estimated total updates on the right.
      </p>

      <ReadyBuilds
        products={products}
        settings={db.settings}
        onLoad={loadReadyBuild}
        onAddToCart={addReadyBuild}
      />

      <AutoBuilder
        products={products}
        slots={slots}
        settings={db.settings}
        onAddParts={addAutoParts}
        onLoadParts={loadAutoParts}
        notify={notify}
      />

      <div className="bt-builder-layout">
        <div className="bt-builder-rows" ref={rowsRef}>
          {slots.map((slot, index) => {
            const product = getSlotProduct(
              selected,
              slots,
              index,
              productMap,
            )
            const quantity = getSlotQuantity(quantities, slots, index)
            const price = product
              ? getSellingPrice(product, db.settings)
              : 0

            return (
              <BuilderRow
                key={slot.id || slot.name}
                slot={slot}
                product={product}
                quantity={quantity}
                price={price}
                currency={db.settings?.currency || '৳'}
                onChoose={() => setPicker(index)}
                onRemove={() => removePart(index)}
                onQuantity={(delta) => changeQuantity(index, delta)}
              />
            )
          })}
        </div>

        <BuilderSummary
          items={items}
          total={total}
          chosen={chosen}
          totalSlots={slots.length}
          issues={issues}
          power={power}
          currency={db.settings?.currency || '৳'}
          savedBuilds={savedBuilds}
          onAdd={addBuildToCart}
          onClear={clearBuild}
          onSave={saveBuild}
          onPdf={downloadQuotePdf}
          onImage={downloadQuote}
          onPrint={openPrint}
          onShare={shareBuild}
          onLoadBuild={loadSavedBuild}
          onDeleteBuild={deleteSavedBuild}
        />
      </div>

      {pickerSlot ? (
        <PartPicker
          slot={pickerSlot}
          slotIndex={picker}
          selected={selected}
          quantities={quantities}
          slots={slots}
          products={products}
          settings={db.settings}
          onSelect={selectPart}
          onClose={() => setPicker(null)}
        />
      ) : null}

      <div
        className={`bt-builder-toast ${toast ? 'is-visible' : ''}`}
        role="status"
        aria-live="polite"
      >
        {toast?.message}
      </div>
    </section>
  )
}
