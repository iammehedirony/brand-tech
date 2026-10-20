import { formatTaka } from './builder'

function escapeHtml(value) {
  return String(value ?? '').replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[character],
  )
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

export function openBuildQuote(items, total, issues, settings, autoPrint) {
  if (!items.length) return false

  const win = window.open('', '_blank', 'width=920,height=760')
  if (!win) return false

  const currency = settings?.currency || '৳'
  const rows = items
    .map(
      (item) => `
        <tr>
          <td>${escapeHtml(item.slot)}</td>
          <td>${escapeHtml(item.product.name)}${
            item.quantity > 1 ? ` x${item.quantity}` : ''
          }</td>
          <td class="right">${escapeHtml(
            formatTaka(item.total, currency),
          )}</td>
        </tr>`,
    )
    .join('')
  const issueRows = issues.length
    ? issues.map((issue) => `<p>${escapeHtml(issue)}</p>`).join('')
    : '<p class="ok">All selected parts passed our compatibility checks.</p>'

  win.document.write(`<!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>BrandTech PC Build Quotation</title>
        <style>
          *{box-sizing:border-box}
          body{margin:0;padding:36px;color:#17181a;background:#fff;font:14px/1.5 Poppins,Arial,sans-serif}
          .sheet{width:min(100%,820px);margin:auto}
          .head{display:flex;justify-content:space-between;gap:20px;border-bottom:3px solid #ff6a00;padding-bottom:14px;margin-bottom:20px}
          .head img{height:50px;max-width:220px;object-fit:contain}
          .brand{font-size:28px;font-weight:800}
          .brand span{color:#ff6a00}
          .muted{color:#666;font-size:12px}
          h1{font-size:20px;margin:0 0 4px}
          table{width:100%;border-collapse:collapse;margin-top:18px}
          th,td{padding:9px 6px;border-bottom:1px solid #e5e5e5;text-align:left;vertical-align:top}
          th{color:#555;font-size:12px;text-transform:uppercase;letter-spacing:.06em}
          .right{text-align:right;white-space:nowrap}
          .total td{padding-top:14px;font-size:17px;font-weight:700;border-bottom:0}
          .total td:last-child{color:#ff6a00}
          .issues{margin-top:20px;padding:12px 14px;border-radius:10px;background:#fff7ed;color:#9a3412;font-size:12px}
          .issues p{margin:0 0 6px}
          .issues p:last-child{margin:0}
          .ok{color:#15803d;background:#f0fdf4;padding:10px 12px;border-radius:8px}
          .sign{margin-top:54px;width:240px}
          .sign img{height:50px;object-fit:contain}
          .sign div{border-top:1px solid #17181a;padding-top:5px;font-size:12px;margin-top:4px}
          .foot{margin-top:18px;color:#777;font-size:11px}
          @media print{body{padding:0}.sheet{width:100%}}
        </style>
      </head>
      <body>
        <main class="sheet">
          <div class="head">
            <div>
              ${
                settings?.logo
                  ? `<img src="${escapeHtml(settings.logo)}" alt="BrandTech">`
                  : '<div class="brand">Brand<span>Tech</span></div>'
              }
              <div class="muted">${escapeHtml(
                settings?.address || 'Dhaka, Bangladesh',
              )} · ${escapeHtml(settings?.phone || '')}</div>
            </div>
            <div class="right">
              <h1>PC Build Quotation</h1>
              <div class="muted">Date: ${today()}<br>Valid for 3 days</div>
            </div>
          </div>

          <table>
            <thead>
              <tr><th>Part</th><th>Product</th><th class="right">Price</th></tr>
            </thead>
            <tbody>
              ${rows}
              <tr class="total">
                <td colspan="2" class="right">Estimated total</td>
                <td class="right">${escapeHtml(
                  formatTaka(total, currency),
                )}</td>
              </tr>
            </tbody>
          </table>

          <div class="issues">${issueRows}</div>

          <div class="sign">
            ${
              settings?.sign
                ? `<img src="${escapeHtml(settings.sign)}" alt="">`
                : '<div style="height:50px"></div>'
            }
            <div>${escapeHtml(
              settings?.signName || 'Authorized signature',
            )}</div>
          </div>

          <p class="foot">Prices and stock may change. This is a quotation, not a tax invoice.</p>
        </main>
      </body>
    </html>`)
  win.document.close()
  win.focus()

  if (autoPrint) {
    window.setTimeout(() => {
      try {
        win.print()
      } catch {
        win.close()
      }
    }, 350)
  }

  return true
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function downloadBuildPdf(items, total, issues, settings) {
  if (!items.length) return false

  try {
    const { jsPDF } = await import('jspdf')
    const doc = new jsPDF({ unit: 'mm', format: 'a4' })
    const currency = settings?.currency || '৳'
    const right = (text, x, y) =>
      doc.text(String(text), x, y, { align: 'right' })

    doc.setFillColor(20, 20, 22)
    doc.rect(0, 0, 210, 28, 'F')
    doc.setFillColor(255, 106, 0)
    doc.rect(0, 0, 210, 1.5, 'F')
    doc.setTextColor(255, 106, 0)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(20)
    doc.text('BrandTech International', 12, 14)
    doc.setTextColor(220, 220, 220)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.text(
      `${settings?.phone || ''}  |  ${settings?.address || 'Dhaka, Bangladesh'}`,
      12,
      21,
    )
    doc.setTextColor(20, 20, 20)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(15)
    doc.text('PC Build Quotation', 12, 40)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(100, 100, 100)
    doc.text(
      `Date: ${today()}  |  Prices may change. Valid for 3 days.`,
      12,
      46,
    )
    doc.setTextColor(20, 20, 20)

    let y = 56
    doc.setFontSize(9)
    doc.setFont('helvetica', 'bold')
    doc.text('Part', 12, y)
    doc.text('Product', 50, y)
    right('Price', 198, y)
    doc.setFont('helvetica', 'normal')
    doc.setDrawColor(190, 190, 195)
    doc.line(12, y + 1.5, 198, y + 1.5)
    y += 7

    items.forEach((item) => {
      const label = `${item.product.name}${
        item.quantity > 1 ? ` x${item.quantity}` : ''
      }`
      const lines = doc.splitTextToSize(label, 116)
      const rowHeight = Math.max(10, lines.length * 4.5 + 4)

      if (y + rowHeight > 280) {
        doc.addPage()
        y = 20
      }

      doc.setTextColor(120, 120, 126)
      doc.text(item.slot, 12, y)
      doc.setTextColor(20, 20, 20)
      doc.text(lines, 50, y)
      right(formatTaka(item.total, currency), 198, y)
      doc.setDrawColor(229, 229, 231)
      doc.line(12, y + rowHeight - 2, 198, y + rowHeight - 2)
      y += rowHeight
    })

    if (y > 262) {
      doc.addPage()
      y = 24
    }

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(12)
    doc.setTextColor(255, 106, 0)
    doc.text(`Estimated total: ${formatTaka(total, currency)}`, 12, y + 6)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(110, 110, 115)
    doc.text(
      doc.splitTextToSize(
        issues.length
          ? issues.map((issue) => `! ${issue}`).join('\n')
          : 'All selected parts passed our compatibility checks.',
        186,
      ),
      12,
      y + 14,
    )

    const signatureY = Math.min(y + 32, 268)
    if (settings?.sign) {
      try {
        const properties = doc.getImageProperties(settings.sign)
        const height = 14
        doc.addImage(
          settings.sign,
          'PNG',
          140,
          signatureY - 16,
          (height * properties.width) / properties.height,
          height,
        )
      } catch {
        doc.setTextColor(20, 20, 20)
      }
    }
    doc.setDrawColor(100, 100, 100)
    doc.line(140, signatureY, 198, signatureY)
    doc.setFontSize(8)
    doc.setTextColor(100, 100, 100)
    doc.text(
      settings?.signName || 'Authorized signature',
      140,
      signatureY + 4,
    )

    doc.save(`brandtech-quotation-${today()}.pdf`)
    return true
  } catch {
    return false
  }
}

export async function downloadBuildImage(items, total, issues, settings) {
  if (!items.length) return false

  const width = 900
  const rowHeight = 44
  const height =
    230 + items.length * rowHeight + Math.max(1, issues.length) * 24 + 150
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) return false

  const currency = settings?.currency || '৳'
  const font = 'Poppins, Arial, sans-serif'
  context.fillStyle = '#0f0f12'
  context.fillRect(0, 0, width, height)

  const gradient = context.createLinearGradient(0, 0, width, 0)
  gradient.addColorStop(0, '#ffa133')
  gradient.addColorStop(1, '#ff3d00')
  context.fillStyle = gradient
  context.fillRect(0, 0, width, 8)

  context.fillStyle = '#fff'
  context.font = `bold 30px ${font}`
  context.fillText('BrandTech International', 40, 66)
  context.font = `15px ${font}`
  context.fillStyle = '#a5a8b0'
  context.fillText(
    `PC Build Quotation  |  ${today()}  |  ${settings?.phone || ''}`,
    40,
    96,
  )

  let y = 146
  context.font = `bold 13px ${font}`
  context.fillStyle = '#ff8a1f'
  context.fillText('PART', 40, y)
  context.fillText('PRODUCT', 200, y)
  context.textAlign = 'right'
  context.fillText('PRICE', width - 40, y)
  context.textAlign = 'left'
  y += 12

  items.forEach((item) => {
    y += rowHeight
    context.fillStyle = '#262629'
    context.fillRect(40, y - rowHeight + 10, width - 80, 1)
    context.font = `14px ${font}`
    context.fillStyle = '#a5a8b0'
    context.fillText(item.slot, 40, y - 12)
    context.fillStyle = '#fff'

    let label = item.product.name
    if (item.quantity > 1) label += ` x${item.quantity}`
    if (context.measureText(label).width > 420) {
      while (
        context.measureText(`${label}...`).width > 420 &&
        label.length > 1
      ) {
        label = label.slice(0, -1)
      }
      label += '...'
    }

    context.fillText(label, 200, y - 12)
    context.textAlign = 'right'
    context.fillText(formatTaka(item.total, currency), width - 40, y - 12)
    context.textAlign = 'left'
  })

  y += 44
  context.font = `bold 24px ${font}`
  context.fillStyle = '#ff8a1f'
  context.textAlign = 'right'
  context.fillText(
    `Total  ${formatTaka(total, currency)}`,
    width - 40,
    y,
  )
  context.textAlign = 'left'
  y += 36
  context.font = `13px ${font}`

  const messages = issues.length
    ? issues
    : ['All selected parts passed our compatibility checks.']

  messages.forEach((message) => {
    context.fillStyle = issues.length ? '#ffb27a' : '#86efac'
    context.fillText(`${issues.length ? '! ' : 'OK  '}${message}`, 40, y)
    y += 24
  })

  context.fillStyle = '#e9e9ec'
  context.font = `bold 14px ${font}`
  context.fillText(
    settings?.signName || 'Authorized signature',
    40,
    height - 58,
  )
  context.fillStyle = '#555'
  context.fillRect(40, height - 74, 200, 1)
  context.fillStyle = '#6b6e75'
  context.font = `13px ${font}`
  context.fillText(
    'Prices may change. Valid for 3 days.',
    40,
    height - 28,
  )

  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, 'image/png'),
  )
  if (!blob) return false

  downloadBlob(blob, `brandtech-quotation-${today()}.png`)
  return true
}
