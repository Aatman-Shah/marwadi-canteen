import { useCallback, useEffect, useMemo, useState } from 'react'
import { ownerApi } from '../../lib/api.js'
import { money, shortDate } from '../../lib/format.js'
import { useNotifications } from '../../context/NotificationContext.jsx'

const ACTIVE = ['Placed', 'Accepted', 'Preparing', 'Ready']
const NEXT = { Placed: 'Accepted', Accepted: 'Preparing', Preparing: 'Ready', Ready: 'Completed' }

export default function Kitchen() {
  const [data, setData] = useState({ orders: [], counters: [] })
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const { notify } = useNotifications()

  const load = useCallback(async () => {
    try {
      const result = await ownerApi.get('orders')
      setData(result)
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }, [])

  useEffect(() => {
    load()
    const timer = window.setInterval(load, 10000)
    return () => window.clearInterval(timer)
  }, [load])

  const orders = useMemo(
    () => data.orders.filter((order) => ACTIVE.includes(order.order_status)),
    [data.orders],
  )

  async function advance(order) {
    const status = NEXT[order.order_status]
    if (!status) return
    if (status === 'Completed' && !window.confirm(`Mark ${order.token_no} as completed?`)) return
    setBusyId(order.id)
    setError('')
    try {
      await ownerApi.post('update_order_status', { order_id: order.id, status })
      notify('Kitchen update', `${order.token_no} → ${status}.`, 'success')
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <div className="page-title">
        <div><h1>Kitchen</h1><p className="muted">Live queue from Placed to Ready. Refreshes every 10 seconds.</p></div>
        <span className="badge">{orders.length} active</span>
      </div>
      {error && <div className="error" style={{ marginBottom: 14 }}>{error}</div>}
      <div className="grid kitchen-grid">
        {ACTIVE.map((status) => {
          const group = orders.filter((order) => order.order_status === status)
          return (
            <section className="card kitchen-column" key={status}>
              <div className="kitchen-column-head">
                <h3 style={{ margin: 0 }}>{status}</h3>
                <span className="badge">{group.length}</span>
              </div>
              {!group.length && <p className="muted">No orders.</p>}
              {group.map((order) => (
                <article className="kitchen-card" key={order.id}>
                  <div className="kitchen-card-head">
                    <strong>{order.token_no}</strong>
                    <span className="muted">{shortDate(order.created_at)}</span>
                  </div>
                  <div className="muted">{order.customer_name} · {order.customer_phone}</div>
                  <ul>
                    {(order.items || []).map((item) => (
                      <li key={item.id}>{item.quantity} × {item.item_name}</li>
                    ))}
                  </ul>
                  {order.special_note && <div className="kitchen-note">Note: {order.special_note}</div>}
                  <div className="kitchen-card-foot">
                    <span>{money(order.total_amount)}</span>
                    <button
                      className="btn btn-sm"
                      disabled={busyId === order.id}
                      onClick={() => advance(order)}
                    >
                      {busyId === order.id ? 'Saving…' : `Move to ${NEXT[status]}`}
                    </button>
                  </div>
                </article>
              ))}
            </section>
          )
        })}
      </div>
    </>
  )
}
