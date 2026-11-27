import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useNotifications } from './NotificationContext.jsx'

const CartContext = createContext(null)
const KEY = 'cc_cart'

function readCart() {
  try {
    const raw = localStorage.getItem(KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

export function CartProvider({ children }) {
  const { notify } = useNotifications()
  const [cart, setCart] = useState(readCart)

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(cart))
  }, [cart])

  const value = useMemo(() => {
    const count = Object.values(cart).reduce((sum, qty) => sum + Number(qty || 0), 0)

    return {
      cart,
      count,
      setQty(id, qty) {
        const nextQty = Math.max(0, Math.min(99, Number(qty) || 0))
        setCart((prev) => {
          const next = { ...prev }
          if (nextQty === 0) delete next[id]
          else next[id] = nextQty
          return next
        })
      },
      add(id, amount = 1, label = '') {
        setCart((prev) => ({
          ...prev,
          [id]: Math.max(1, Math.min(99, Number(prev[id] || 0) + Number(amount || 1))),
        }))
        notify('Added to cart', label ? `${label} added to your cart.` : 'Item added to your cart.', 'order')
      },
      remove(id) {
        setCart((prev) => {
          const next = { ...prev }
          delete next[id]
          return next
        })
      },
      clear() {
        setCart({})
      },
    }
  }, [cart, notify])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}
