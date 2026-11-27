import { bridgeQuery, bridgeRpc } from './_lib/bridge.js'
import { signReceipt } from './_lib/auth.js'

const MENU_COLUMNS = [
  'id',
  'category_id',
  'name',
  'description',
  'price',
  'CASE WHEN image_data IS NOT NULL THEN 1 ELSE 0 END AS has_image',
  'is_veg',
  'stock_qty',
  'low_stock_threshold',
  'is_available',
  'is_featured',
  'rating_avg',
  'rating_count',
  'created_at::text AS created_at',
  'updated_at::text AS updated_at',
]

function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body) } catch { return {} }
  }
  return {}
}

function validPhone(phone) {
  return /^[0-9]{7,15}$/.test(String(phone || '').trim())
}

const PAYMENT_METHODS = {
  cash: 'cash',
  demo_cash: 'cash',
  upi: 'demo_upi',
  demo_upi: 'demo_upi',
  card: 'demo_card',
  demo_card: 'demo_card',
}

function normalizePaymentMethod(value) {
  const key = String(value || '').trim().toLowerCase()
  return PAYMENT_METHODS[key] || 'cash'
}

async function login(body) {
  const name = String(body.name || '').trim()
  const phone = String(body.phone || '').trim()

  if (!name) throw new Error('Please enter your name.')
  if (!validPhone(phone)) throw new Error('Please enter a valid phone number.')

  const existing = await bridgeQuery(
    'SELECT id, name, phone FROM customers WHERE phone = ? LIMIT 1',
    [phone],
  )

  if (existing.length) {
    const rows = await bridgeQuery(
      'UPDATE customers SET name = ? WHERE id = ? RETURNING id, name, phone',
      [name, existing[0].id],
    )
    return rows[0]
  }

  const rows = await bridgeQuery(
    'INSERT INTO customers (name, phone) VALUES (?, ?) RETURNING id, name, phone',
    [name, phone],
  )
  return rows[0]
}

async function menu(query) {
  const where = []
  const params = []

  if (query.category && query.category !== 'all' && Number(query.category)) {
    where.push(`category_id = ?`)
    params.push(Number(query.category))
  }
  if (query.vegOnly === 'true' || query.vegOnly === '1') {
    where.push('is_veg = 1')
  }
  if (String(query.search || '').trim()) {
    const term = `%${String(query.search).trim().replace(/[%,]/g, ' ')}%`
    where.push('(name ILIKE ? OR description ILIKE ?)')
    params.push(term, term)
  }

  const sql = `
    SELECT ${MENU_COLUMNS.join(', ')}
    FROM menu_items
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY is_available DESC, is_featured DESC, name ASC
    LIMIT 500
  `

  const [categories, items] = await Promise.all([
    bridgeQuery(
      `SELECT * FROM categories WHERE status = 'active' ORDER BY sort_order ASC, name ASC LIMIT 100`,
    ),
    bridgeQuery(sql, params),
  ])

  const byCategory = items.reduce((acc, item) => {
    const key = String(item.category_id)
    ;(acc[key] ||= []).push(item)
    return acc
  }, {})

  return { categories, items, byCategory }
}

async function history(query) {
  const phone = String(query.phone || '').trim()
  if (!validPhone(phone)) throw new Error('Invalid phone number.')

  return bridgeQuery(
    `SELECT *, created_at::text AS created_at, updated_at::text AS updated_at
     FROM orders o WHERE o.customer_phone = ? ORDER BY o.created_at DESC LIMIT 200`,
    [phone],
  )
}

async function order(query) {
  const orderId = Number(query.order_id)
  const phone = String(query.phone || '').trim()
  if (!orderId) throw new Error('Missing order id.')
  if (!validPhone(phone)) throw new Error('Invalid phone number.')

  const orders = await bridgeQuery(
    `SELECT o.*, c.name AS counter_name,
            o.created_at::text AS created_at, o.updated_at::text AS updated_at
     FROM orders o
     LEFT JOIN counters c ON c.id = o.counter_id
     WHERE o.id = ? AND o.customer_phone = ? LIMIT 1`,
    [orderId, phone],
  )
  if (!orders.length) throw new Error('Order not found.')

  const [items, log] = await Promise.all([
    bridgeQuery('SELECT * FROM order_items WHERE order_id = ? ORDER BY id', [orderId]),
    bridgeQuery('SELECT * FROM order_status_log WHERE order_id = ? ORDER BY id', [orderId]),
  ])

  return { order: orders[0], items, log }
}

async function reviews(query) {
  const orderId = Number(query.order_id)
  const phone = String(query.phone || '').trim()
  if (!orderId) throw new Error('Missing order id.')
  if (!validPhone(phone)) throw new Error('Invalid phone number.')

  return bridgeQuery(
    `SELECT r.menu_item_id, r.rating, r.comment
     FROM reviews r
     JOIN orders o ON o.id = r.order_id
     WHERE r.order_id = ? AND o.customer_phone = ?`,
    [orderId, phone],
  )
}

async function submitReview(body) {
  const rating = Number(body.rating)
  const comment = String(body.comment || '').trim().slice(0, 255)
  const customerId = Number(body.customer_id)
  const orderId = Number(body.order_id)
  const menuItemId = Number(body.menu_item_id)

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new Error('Rating must be between 1 and 5.')
  }
  if (!customerId || !orderId || !menuItemId) {
    throw new Error('Customer, order, or item is missing.')
  }

  const allowed = await bridgeQuery(
    `SELECT o.id
     FROM orders o
     JOIN order_items oi ON oi.order_id = o.id
     WHERE o.id = ? AND o.customer_id = ? AND oi.menu_item_id = ?
       AND o.order_status = 'Completed'
     LIMIT 1`,
    [orderId, customerId, menuItemId],
  )
  if (!allowed.length) {
    throw new Error('You can only review items from your completed orders.')
  }

  let review
  try {
    const rows = await bridgeQuery(
      `INSERT INTO reviews (order_id, menu_item_id, customer_id, rating, comment)
       VALUES (?, ?, ?, ?, ?)
       RETURNING *`,
      [orderId, menuItemId, customerId, rating, comment],
    )
    review = rows[0]
  } catch (error) {
    if (/unique|duplicate/i.test(error.message || '')) {
      throw new Error('You already reviewed this item.')
    }
    throw error
  }

  const aggregate = await bridgeQuery(
    'SELECT ROUND(AVG(rating)::numeric, 1)::float AS avg_rating, COUNT(*)::int AS rating_count FROM reviews WHERE menu_item_id = ?',
    [menuItemId],
  )
  await bridgeQuery(
    'UPDATE menu_items SET rating_avg = ?, rating_count = ? WHERE id = ?',
    [aggregate[0]?.avg_rating || 0, aggregate[0]?.rating_count || 0, menuItemId],
  )

  return review
}

async function placeOrder(body) {
  const items = Array.isArray(body.items) ? body.items : []
  if (!items.length) throw new Error('Your cart is empty.')
  if (items.length > 100) throw new Error('Too many items in this order.')

  const customerId = Number(body.customer_id)
  const customerName = String(body.customer_name || '').trim()
  const customerPhone = String(body.customer_phone || '').trim()
  if (!customerId || !customerName || !validPhone(customerPhone)) {
    throw new Error('Customer details are missing. Please sign in again.')
  }

  const customers = await bridgeQuery(
    'SELECT id FROM customers WHERE id = ? AND phone = ? LIMIT 1',
    [customerId, customerPhone],
  )
  if (!customers.length) throw new Error('Customer details are missing. Please sign in again.')

  const ids = [...new Set(items.map((item) => Number(item.menu_item_id)).filter(Boolean))]
  if (!ids.length) throw new Error('Your cart contains an invalid item.')
  const placeholders = ids.map(() => '?').join(', ')
  const menuRows = await bridgeQuery(
    `SELECT id, name, price, stock_qty, is_available FROM menu_items WHERE id IN (${placeholders})`,
    ids,
  )
  const menuById = new Map(menuRows.map((row) => [Number(row.id), row]))

  const pricedItems = items.slice(0, 100).map((item) => {
    const menuItem = menuById.get(Number(item.menu_item_id))
    if (!menuItem) throw new Error('An item in your cart is no longer available.')
    const qty = Math.floor(Number(item.qty) || 0)
    if (qty <= 0) throw new Error('Invalid quantity in your cart.')
    if (Number(menuItem.is_available) !== 1) {
      throw new Error(`${menuItem.name} is no longer available. Please remove it from your cart.`)
    }
    if (Number(menuItem.stock_qty) < qty) {
      throw new Error(`Only ${menuItem.stock_qty} left for ${menuItem.name}.`)
    }
    return {
      menu_item_id: Number(item.menu_item_id),
      qty,
      price: Number(menuItem.price) || 0,
    }
  })

  const subtotal = Math.round(pricedItems.reduce((sum, item) => sum + item.price * item.qty, 0) * 100) / 100
  const tax = Math.round(subtotal * 0.05 * 100) / 100
  const total = Math.round((subtotal + tax) * 100) / 100

  return bridgeRpc('canteen_place_order', {
    customer_id: customerId,
    customer_name: customerName,
    customer_phone: customerPhone,
    payment_method: normalizePaymentMethod(body.payment_method),
    special_note: String(body.special_note || '').slice(0, 1000),
    subtotal,
    tax,
    total,
    items: pricedItems,
  })
}

async function receiptToken(body) {
  const orderId = Number(body.order_id)
  const phone = String(body.phone || '').trim()
  if (!orderId) throw new Error('Missing order id.')
  if (!validPhone(phone)) throw new Error('Invalid phone number.')

  const rows = await bridgeQuery(
    'SELECT id, customer_phone FROM orders WHERE id = ? LIMIT 1',
    [orderId],
  )
  if (!rows.length || rows[0].customer_phone !== phone) {
    throw new Error('Order not found.')
  }

  return signReceipt(orderId, phone)
}

async function confirmDemoPayment(body) {
  const orderId = Number(body.order_id)
  const phone = String(body.phone || '').trim()
  if (!orderId) throw new Error('Missing order id.')
  if (!validPhone(phone)) throw new Error('Invalid phone number.')

  const orders = await bridgeQuery(
    'SELECT customer_phone, payment_method, payment_status, transaction_id FROM orders WHERE id = ? LIMIT 1',
    [orderId],
  )
  const order = orders[0]
  if (!order || order.customer_phone !== phone) throw new Error('Order not found.')
  if (order.payment_status === 'paid') {
    return { id: orderId, payment_status: 'paid', transaction_id: order.transaction_id || '' }
  }
  if (!['demo_upi', 'demo_card'].includes(order.payment_method)) {
    throw new Error('This order does not use the demo payment gateway.')
  }

  const prefix = order.payment_method === 'demo_upi' ? 'UPI' : 'CARD'
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  const stamp = [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds()),
  ].join('')
  const transactionId = `${prefix}-${stamp}-${Math.floor(100 + Math.random() * 900)}`

  const rows = await bridgeQuery(
    `UPDATE orders SET payment_status = 'paid', transaction_id = ?
     WHERE id = ? RETURNING id, payment_status, transaction_id`,
    [transactionId, orderId],
  )
  return rows[0]
}

export default async function handler(req, res) {
  const input = req.method === 'POST' ? readBody(req) : {}
  const action = String(input.action || req.query?.action || '')

  try {
    if (action === 'login' && req.method === 'POST') {
      return res.status(200).json({ success: true, customer: await login(input) })
    }
    if (action === 'menu') {
      return res.status(200).json({ success: true, ...(await menu(req.query || {})) })
    }
    if (action === 'history') {
      return res.status(200).json({ success: true, orders: await history(req.query || {}) })
    }
    if (action === 'order') {
      return res.status(200).json({ success: true, ...(await order(req.query || {})) })
    }
    if (action === 'place_order' && req.method === 'POST') {
      return res.status(200).json({ success: true, result: await placeOrder(input) })
    }
    if (action === 'reviews') {
      return res.status(200).json({ success: true, reviews: await reviews(req.query || {}) })
    }
    if (action === 'submit_review' && req.method === 'POST') {
      return res.status(200).json({ success: true, review: await submitReview(input) })
    }
    if (action === 'confirm_demo_payment' && req.method === 'POST') {
      return res.status(200).json({ success: true, order: await confirmDemoPayment(input) })
    }
    if (action === 'receipt_token' && req.method === 'POST') {
      return res.status(200).json({ success: true, token: await receiptToken(input) })
    }

    return res.status(400).json({ error: 'Unknown customer action.' })
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Request failed.' })
  }
}
