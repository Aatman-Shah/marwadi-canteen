import { useCallback, useEffect, useMemo, useState } from 'react'
import { ownerApi } from '../../lib/api.js'
import { money, paymentLabel, shortDate } from '../../lib/format.js'
import { useNotifications } from '../../context/NotificationContext.jsx'

export default function Payments() {
  const [rows, setRows] = useState([])
  const [status, setStatus] = useState('all')
  const [method, setMethod] = useState('all')
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const { notify } = useNotifications()

  const load = useCallback(async () => {
    try {
      const result = await ownerApi.get('payments')
      setRows(result.rows || [])
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }, [])

  useEffect(() => {
    load()
    const timer = window.setInterval(load, 15000)
    return () => window.clearInterval(timer)
  }, [load])

  const filtered = useMemo(() => rows.filter((row) => {
    if (status !== 'all' && row.payment_status !== status) return false
    if (method !== 'all' && row.payment_method !== method) return false
    return true
  }), [rows, status, method])

  const summary = useMemo(() => ({
    paid: rows.filter((r) => r.payment_status === 'paid').reduce((sum, r) => sum + Number(r.total_amount || 0), 0),
    pending: rows.filter((r) => r.payment_status !== 'paid').reduce((sum, r) => sum + Number(r.total_amount || 0), 0),
    today: rows.filter((r) => r.payment_status === 'paid' && String(r.created_at || '').slice(0, 10) === new Date().toISOString().slice(0, 10))
      .reduce((sum, r) => sum + Number(r.total_amount || 0), 0),
  }), [rows])

  async function confirm(row) {
    setBusyId(row.id)
    setError('')
    try {
      await ownerApi.post('confirm_payment', { order_id: row.id })
      notify('Payment confirmed', `${row.token_no} cash received.`, 'success')
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <div className="page-title"><div><h1>Payments</h1><p className="muted">Demo UPI/Card confirm automatically; cash is confirmed here.</p></div></div>
      {error && <div className="error" style={{ marginBottom: 14 }}>{error}</div>}
      <div className="stats">
        <div className="stat"><div className="label">Total paid</div><div className="value">{money(summary.paid)}</div></div>
        <div className="stat"><div className="label">Pending</div><div className="value">{money(summary.pending)}</div></div>
        <div className="stat"><div className="label">Paid today</div><div className="value">{money(summary.today)}</div></div>
      </div>
      <div className="toolbar">
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All payment statuses</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
        </select>
        <select value={method} onChange={(e) => setMethod(e.target.value)}>
          <option value="all">All methods</option>
          <option value="cash">Cash</option>
          <option value="demo_upi">UPI</option>
          <option value="demo_card">Card</option>
        </select>
      </div>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>Token</th><th>Customer</th><th>Method</th><th>Status</th><th>Amount</th><th>Date</th><th></th></tr></thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.id}>
                <td><strong>{row.token_no}</strong></td>
                <td>{row.customer_name}</td>
                <td>{paymentLabel(row.payment_method)}</td>
                <td>{row.payment_status}</td>
                <td>{money(row.total_amount)}</td>
                <td>{shortDate(row.created_at)}</td>
                <td>
                  {row.payment_method === 'cash' && row.payment_status !== 'paid' && (
                    <button className="btn btn-secondary btn-sm" disabled={busyId === row.id} onClick={() => confirm(row)}>
                      {busyId === row.id ? 'Saving…' : 'Confirm cash'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filtered.length && <p className="muted" style={{ padding: 16 }}>No payments match these filters.</p>}
      </div>
    </>
  )
}
