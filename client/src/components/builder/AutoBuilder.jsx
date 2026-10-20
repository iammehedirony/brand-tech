import { useState } from 'react'
import { getSellingPrice } from '../../lib/catalog'
import {
  autoBuild,
  checkBuild,
  formatTaka,
} from '../../lib/builder'

const QUICK_BUDGETS = [30000, 50000, 80000, 120000]

export default function AutoBuilder({
  products,
  slots,
  settings,
  onAddParts,
  onLoadParts,
  notify,
}) {
  const [budget, setBudget] = useState('')
  const [purpose, setPurpose] = useState('Gaming')
  const [peripherals, setPeripherals] = useState(false)
  const [result, setResult] = useState(null)

  function runAuto(value = budget) {
    const amount = Number(value)
    if (!(amount > 0)) {
      setResult(null)
      notify('Enter your budget first')
      return
    }

    const next = autoBuild(products, amount, purpose, peripherals, settings)
    setResult({ ...next, budget: amount })
  }

  function applyQuickBudget(value) {
    setBudget(String(value))
    runAuto(value)
  }

  const issues = result?.parts
    ? checkBuild(
        Object.fromEntries(
          result.parts.map((product) => {
            const index = slots.findIndex(
              (slot) => slot.name === product.part,
            )
            return [index, product.id]
          }),
        ),
        {},
        slots,
        products,
      )
    : []

  return (
    <section className="bt-builder-auto" id="auto">
      <h3>Auto PC builder</h3>
      <p>
        Enter your budget. We check stock, prices, socket, memory type, power
        supply and case size, then pick the best compatible build. No AI is
        used, only fixed rules.
      </p>

      <div className="bt-builder-inline-actions">
        <input
          type="number"
          min="0"
          value={budget}
          onChange={(event) => setBudget(event.target.value)}
          placeholder="Budget, e.g. 60000"
          aria-label="PC build budget"
        />
        <select
          value={purpose}
          onChange={(event) => setPurpose(event.target.value)}
          aria-label="Purpose"
        >
          <option>Gaming</option>
          <option>Editing</option>
          <option>Office</option>
        </select>
        <label className="bt-builder-check">
          <input
            type="checkbox"
            checked={peripherals}
            onChange={(event) => setPeripherals(event.target.checked)}
          />
          Add monitor, keyboard and mouse
        </label>
        <button
          type="button"
          className="bt-builder-btn"
          onClick={() => runAuto()}
        >
          Build for me
        </button>
      </div>

      <div className="bt-builder-inline-actions bt-builder-quick">
        <small>Quick budgets:</small>
        {QUICK_BUDGETS.map((value) => (
          <button
            key={value}
            type="button"
            className="bt-builder-chip"
            onClick={() => applyQuickBudget(value)}
          >
            {formatTaka(value, settings?.currency || '৳')}
          </button>
        ))}
      </div>

      <div aria-live="polite">
        {result?.fail ? (
          <div className="bt-builder-auto-result">
            <p>
              {result.minimum
                ? `We could not build a complete PC within ${formatTaka(
                    result.budget,
                    settings?.currency || '৳',
                  )}. The cheapest compatible build right now costs about ${formatTaka(
                    result.minimum,
                    settings?.currency || '৳',
                  )}.`
                : 'There are not enough compatible, in-stock parts to build a PC right now.'}
            </p>
          </div>
        ) : null}

        {result?.parts ? (
          <div className="bt-builder-auto-result">
            {result.parts.map((product) => (
              <div className="bt-builder-auto-line" key={product.id}>
                <span>{product.part}</span>
                <a href={`#/p/${product.id}`}>{product.name}</a>
                <b>
                  {formatTaka(
                    getSellingPrice(product, settings),
                    settings?.currency || '?',
                  )}
                </b>
              </div>
            ))}
            <div className="bt-builder-auto-total">
              <span>Total</span>
              <b>{formatTaka(result.total, settings?.currency || '৳')}</b>
            </div>
            <div className="bt-builder-auto-total">
              <span>Remaining budget</span>
              <b>{formatTaka(result.left, settings?.currency || '৳')}</b>
            </div>
            {issues.length ? (
              <p className="bt-builder-auto-warning">
                {issues.map((issue) => (
                  <span key={issue}>{issue}</span>
                ))}
              </p>
            ) : (
              <p className="bt-builder-auto-ok">
                All parts passed the compatibility checks.
              </p>
            )}
            <div className="bt-builder-inline-actions">
              <button
                type="button"
                className="bt-builder-btn"
                onClick={() => onAddParts(result.parts)}
              >
                Add all to cart
              </button>
              <button
                type="button"
                className="bt-builder-btn is-light"
                onClick={() => onLoadParts(result.parts)}
              >
                Open in PC Builder
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  )
}

