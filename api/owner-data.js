import { getOwnerFromRequest } from './_lib/auth.js'
import { bridgeQuery, bridgeRpc } from './_lib/bridge.js'

const MENU_ITEM_COLUMNS = `id, category_id, name, description, price,
  CASE WHEN image_data IS NOT NULL THEN 1 ELSE 0 END AS has_image,
  image_mime, is_veg, stock_qty, low_stock_threshold, is_available, is_featured,
  rating_avg, rating_count, created_at::text AS created_at, updated_at::text AS updated_at`

const READ_SQL = {
  menu: `SELECT ${MENU_ITEM_COLUMNS} FROM menu_items ORDER BY name ASC LIMIT 500`,
  categories: "SELECT * FROM categories WHERE status = 'active' ORDER BY sort_order ASC, name ASC LIMIT 100",
  inventory: 'SELECT id, name, stock_qty, low_stock_threshold, is_available FROM menu_items ORDER BY name ASC LIMIT 500',
  counters: "SELECT * FROM counters WHERE status = 'active' ORDER BY name ASC LIMIT 100",
  notifications: 'SELECT * FROM notifications ORDER BY created_at DESC LIMIT 100',
  payments: `SELECT *, created_at::text AS created_at, updated_at::text AS updated_at FROM orders o ORDER BY o.created_at DESC LIMIT 100`,
  reports: `SELECT *, created_at::text AS created_at, updated_at::text AS updated_at FROM orders o ORDER BY o.created_at DESC LIMIT 500`,
  reviews: 'SELECT * FROM reviews ORDER BY created_at DESC LIMIT 100',
  kitchen: `SELECT *, created_at::text AS created_at, updated_at::text AS updated_at FROM orders o WHERE o.order_status IN ('Placed', 'Accepted', 'Preparing', 'Ready') ORDER BY o.created_at ASC LIMIT 100`,
}

function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body) } catch { return {} }
  }
  return {}
}

async function overview() {
  const [
    todayRows,
    pendingRows,
    lowStockRows,
    totalRows,
  ] = await Promise.all([
    bridgeQuery("SELECT count(*)::int AS n, coalesce(sum(total_amount),0)::float AS revenue FROM orders WHERE created_at::date = current_date"),
    bridgeQuery("SELECT count(*)::int AS n FROM orders WHERE order_status NOT IN ('Completed', 'Cancelled')"),
    bridgeQuery('SELECT count(*)::int AS n FROM menu_items WHERE is_available = 1 AND stock_qty <= low_stock_threshold'),
    bridgeQuery('SELECT count(*)::int AS n, coalesce(sum(total_amount),0)::float AS revenue FROM orders'),
  ])

  return {
    orders_today: todayRows[0]?.n || 0,
    revenue_today: todayRows[0]?.revenue || 0,
    pending_orders: pendingRows[0]?.n || 0,
    low_stock_items: lowStockRows[0]?.n || 0,
    total_orders: totalRows[0]?.n || 0,
    total_revenue: totalRows[0]?.revenue || 0,
  }
}

async function ordersPayload() {
  const [orders, counters] = await Promise.all([
    bridgeQuery(`SELECT *, created_at::text AS created_at, updated_at::text AS updated_at FROM orders o ORDER BY o.created_at DESC LIMIT 100`),
    bridgeQuery("SELECT * FROM counters WHERE status = 'active' ORDER BY name ASC LIMIT 100"),
  ])

  const ids = orders.map((o) => Number(o.id)).filter(Boolean)
  let items = []
  if (ids.length) {
    const placeholders = ids.map(() => '?').join(', ')
    items = await bridgeQuery(`SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY id`, ids)
  }

  const byOrder = items.reduce((acc, item) => {
    ;(acc[item.order_id] ||= []).push(item)
    return acc
  }, {})

  return {
    orders: orders.map((order) => ({ ...order, items: byOrder[order.id] || [] })),
    counters,
  }
}

function flag(value, fallback = 0) {
  if (value === undefined || value === null || value === '') return fallback
  if (value === true || value === 1 || String(value).toLowerCase() === 'true' || String(value) === '1') return 1
  return 0
}

function amount(value) {
  const n = Number(value)
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null
}

function whole(value, fallback = 0) {
  const n = Math.floor(Number(value))
  return Number.isFinite(n) && n >= 0 ? n : fallback
}

function cashTransactionId() {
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
  return `CASH-${stamp}-${Math.floor(100 + Math.random() * 900)}`
}

async function ensureCategory(id) {
  const rows = await bridgeQuery('SELECT id FROM categories WHERE id = ? LIMIT 1', [Number(id)])
  if (!rows.length) throw new Error('Please choose a valid category.')
  return Number(id)
}

async function updateMenuItem(body) {
  const id = Number(body.id)
  const price = amount(body.price)
  if (!id) throw new Error('Missing item id.')
  if (price === null) throw new Error('Price must be zero or more.')
  await ensureCategory(body.category_id)

  const rows = await bridgeQuery(
    `UPDATE menu_items
     SET name = ?, description = ?, category_id = ?, price = ?, stock_qty = ?,
         low_stock_threshold = ?, is_veg = ?, is_available = ?
     WHERE id = ? RETURNING ${MENU_ITEM_COLUMNS}`,
    [
      String(body.name || '').trim().slice(0, 150) || 'Untitled item',
      String(body.description || '').trim().slice(0, 255),
      Number(body.category_id),
      price,
      whole(body.stock_qty),
      whole(body.low_stock_threshold, 5),
      flag(body.is_veg, 1),
      flag(body.is_available, 1),
      id,
    ],
  )
  if (!rows.length) throw new Error('Menu item not found.')
  return rows[0]
}

async function addMenuItem(body) {
  const price = amount(body.price)
  if (!String(body.name || '').trim()) throw new Error('Please enter an item name.')
  if (price === null) throw new Error('Price must be zero or more.')
  const categoryId = await ensureCategory(body.category_id)

  const rows = await bridgeQuery(
    `INSERT INTO menu_items
       (category_id, name, description, price, is_veg, stock_qty, low_stock_threshold, is_available, is_featured)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)
     RETURNING ${MENU_ITEM_COLUMNS}`,
    [
      categoryId,
      String(body.name || '').trim().slice(0, 150),
      String(body.description || '').trim().slice(0, 255),
      price,
      flag(body.is_veg, 1),
      whole(body.stock_qty),
      whole(body.low_stock_threshold, 5),
      flag(body.is_available, 1),
    ],
  )
  return rows[0]
}

export default async function handler(req, res) {
  const owner = getOwnerFromRequest(req)
  if (!owner) return res.status(401).json({ error: 'Unauthorized.' })

  try {
    if (req.method === 'GET') {
      const view = String(req.query.view || '')

      if (view === 'overview') return res.status(200).json({ success: true, stats: await overview() })
      if (view === 'orders') return res.status(200).json({ success: true, ...(await ordersPayload()) })
      if (READ_SQL[view]) {
        return res.status(200).json({ success: true, rows: await bridgeQuery(READ_SQL[view]) })
      }
      return res.status(400).json({ error: 'Unknown view.' })
    }

    if (req.method === 'POST') {
      const body = readBody(req)
      const action = String(body.action || '')

      if (action === 'update_order_status') {
        const result = await bridgeRpc('canteen_update_order_status', {
          order_id: Number(body.order_id),
          status: String(body.status || ''),
          counter_id: body.counter_id ? Number(body.counter_id) : null,
        })
        return res.status(200).json({ success: true, result })
      }

      if (action === 'update_stock') {
        const id = Number(body.id)
        const qty = whole(body.stock_qty)
        if (!id) throw new Error('Missing item id.')

        const current = await bridgeQuery(
          'SELECT stock_qty, is_available FROM menu_items WHERE id = ? LIMIT 1',
          [id],
        )
        if (!current.length) throw new Error('Menu item not found.')

        const previousQty = Number(current[0].stock_qty) || 0
        const available = qty > 0
          ? (previousQty > 0 ? flag(current[0].is_available, 0) : 1)
          : 0

        const rows = await bridgeQuery(
          `UPDATE menu_items
           SET stock_qty = ?, is_available = ?
           WHERE id = ? RETURNING id, stock_qty, low_stock_threshold, is_available`,
          [qty, available, id],
        )
        return res.status(200).json({ success: true, rows })
      }

      if (action === 'update_menu_image') {
        const id = Number(body.id)
        const mime = String(body.image_mime || '').toLowerCase()
        const base64 = String(body.image_base64 || '')
          .replace(/^data:image\/[a-z0-9.+-]+;base64,/, '')
          .replace(/\s/g, '')

        if (!id) throw new Error('Missing item id.')
        if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(mime)) {
          throw new Error('Use a JPG, PNG, WEBP, or GIF photo.')
        }
        if (!base64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
          throw new Error('Invalid photo data.')
        }

        const bytes = Buffer.from(base64, 'base64')
        if (!bytes.length) throw new Error('Invalid photo data.')
        if (bytes.length > 2 * 1024 * 1024) {
          throw new Error('Photo is too large. Please choose one under 2 MB.')
        }

        const rows = await bridgeQuery(
          `UPDATE menu_items
           SET image_data = decode(?, 'hex'), image_mime = ?, updated_at = now()
           WHERE id = ? RETURNING id, image_mime, updated_at::text AS updated_at`,
          [bytes.toString('hex'), mime, id],
        )
        if (!rows.length) throw new Error('Menu item not found.')
        return res.status(200).json({ success: true, rows })
      }

      if (action === 'remove_menu_image') {
        const id = Number(body.id)
        if (!id) throw new Error('Missing item id.')
        const rows = await bridgeQuery(
          `UPDATE menu_items
           SET image_data = NULL, image_mime = NULL, updated_at = now()
           WHERE id = ? RETURNING id, updated_at::text AS updated_at`,
          [id],
        )
        if (!rows.length) throw new Error('Menu item not found.')
        return res.status(200).json({ success: true, rows })
      }

      if (action === 'confirm_payment') {
        const orderId = Number(body.order_id)
        const orders = await bridgeQuery(
          'SELECT payment_method, payment_status FROM orders WHERE id = ? LIMIT 1',
          [orderId],
        )
        const order = orders[0]
        if (!order) throw new Error('Order not found.')
        if (order.payment_method !== 'cash') {
          throw new Error('Only cash orders can be confirmed here.')
        }
        if (order.payment_status === 'paid') {
          return res.status(200).json({ success: true, already_paid: true })
        }
        const rows = await bridgeQuery(
          "UPDATE orders SET payment_status = 'paid', transaction_id = ? WHERE id = ? RETURNING id, payment_status, transaction_id",
          [cashTransactionId(), orderId],
        )
        return res.status(200).json({ success: true, rows })
      }

      if (action === 'update_menu_item') {
        return res.status(200).json({ success: true, item: await updateMenuItem(body) })
      }

      if (action === 'toggle_menu_item') {
        const rows = await bridgeQuery(
          'UPDATE menu_items SET is_available = ? WHERE id = ? RETURNING id, is_available',
          [flag(body.is_available), Number(body.id)],
        )
        return res.status(200).json({ success: true, rows })
      }

      if (action === 'add_menu_item') {
        return res.status(200).json({ success: true, item: await addMenuItem(body) })
      }

      if (action === 'delete_menu_item') {
        const rows = await bridgeQuery(
          'DELETE FROM menu_items WHERE id = ? RETURNING id',
          [Number(body.id)],
        )
        return res.status(200).json({ success: true, rows })
      }

      if (action === 'add_category') {
        const name = String(body.name || '').trim().slice(0, 100)
        if (!name) throw new Error('Please enter a category name.')
        const nextRows = await bridgeQuery('SELECT coalesce(max(sort_order), 0)::int AS next_order FROM categories')
        const nextOrder = Number(nextRows[0]?.next_order) || 0
        const rows = await bridgeQuery(
          `INSERT INTO categories (name, icon, sort_order, status)
           VALUES (?, ?, ?, 'active') RETURNING *`,
          [name, String(body.icon || '🍽️').slice(0, 10), whole(body.sort_order) || nextOrder + 1],
        )
        return res.status(200).json({ success: true, rows })
      }

      if (action === 'delete_category') {
        const id = Number(body.id)
        if (!id) throw new Error('Missing category id.')
        const used = await bridgeQuery('SELECT id FROM menu_items WHERE category_id = ? LIMIT 1', [id])
        if (used.length) throw new Error('Move or delete the items in this category first.')
        const rows = await bridgeQuery('DELETE FROM categories WHERE id = ? RETURNING id', [id])
        if (!rows.length) throw new Error('Category not found.')
        return res.status(200).json({ success: true, rows })
      }

      return res.status(400).json({ error: 'Unknown action.' })
    }

    res.setHeader('Allow', 'GET, POST')
    return res.status(405).json({ error: 'Method not allowed.' })
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Request failed.' })
  }
}
