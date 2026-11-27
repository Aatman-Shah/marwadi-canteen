import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { getOrder } from '../../lib/customer.js'
import { money, paymentLabel, shortDate } from '../../lib/format.js'
import ReceiptQr from '../../components/ReceiptQr.jsx'

export default function Receipt() {
  const [params] = useSearchParams()
  const orderId = params.get('order_id')
  const { customer } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!orderId || !customer?.phone) return
    getOrder(orderId, customer.phone).then(setData).catch((e) => setError(e.message))
  }, [orderId, customer?.phone])

  if (!orderId || !customer?.phone) {
    return (
      <div className="card" style={{ maxWidth: 560, margin: 'auto', textAlign: 'center' }}>
        <div className="error">Receipt details are missing. Open this page from your order history.</div>
      </div>
    )
  }
  if (error) return <div className="error">{error}</div>
  if (!data) return <p className="muted">Loading receipt…</p>

  return (
    <div className="card" style={{ maxWidth: 620, margin: 'auto' }}>
      <div style={{ textAlign: 'center', marginBottom: 20 }}>
        <h1 style={{ margin: 0 }}>Marwadi Canteen</h1>
        <p className="muted">Receipt · {data.order.token_no}</p>
      </div>
      <div className="summary-row"><span>Customer</span><span>{data.order.customer_name}</span></div>
      <div className="summary-row"><span>Phone</span><span>{data.order.customer_phone}</span></div>
      <div className="summary-row"><span>Date</span><span>{shortDate(data.order.created_at)}</span></div>
      <div className="summary-row"><span>Counter</span><strong>{data.order.counter_name || 'Will be assigned'}</strong></div>
      <div className="summary-row"><span>Payment</span><span>{paymentLabel(data.order.payment_method)} · {data.order.payment_status}</span></div>
      <hr />
      {data.items.map((item) => (
        <div className="summary-row" key={item.id}>
          <span>{item.quantity} × {item.item_name}</span>
          <span>{money(item.subtotal)}</span>
        </div>
      ))}
      <div className="summary-row total"><span>Total</span><span>{money(data.order.total_amount)}</span></div>
      <button className="btn btn-block" style={{ marginTop: 22 }} onClick={() => window.print()}>Print receipt</button>
      <ReceiptQr orderId={orderId} />
    </div>
  )
}
