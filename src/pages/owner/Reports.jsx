import { useCallback, useEffect, useMemo, useState } from 'react'
import { ownerApi } from '../../lib/api.js'
import { money, paymentLabel, shortDate } from '../../lib/format.js'

function csvCell(value) {
  return `"${String(value ?? '').replace(/"/g, '""')}"`
}

export default function Reports() {
  const [rows, setRows] = useState([])
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const result = await ownerApi.get('reports')
      setRows(result.rows || [])
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = useMemo(() => rows.filter((row) => {
    const date = String(row.created_at || '').slice(0, 10)
    if (from && date && date < from) return false
    if (to && date && date > to) return false
    return true
  }), [rows, from, to])

  const summary = useMemo(() => {
    const completed = filtered.filter((row) => row.order_status === 'Completed')
    const revenue = completed.reduce((sum, row) => sum + Number(row.total_amount || 0), 0)
    return {
      orders: filtered.length,
      revenue,
      average: completed.length ? revenue / completed.length : 0,
      cancelled: filtered.filter((row) => row.order_status === 'Cancelled').length,
    }
  }, [filtered])

  function exportCsv() {
    const header = ['Token', 'Date', 'Customer', 'Status', 'Payment method', 'Amount']
    const lines = filtered.map((row) => [
      row.token_no,
      row.created_at,
      row.customer_name,
      row.order_status,
      paymentLabel(row.payment_method),
      row.total_amount,
    ].map(csvCell).join(','))
    const csv = [header.map(csvCell).join(','), ...lines].join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `marwadi-report-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <div className="page-title">
        <div><h1>Reports</h1><p className="muted">Order-based sales data from Supabase.</p></div>
        <button className="btn btn-secondary" onClick={exportCsv}>Export CSV</button>
      </div>
      {error && <div className="error" style={{ marginBottom: 14 }}>{error}</div>}
      <div className="stats">
        <div className="stat"><div className="label">Orders in range</div><div className="value">{summary.orders}</div></div>
        <div className="stat"><div className="label">Completed revenue</div><div className="value">{money(summary.revenue)}</div></div>
        <div className="stat"><div className="label">Avg completed order</div><div className="value">{money(summary.average)}</div></div>
        <div className="stat"><div className="label">Cancelled</div><div className="value">{summary.cancelled}</div></div>
      </div>
      <div className="toolbar">
        <label>From <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label>To <input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        {(from || to) && <button className="btn btn-secondary btn-sm" onClick={() => { setFrom(''); setTo('') }}>Clear</button>}
      </div>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>Token</th><th>Date</th><th>Customer</th><th>Status</th><th>Method</th><th>Amount</th></tr></thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.id}>
                <td><strong>{row.token_no}</strong></td>
                <td>{shortDate(row.created_at)}</td>
                <td>{row.customer_name}</td>
                <td>{row.order_status}</td>
                <td>{paymentLabel(row.payment_method)}</td>
                <td>{money(row.total_amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filtered.length && <p className="muted" style={{ padding: 16 }}>No orders in this date range.</p>}
      </div>
    </>
  )
}
