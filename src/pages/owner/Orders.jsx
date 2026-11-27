import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ownerApi } from '../../lib/api.js'
import { money, paymentLabel, shortDate } from '../../lib/format.js'
import { useNotifications } from '../../context/NotificationContext.jsx'

const STATUSES = ['Placed', 'Accepted', 'Preparing', 'Ready', 'Completed', 'Cancelled']

export default function Orders() {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') || ''
  const [statusFilter, setStatusFilter] = useState('all')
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

  const orders = useMemo(() => {
    const term = query.trim().toLowerCase()
    return data.orders.filter((order) => {
      if (statusFilter !== 'all' && order.order_status !== statusFilter) return false
      if (!term) return true
      const haystack = [
        order.token_no,
        order.customer_name,
        order.customer_phone,
        ...(order.items || []).map((item) => item.item_name),
      ].join(' ').toLowerCase()
      return haystack.includes(term)
    })
  }, [data.orders, query, statusFilter])

  async function change(order, patch) {
    if (['Completed', 'Cancelled'].includes(patch.status)) {
      const message = patch.status === 'Cancelled'
        ? `Cancel ${order.token_no}? Reserved stock will be restored.`
        : `Mark ${order.token_no} as completed?`
      if (!window.confirm(message)) return
    }
    setBusyId(order.id)
    setError('')
    try {
      await ownerApi.post('update_order_status', {
        order_id: order.id,
        status: patch.status,
        counter_id: patch.counter_id,
      })
      notify('Order updated', `${order.token_no} is now ${patch.status}.`, 'success')
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusyId(null)
    }
  }

  async function confirmCash(order) {
    setBusyId(order.id)
    setError('')
    try {
      await ownerApi.post('confirm_payment', { order_id: order.id })
      notify('Payment confirmed', `${order.token_no} cash received.`, 'success')
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <div className="page-title"><div><h1>Orders</h1><p className="muted">Update status, assign counters, and confirm cash payments.</p></div></div>
      {error && <div className="error" style={{ marginBottom: 14 }}>{error}</div>}
      <div className="toolbar">
        <input
          aria-label="Search orders"
          placeholder="Token, customer, phone, or item…"
          value={query}
          onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })}
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All statuses</option>
          {STATUSES.map((status) => <option key={status}>{status}</option>)}
        </select>
      </div>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr><th>Token</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Counter</th><th>Placed</th></tr>
          </thead>
          <tbody>
            {orders.map((order) => {
              const isCashPending = order.payment_method === 'cash' && order.payment_status !== 'paid'
              return (
                <tr key={order.id}>
                  <td><strong>{order.token_no}</strong></td>
                  <td>{order.customer_name}<div className="muted">{order.customer_phone}</div></td>
                  <td>
                    {(order.items || []).map((i) => `${i.quantity} × ${i.item_name}`).join(', ') || '—'}
                    {order.special_note && <div className="muted">Note: {order.special_note}</div>}
                  </td>
                  <td>
                    {money(order.total_amount)}
                    <div className="muted">{paymentLabel(order.payment_method)} · {order.payment_status}</div>
                    {isCashPending && (
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ marginTop: 6 }}
                        disabled={busyId === order.id}
                        onClick={() => confirmCash(order)}
                      >
                        Confirm cash
                      </button>
                    )}
                  </td>
                  <td>
                    <select
                      value={order.order_status}
                      disabled={busyId === order.id}
                      onChange={(e) => change(order, { status: e.target.value })}
                    >
                      {STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </td>
                  <td>
                    <select
                      value={order.counter_id || ''}
                      disabled={busyId === order.id}
                      onChange={(e) => change(order, { status: order.order_status, counter_id: e.target.value || null })}
                    >
                      <option value="">—</option>
                      {data.counters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </td>
                  <td>{shortDate(order.created_at)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {!orders.length && <p className="muted" style={{ padding: 16 }}>No orders match these filters.</p>}
      </div>
    </>
  )
}
