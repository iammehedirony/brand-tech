import prisma from '../lib/prisma.js'
import transporter from '../config/mailer.js'
import { env } from '../config/env.js'
import { logger } from '../utils/logger.js'

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}

function orderRows(order) {
  return order.items
    .map((item) => `
      <tr>
        <td>${escapeHtml(item.name)}</td>
        <td>${item.quantity}</td>
        <td>${escapeHtml(item.unitPrice)}</td>
      </tr>
    `)
    .join('')
}

function orderContent(order, recipientName) {
  const total = escapeHtml(order.total)
  return {
    text: [
      `Hello ${recipientName},`,
      `Order #${order.id} has been placed.`,
      ...order.items.map((item) => `${item.name} x ${item.quantity}`),
      `Total: ${order.total}`,
      `Payment method: ${order.paymentMethod}`,
    ].join('\n'),
    html: `
      <h2>BrandTech order #${escapeHtml(order.id)}</h2>
      <p>Hello ${escapeHtml(recipientName)}, your order has been placed successfully.</p>
      <table border="1" cellpadding="8" cellspacing="0">
        <thead><tr><th>Product</th><th>Quantity</th><th>Unit price</th></tr></thead>
        <tbody>${orderRows(order)}</tbody>
      </table>
      <p><strong>Order total:</strong> ${total}</p>
      <p><strong>Payment method:</strong> ${escapeHtml(order.paymentMethod)}</p>
      <p><strong>Payment status:</strong> ${escapeHtml(order.paymentStatus)}</p>
    `,
  }
}

export async function sendOrderNotifications(orderId, requestId) {
  try {
    if (!transporter) {
      logger.info('Order email notifications are disabled because SMTP is not configured.', {
        orderId,
        requestId,
      })
      return
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        user: { select: { name: true, email: true } },
        items: true,
      },
    })
    if (!order?.user?.email) {
      logger.error('Order notification skipped because the customer email is unavailable.', {
        orderId,
        requestId,
      })
      return
    }

    const customerContent = orderContent(order, order.user.name)
    const adminContent = orderContent(order, 'Admin')
    const messages = [
      {
        to: order.user.email,
        subject: `BrandTech order confirmation #${order.id}`,
        ...customerContent,
      },
      {
        to: env.mail.adminEmail,
        subject: `New BrandTech order #${order.id}`,
        ...adminContent,
      },
    ]

    const results = await Promise.allSettled(
      messages.map((message) => transporter.sendMail({
        from: env.mail.from,
        ...message,
      })),
    )
    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        logger.error('Order email notification failed.', {
          orderId,
          requestId,
          recipient: messages[index].to,
          message: result.reason?.message || 'Unknown mail error.',
        })
      }
    })
  } catch (error) {
    logger.error('Order email notification lookup failed.', {
      orderId,
      requestId,
      message: error.message,
    })
  }
}
