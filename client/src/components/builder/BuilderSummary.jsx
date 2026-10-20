import { formatTaka } from '../../lib/builder'

export default function BuilderSummary({
  items,
  total,
  chosen,
  totalSlots,
  issues,
  power,
  currency,
  savedBuilds,
  onAdd,
  onClear,
  onSave,
  onPdf,
  onImage,
  onPrint,
  onShare,
  onLoadBuild,
  onDeleteBuild,
}) {
  return (
    <aside className="bt-builder-summary">
      <h3>Your build</h3>

      {issues.length ? (
        <div className="bt-builder-warning">
          {issues.map((issue) => (
            <span key={issue}>⚠ {issue}</span>
          ))}
        </div>
      ) : null}

      <ul className="bt-builder-summary-list">
        {items.length ? (
          items.map((item) => (
            <li key={item.slot}>
              <span>
                {item.slot}
                {item.quantity > 1 ? ` x${item.quantity}` : ''}
              </span>
              <span>{formatTaka(item.total, currency)}</span>
            </li>
          ))
        ) : (
          <li>
            <span>Nothing selected yet</span>
          </li>
        )}
      </ul>

      {power ? (
        <div className="bt-builder-meter">
          <div className="bt-builder-meter-head">
            <span>Estimated power</span>
            <b>
              {power.estimate}W
              {power.capacity ? ` of ${power.capacity}W` : ''}
            </b>
          </div>
          <div className="bt-builder-meter-bar">
            <i
              style={{
                width: `${power.width}%`,
                background: power.color,
              }}
            />
          </div>
          <small>
            {power.capacity
              ? `${power.percent}% of the power supply. Rough guide.`
              : 'Choose a power supply to see the load.'}
          </small>

          {power.fps ? (
            <>
              <div className="bt-builder-meter-head bt-builder-meter-fps">
                <span>Rough FPS at 1080p</span>
                <b>
                  Esports ~{power.fps.esports} · AAA ~{power.fps.aaa}
                </b>
              </div>
              <small>
                1440p AAA ~{power.fps.quadHd} FPS. Very rough guide. Real FPS
                depends on the game and settings.
              </small>
            </>
          ) : null}

          {power.hints.map((hint) => (
            <div className="bt-builder-hint" key={hint}>
              {hint}
            </div>
          ))}
        </div>
      ) : null}

      <div className="bt-builder-progress">
        <i style={{ width: `${(chosen / totalSlots) * 100}%` }} />
      </div>

      <div className="bt-builder-total-row">
        <span>
          {chosen} of {totalSlots} parts chosen
        </span>
      </div>

      <div className="bt-builder-total-row">
        <span>Estimated total</span>
        <b>{formatTaka(total, currency)}</b>
      </div>

      <button
        type="button"
        className="bt-builder-btn bt-builder-block"
        onClick={onAdd}
      >
        Add build to cart
      </button>
      <button
        type="button"
        className="bt-builder-btn is-ghost bt-builder-block"
        onClick={onClear}
      >
        Clear all
      </button>

      <div className="bt-builder-summary-actions">
        <button type="button" className="bt-builder-btn is-light is-small" onClick={onSave}>
          Save build
        </button>
        <button type="button" className="bt-builder-btn is-light is-small" onClick={onPdf}>
          PDF quote
        </button>
        <button type="button" className="bt-builder-btn is-light is-small" onClick={onImage}>
          Image quote
        </button>
        <button type="button" className="bt-builder-btn is-light is-small" onClick={onPrint}>
          Print page
        </button>
        <button type="button" className="bt-builder-btn is-light is-small" onClick={onShare}>
          Share link
        </button>
      </div>

      {savedBuilds.length ? (
        <div className="bt-builder-saved">
          <h4>Saved builds</h4>
          {savedBuilds.map((build) => (
            <div className="bt-builder-saved-row" key={build.id}>
              <span>
                {build.name}{' '}
                <small>{formatTaka(build.total, currency)}</small>
              </span>
              <button
                type="button"
                className="bt-builder-btn is-light is-small"
                onClick={() => onLoadBuild(build)}
              >
                Load
              </button>
              <button
                type="button"
                className="bt-builder-btn is-light is-small"
                onClick={() => onDeleteBuild(build)}
                aria-label={`Delete ${build.name}`}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </aside>
  )
}
