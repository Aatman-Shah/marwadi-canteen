import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { useCart } from '../../context/CartContext.jsx'
import { fetchMenu } from '../../lib/menu.js'
import { placeOrder } from '../../lib/orders.js'
import { money } from '../../lib/format.js'

export default function Checkout() {
  const { customer } = useAuth()
  const { cart, setQty, clear } = useCart()
  const navigate = useNavigate()
  const [allItems, setAllItems] = useState([])
  const [paymentMethod, setPaymentMethod] = useState('Cash')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true

    const load = ({ silent = false } = {}) => {
      fetchMenu()
        .then((r) => {
          if (!active) return
          setAllItems(r.items)
          if (silent) setError('')
        })
        .catch((e) => {
          if (active && !silent) setError(e.message)
        })
    }

    load()
    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') load({ silent: true })
    }
    const timer = window.setInterval(refreshIfVisible, 5000)

    window.addEventListener('focus', refreshIfVisible)
    document.addEventListener('visibilitychange', refreshIfVisible)
    return () => {
      active = false
      window.clearInterval(timer)
      window.removeEventListener('focus', refreshIfVisible)
      document.removeEventListener('visibilitychange', refreshIfVisible)
    }
  }, [])

  const items = useMemo(() => allItems
    .filter((item) => Number(cart[item.id] || 0) > 0)
    .map((item) => ({ ...item, qty: Number(cart[item.id]) })), [allItems, cart])

  const subtotal = items.reduce((sum, item) => sum + Number(item.price) * item.qty, 0)
  const tax = Math.round(subtotal * 0.05 * 100) / 100
  const total = Math.round((subtotal + tax) * 100) / 100

  async function submit(event) {
    event.preventDefault()
    setError('')
    if (!items.length) return setError('Your cart is empty.')
    setBusy(true)
    try {
      const result = await placeOrder({
        customer,
        items,
        paymentMethod,
        specialNote: note,
        subtotal,
        tax,
        total,
      })
      clear()
      const step = ['demo_upi', 'demo_card'].includes(result?.payment_method) ? 'payment' : 'track'
      navigate(`/customer/${step}?order_id=${result?.order_id || ''}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="page-title"><div><h1>Checkout</h1><p className="muted">Review your order and place it.</p></div></div>
      {error && <div className="error" style={{ marginBottom: 16 }}>{error}</div>}
      <form onSubmit={submit} className="grid checkout-grid">
        <div className="card">
          {items.length === 0 && <p className="muted">Your cart is empty.</p>}
          {items.map((item) => (
            <div className="cart-line" key={item.id}>
              <div><strong>{item.name}</strong><div className="muted">{money(item.price)} each</div></div>
              <div className="qty">
                <button type="button" onClick={() => setQty(item.id, item.qty - 1)}>−</button>
                <strong>{item.qty}</strong>
                <button type="button" onClick={() => setQty(item.id, item.qty + 1)}>+</button>
              </div>
              <strong>{money(Number(item.price) * item.qty)}</strong>
            </div>
          ))}
        </div>
        <div className="card summary">
          <h3 style={{ marginTop: 0 }}>Summary</h3>
          <div className="summary-row"><span>Subtotal</span><span>{money(subtotal)}</span></div>
          <div className="summary-row"><span>Tax (5%)</span><span>{money(tax)}</span></div>
          <div className="summary-row total"><span>Total</span><span>{money(total)}</span></div>
          <div className="field" style={{ marginTop: 18 }}>
            <label>Payment method</label>
            <div className="payment-options">
              {['Cash', 'UPI', 'Card'].map((method) => (
                <button
                  type="button"
                  key={method}
                  className={`pay-btn ${paymentMethod === method ? 'active' : ''}`}
                  aria-pressed={paymentMethod === method}
                  onClick={() => setPaymentMethod(method)}
                >
                  {method}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <label>Special note</label>
            <textarea rows="3" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" />
          </div>
          <button className="btn btn-accent btn-block" disabled={busy || !items.length}>
            {busy ? 'Placing order…' : `Place order · ${money(total)}`}
          </button>
        </div>
      </form>
    </>
  )
}
