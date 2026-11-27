import { publicGet, publicPost } from './publicApi.js'

const KEY = 'cc_customer'

export function readCustomer() {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function saveCustomer(customer) {
  localStorage.setItem(KEY, JSON.stringify(customer))
}

export function clearCustomer() {
  localStorage.removeItem(KEY)
}

export async function signInCustomer(name, phone) {
  const cleanName = String(name || '').trim()
  const cleanPhone = String(phone || '').trim()

  if (!cleanName) throw new Error('Please enter your name.')
  if (!/^[0-9]{7,15}$/.test(cleanPhone)) throw new Error('Please enter a valid phone number.')

  const { customer } = await publicPost('login', { name: cleanName, phone: cleanPhone })
  saveCustomer(customer)
  return customer
}

export async function getOrderHistory(phone) {
  const { orders } = await publicGet('history', { phone })
  return orders || []
}

export async function getOrder(orderId, phone) {
  return publicGet('order', { order_id: orderId, phone })
}

export async function getOrderReviews(orderId, phone) {
  const { reviews } = await publicGet('reviews', { order_id: orderId, phone })
  return reviews || []
}
