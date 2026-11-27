import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { publicGet, publicPost } from '../../lib/publicApi.js'
import { money, paymentLabel } from '../../lib/format.js'

export default function Payment() {
  const [params] = useSearchParams()
  const orderId = params.get('order_id')
  const { customer } = useAuth()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!orderId || !customer?.phone) return
    publicGet('order', { order_id: orderId, phone: customer.phone })
      .then(setData)
      .catch((err) => setError(err.message))
  }, [orderId, customer?.phone])

  async function pay() {
    setBusy(true)
    setError('')
    try {
      await publicPost('confirm_demo_payment', { order_id: Number(orderId), phone: customer.phone })
      navigate(`/customer/track?order_id=${orderId}`, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (!orderId || !customer?.phone) {
    return (
      <div className="card" style={{ maxWidth: 560, margin: 'auto', textAlign: 'center' }}>
        <div className="error">Order details are missing. Open this page from your order history.</div>
        <Link className="btn btn-secondary" style={{ marginTop: 18 }} to="/customer/history">Back to orders</Link>
      </div>
    )
  }

  if (error) {
    return (
      <div className="card" style={{ maxWidth: 560, margin: 'auto', textAlign: 'center' }}>
        <div className="error">{error}</div>
        <Link className="btn btn-secondary" style={{ marginTop: 18 }} to="/customer/history">Back to orders</Link>
      </div>
    )
  }

  if (!data) return <p className="muted">Loading payment details…</p>

  const order = data.order
  const method = paymentLabel(order.payment_method)
  const paid = order.payment_status === 'paid'
  const supportsDemo = ['demo_upi', 'demo_card'].includes(order.payment_method)

  return (
    <div className="card" style={{ maxWidth: 560, margin: 'auto' }}>
      <div style={{ textAlign: 'center', marginBottom: 22 }}>
        <h1 style={{ margin: 0 }}>Demo payment</h1>
        <p className="muted">Simulated gateway — no real money moves.</p>
      </div>

      <div className="summary-row"><span>Order</span><strong>{order.token_no}</strong></div>
      <div className="summary-row"><span>Method</span><span>{method}</span></div>
      <div className="summary-row total"><span>Amount</span><span>{money(order.total_amount)}</span></div>

      {paid ? (
        <div className="success" style={{ marginTop: 22 }}>
          Payment confirmed{order.transaction_id ? ` · ${order.transaction_id}` : ''}.
        </div>
      ) : !supportsDemo ? (
        <div className="success" style={{ marginTop: 22 }}>Pay cash at the counter when your order is ready.</div>
      ) : (
        <button className="btn btn-block" style={{ marginTop: 24 }} disabled={busy} onClick={pay}>
          {busy ? 'Confirming…' : `Pay ${money(order.total_amount)} with ${method}`}
        </button>
      )}

      <Link className="btn btn-secondary btn-block" style={{ marginTop: 12 }} to={`/customer/track?order_id=${orderId}`}>
        Skip to order tracking
      </Link>
    </div>
  )
}
