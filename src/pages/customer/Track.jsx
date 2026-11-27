import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { useNotifications } from '../../context/NotificationContext.jsx'
import { getOrder, getOrderReviews } from '../../lib/customer.js'
import { submitReview } from '../../lib/reviews.js'
import { money, paymentLabel, shortDate } from '../../lib/format.js'
import ReceiptQr from '../../components/ReceiptQr.jsx'

const STEPS = ['Placed', 'Accepted', 'Preparing', 'Ready', 'Completed']

function ReviewRow({ item, existing, customerId, orderId, phone, onSubmitted }) {
  const { notify } = useNotifications()
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (existing) {
    return (
      <div className="review-row reviewed">
        <div><strong>{item.item_name}</strong> · {'★'.repeat(Number(existing.rating))}</div>
        {existing.comment && <div className="muted">{existing.comment}</div>}
      </div>
    )
  }

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await submitReview({ customerId, orderId, menuItemId: item.menu_item_id, rating, comment })
      await onSubmitted()
      notify('Review submitted', `Thanks for rating ${item.item_name}.`, 'success')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="review-row" onSubmit={submit}>
      <div>
        <strong>{item.item_name}</strong>
        <select aria-label={`Rating for ${item.item_name}`} value={rating} onChange={(e) => setRating(Number(e.target.value))}>
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
        </select>
      </div>
      <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Optional comment" maxLength={255} />
      <button className="btn btn-secondary btn-sm" disabled={busy}>{busy ? 'Saving…' : 'Rate'}</button>
      {error && <div className="error" style={{ gridColumn: '1 / -1', marginTop: 0 }}>{error}</div>}
    </form>
  )
}

export default function Track() {
  const [params] = useSearchParams()
  const orderId = params.get('order_id')
  const { customer } = useAuth()
  const phone = customer?.phone
  const [data, setData] = useState(null)
  const [reviews, setReviews] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    if (!orderId || !phone) return undefined

    let active = true
    let timer
    let loading = false

    async function load() {
      if (loading) return
      loading = true
      try {
        const result = await getOrder(orderId, phone)
        if (!active) return
        setData(result)
        setError('')
        const status = result.order?.order_status
        const paid = result.order?.payment_status === 'paid'
        if (status === 'Cancelled' || (status === 'Completed' && paid)) {
          window.clearInterval(timer)
        }
      } catch (err) {
        if (active) setError(err.message)
      } finally {
        loading = false
      }
    }

    load()
    timer = window.setInterval(load, 5000)

    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [orderId, phone])

  const completed = data?.order?.order_status === 'Completed'

  useEffect(() => {
    if (!completed || !orderId || !phone) {
      setReviews([])
      return undefined
    }
    let active = true
    getOrderReviews(orderId, phone)
      .then((list) => { if (active) setReviews(list) })
      .catch(() => { if (active) setReviews([]) })
    return () => { active = false }
  }, [completed, orderId, phone])

  async function refreshReviews() {
    const list = await getOrderReviews(orderId, phone)
    setReviews(list)
  }

  if (!orderId || !phone) {
    return (
      <div className="card" style={{ maxWidth: 560, margin: 'auto', textAlign: 'center' }}>
        <div className="error">Order details are missing. Open this page from your order history.</div>
        <Link className="btn btn-secondary" style={{ marginTop: 18 }} to="/customer/history">Back to orders</Link>
      </div>
    )
  }

  const status = data?.order?.order_status || 'Placed'

  return (
    <>
      <div className="page-title">
        <div>
          <h1>Track order</h1>
          <p className="muted">{data?.order?.token_no ? `Token ${data.order.token_no} · updates automatically` : 'Live order status'}</p>
        </div>
        <Link className="btn btn-secondary" to="/customer/history">All orders</Link>
      </div>
      {error && <div className="error">{error}</div>}
      {!data && !error && <p className="muted">Loading order…</p>}
      {data && (
        <div className="grid track-grid">
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Status: {status}</h3>
            <div className="status-track">
              {STEPS.map((step, index) => {
                const reached = STEPS.indexOf(status) >= index
                return <div key={step} className={`status-step ${reached ? 'active' : ''}`}>{reached ? '✅' : '◻️'} <span>{step}</span></div>
              })}
            </div>
            <h3 style={{ marginTop: 24 }}>Items</h3>
            {data.items.map((item) => (
              <div className="cart-line" key={item.id}>
                <span>{item.quantity} × {item.item_name}</span>
                <span className="muted">{money(item.subtotal)}</span>
              </div>
            ))}
            {completed && (
              <div className="review-block">
                <h3>Rate your order</h3>
                <p className="muted">Only items from completed orders can be reviewed.</p>
                {data.items.map((item) => (
                  <ReviewRow
                    key={item.id}
                    item={item}
                    existing={reviews.find((review) => Number(review.menu_item_id) === Number(item.menu_item_id))}
                    customerId={customer.id}
                    orderId={Number(orderId)}
                    phone={phone}
                    onSubmitted={refreshReviews}
                  />
                ))}
              </div>
            )}
          </div>
          <div className="card">
            <div className="summary-row"><span>Order total</span><strong>{money(data.order.total_amount)}</strong></div>
            <div className="summary-row"><span>Payment</span><span>{paymentLabel(data.order.payment_method)} · {data.order.payment_status}</span></div>
            <div className="summary-row"><span>Pickup counter</span><strong>{data.order.counter_name || 'Will be assigned'}</strong></div>
            <div className="summary-row"><span>Placed</span><span>{shortDate(data.order.created_at)}</span></div>
            <Link className="btn btn-secondary btn-block" style={{ marginTop: 18 }} to={`/customer/receipt?order_id=${orderId}`}>View receipt</Link>
            <ReceiptQr orderId={orderId} />
          </div>
        </div>
      )}
    </>
  )
}
