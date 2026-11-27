import { verifyReceipt } from './_lib/auth.js'
import { bridgeQuery } from './_lib/bridge.js'

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function money(value) {
  return `₹${Number(value || 0).toFixed(2)}`
}

function paymentLabel(method) {
  return ({
    cash: 'Cash',
    demo_cash: 'Cash',
    upi: 'UPI',
    demo_upi: 'UPI',
    card: 'Card',
    demo_card: 'Card',
  })[String(method || '').toLowerCase()] || String(method || '—')
}

function dateLabel(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString()
}

function receiptHtml(order, items) {
  const lines = items.map((item) => `
    <tr>
      <td>${esc(item.item_name)}</td>
      <td class="center">${esc(item.quantity)}</td>
      <td class="right">${money(item.subtotal)}</td>
    </tr>
  `).join('')

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Receipt ${esc(order.token_no)} — Marwadi Canteen</title>
  <style>
    body { font-family: Arial, sans-serif; color: #333; max-width: 620px; margin: 40px auto; padding: 0 20px; }
    h1 { margin: 0; font-size: 24px; color: #005a3b; }
    .sub { color: #666; margin: 4px 0 24px; }
    .row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #eee; }
    table { width: 100%; border-collapse: collapse; margin-top: 22px; }
    th, td { padding: 10px 8px; border-bottom: 1px solid #eee; text-align: left; }
    th { color: #666; font-size: 12px; text-transform: uppercase; }
    .center { text-align: center; } .right { text-align: right; }
    .total { font-size: 20px; font-weight: 700; color: #005a3b; border-top: 2px solid #005a3b; }
    .footer { margin-top: 30px; text-align: center; color: #888; font-size: 12px; }
    button { margin-top: 24px; padding: 12px 20px; border: 0; border-radius: 10px; background: #00b074; color: #fff; font-weight: 700; cursor: pointer; }
    @media print { button { display: none; } body { margin: 0; } }
  </style>
</head>
<body>
  <h1>Marwadi Canteen</h1>
  <p class="sub">Receipt · ${esc(order.token_no)}</p>

  <div class="row"><span>Customer</span><span>${esc(order.customer_name)}</span></div>
  <div class="row"><span>Phone</span><span>${esc(order.customer_phone)}</span></div>
  <div class="row"><span>Date</span><span>${esc(dateLabel(order.created_at))}</span></div>
  <div class="row"><span>Payment</span><span>${esc(paymentLabel(order.payment_method))} · ${esc(order.payment_status)}</span></div>
  ${order.transaction_id ? `<div class="row"><span>Transaction</span><span>${esc(order.transaction_id)}</span></div>` : ''}

  <table>
    <thead><tr><th>Item</th><th class="center">Qty</th><th class="right">Amount</th></tr></thead>
    <tbody>${lines}</tbody>
  </table>

  <div class="row total"><span>Total</span><span>${money(order.total_amount)}</span></div>

  <button onclick="window.print()">Print receipt</button>
  <div class="footer">Thank you for ordering at Marwadi Canteen.</div>
</body>
</html>`
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Method not allowed.' })
  }

  const payload = verifyReceipt(req.query?.token)
  if (!payload) return res.status(401).json({ error: 'This receipt link is invalid or has expired.' })

  try {
    const orders = await bridgeQuery(
      `SELECT *, created_at::text AS created_at, updated_at::text AS updated_at
       FROM orders
       WHERE id = ? AND customer_phone = ? LIMIT 1`,
      [payload.order_id, payload.phone],
    )
    const order = orders[0]
    if (!order) return res.status(404).json({ error: 'Order not found.' })

    const items = await bridgeQuery(
      'SELECT * FROM order_items WHERE order_id = ? ORDER BY id',
      [payload.order_id],
    )

    const safeToken = String(order.token_no).replace(/[^A-Za-z0-9_-]/g, '_')
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="receipt-${safeToken}.html"`)
    return res.status(200).send(receiptHtml(order, items))
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Receipt download failed.' })
  }
}
