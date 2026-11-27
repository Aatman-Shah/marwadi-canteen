import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext.jsx'
import { getOrderHistory } from '../lib/customer.js'
import { ownerApi } from '../lib/api.js'

const NotificationContext = createContext(null)

function readSeen(key) {
  try {
    const raw = localStorage.getItem(key)
    const parsed = raw ? JSON.parse(raw) : null
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

function saveSeen(key, seen) {
  const entries = Object.entries(seen).filter(([name]) => name !== '__ready').slice(-300)
  const next = { ...Object.fromEntries(entries) }
  if (seen.__ready) next.__ready = true
  try {
    localStorage.setItem(key, JSON.stringify(next))
  } catch {
    /* storage is optional */
  }
}

function fulfilled(result) {
  return result.status === 'fulfilled' ? result.value : null
}

export function NotificationProvider({ children }) {
  const { customer, owner } = useAuth()
  const location = useLocation()
  const [toasts, setToasts] = useState([])
  const timers = useRef(new Map())
  const customerSeen = useRef({})
  const ownerSeen = useRef({})

  const customerStorageKey = `cc_notice_customer:${customer?.phone || ''}`
  const ownerStorageKey = `cc_notice_owner:${owner?.id || ''}`

  useEffect(() => {
    customerSeen.current = readSeen(customerStorageKey)
  }, [customerStorageKey])

  useEffect(() => {
    ownerSeen.current = readSeen(ownerStorageKey)
  }, [ownerStorageKey])

  const dismiss = useCallback((id) => {
    const timer = timers.current.get(id)
    if (timer) {
      window.clearTimeout(timer)
      timers.current.delete(id)
    }
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
  }, [])

  const notify = useCallback((title, message, tone = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    setToasts((prev) => [...prev.slice(-4), { id, title, message, tone }])
    const timer = window.setTimeout(() => dismiss(id), 6000)
    timers.current.set(id, timer)
  }, [dismiss])

  useEffect(() => () => {
    timers.current.forEach((timer) => window.clearTimeout(timer))
    timers.current.clear()
  }, [])

  useEffect(() => {
    if (!customer?.phone || !location.pathname.startsWith('/customer')) return undefined

    let active = true

    async function check() {
      try {
        const orders = await getOrderHistory(customer.phone)
        if (!active) return

        const seen = customerSeen.current
        const ready = Boolean(seen.__ready)

        orders.forEach((order) => {
          const key = `order:${order.id}`
          const previous = seen[key]
          if (!previous) {
            seen[key] = { status: order.order_status, payment: order.payment_status }
            return
          }
          if (ready && previous.status !== order.order_status) {
            notify('Order status updated', `${order.token_no} is now ${order.order_status}.`, 'success')
          }
          if (ready && previous.payment !== order.payment_status && order.payment_status === 'paid') {
            notify('Payment confirmed', `${order.token_no} payment received.`, 'success')
          }
          seen[key] = { status: order.order_status, payment: order.payment_status }
        })

        seen.__ready = true
        saveSeen(customerStorageKey, seen)
      } catch {
        /* polling failures are silent; pages show their own errors */
      }
    }

    check()
    const timer = window.setInterval(check, 7000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [customer?.phone, customerStorageKey, location.pathname, notify])

  useEffect(() => {
    if (!owner || !location.pathname.startsWith('/owner')) return undefined

    let active = true

    async function check() {
      const [ordersResult, inventoryResult, reviewsResult] = await Promise.allSettled([
        ownerApi.get('orders'),
        ownerApi.get('inventory'),
        ownerApi.get('reviews'),
      ])
      if (!active) return

      const seen = ownerSeen.current
      const ready = Boolean(seen.__ready)
      const orders = fulfilled(ordersResult)?.orders || []
      const inventory = fulfilled(inventoryResult)?.rows || []
      const reviews = fulfilled(reviewsResult)?.rows || []

      orders.forEach((order) => {
        const key = `order:${order.id}`
        const previous = seen[key]
        if (!previous) {
          if (ready) notify('New order', `${order.token_no} from ${order.customer_name}.`, 'order')
          seen[key] = { status: order.order_status, payment: order.payment_status }
          return
        }
        if (ready && previous.status !== order.order_status) {
          notify('Order status updated', `${order.token_no} is now ${order.order_status}.`, 'success')
        }
        if (ready && previous.payment !== order.payment_status && order.payment_status === 'paid') {
          notify('Payment received', `${order.token_no} · ${order.payment_method}.`, 'success')
        }
        seen[key] = { status: order.order_status, payment: order.payment_status }
      })

      inventory.forEach((item) => {
        const key = `stock:${item.id}`
        const low = Number(item.is_available) === 1 && Number(item.stock_qty) <= Number(item.low_stock_threshold)
        if (!low) {
          delete seen[key]
          return
        }
        if (ready && !seen[key]) {
          notify('Low stock', `${item.name} is down to ${item.stock_qty}.`, 'warning')
        }
        seen[key] = true
      })

      reviews.forEach((review) => {
        const key = `review:${review.id}`
        if (ready && !seen[key]) {
          notify('New review', `${review.rating}★ received for order ${review.order_id}.`, 'info')
        }
        seen[key] = true
      })

      seen.__ready = true
      saveSeen(ownerStorageKey, seen)
    }

    check()
    const timer = window.setInterval(check, 8000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [owner, ownerStorageKey, location.pathname, notify])

  const value = useMemo(() => ({ toasts, notify, dismiss }), [toasts, notify, dismiss])

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  )
}

export function useNotifications() {
  const ctx = useContext(NotificationContext)
  if (!ctx) throw new Error('useNotifications must be used inside NotificationProvider')
  return ctx
}
