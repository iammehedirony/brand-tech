import { formatTaka } from '../../lib/builder'

export default function BuilderPrintPreview({
  items,
  total,
  issues,
  settings,
  date,
  onPrint,
  onBack,
}) {
  const currency = settings?.currency || '৳'

  return (
    <section className="bt-print bt-print-view" id="prt">
      <div className="bt-print-actions pbar">
        <button type="button" className="bt-builder-btn" onClick={onPrint}>
          Print or save as PDF
        </button>
        <button
          type="button"
          className="bt-builder-btn is-light"
          onClick={onBack}
        >
          Back to builder
        </button>
      </div>

      <div className="bt-print-sheet pq">
        <div className="bt-print-head">
          <div>
            {settings?.logo ? (
              <img src={settings.logo} alt="BrandTech" />
            ) : (
              <strong className="bt-print-brand">
                Brand<span>Tech</span>
              </strong>
            )}
            <div className="bt-print-muted">
              {settings?.address || 'Dhaka, Bangladesh'}
              {settings?.phone ? ` · ${settings.phone}` : ''}
            </div>
          </div>
          <div className="bt-print-meta">
            <b>PC Build Quotation</b>
            <div className="bt-print-muted">
              Date: {date}
              <br />
              Valid for 3 days
            </div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Part</th>
              <th>Product</th>
              <th className="right">Price</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.slot}>
                <td>{item.slot}</td>
                <td>
                  {item.product.name}
                  {item.quantity > 1 ? ` x${item.quantity}` : ''}
                </td>
                <td className="right">
                  {formatTaka(item.total, currency)}
                </td>
              </tr>
            ))}
            <tr>
              <td colSpan="2" className="right">
                <b>Estimated total</b>
              </td>
              <td className="right">
                <b>{formatTaka(total, currency)}</b>
              </td>
            </tr>
          </tbody>
        </table>

        <p className={`bt-print-issues ${issues.length ? 'has-issues' : ''}`}>
          {issues.length
            ? issues.map((issue) => <span key={issue}>{issue}</span>)
            : 'All selected parts passed our compatibility checks.'}
        </p>

        <div className="bt-print-sign">
          {settings?.sign ? <img src={settings.sign} alt="" /> : <div />}
          <span>{settings?.signName || 'Authorized signature'}</span>
        </div>

        <p className="bt-print-foot">
          Prices and stock may change. This is a quotation, not a tax invoice.
        </p>
      </div>
    </section>
  )
}
