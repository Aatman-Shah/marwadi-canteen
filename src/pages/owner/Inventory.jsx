import { useCallback, useEffect, useState } from 'react'
import { ownerApi } from '../../lib/api.js'
import { useNotifications } from '../../context/NotificationContext.jsx'

function StockRow({ item, onSave }) {
  const [value, setValue] = useState(item.stock_qty)
  const [busy, setBusy] = useState(false)
  const low = Number(item.stock_qty) <= Number(item.low_stock_threshold)

  useEffect(() => {
    setValue(item.stock_qty)
  }, [item.stock_qty])

  async function save(next) {
    const qty = Math.max(0, Math.floor(Number(next) || 0))
    setBusy(true)
    setValue(qty)
    await onSave(item.id, qty)
    setBusy(false)
  }

  return (
    <tr className={low ? 'low-stock-row' : ''}>
      <td><strong>{item.name}</strong>{low && <span className="badge sold" style={{ marginLeft: 8 }}>Low stock</span>}</td>
      <td>{item.stock_qty}</td>
      <td>{item.low_stock_threshold}</td>
      <td>{Number(item.is_available) === 1 ? 'Yes' : 'No'}</td>
      <td>
        <div className="stock-controls">
          <button className="btn btn-secondary btn-sm" disabled={busy} onClick={() => save(item.stock_qty - 5)}>-5</button>
          <button className="btn btn-secondary btn-sm" disabled={busy} onClick={() => save(item.stock_qty - 1)}>-1</button>
          <input aria-label={`Set stock for ${item.name}`} type="number" min="0" value={value} onChange={(e) => setValue(e.target.value)} />
          <button className="btn btn-secondary btn-sm" disabled={busy} onClick={() => save(value)}>Set</button>
          <button className="btn btn-secondary btn-sm" disabled={busy} onClick={() => save(item.stock_qty + 1)}>+1</button>
          <button className="btn btn-secondary btn-sm" disabled={busy} onClick={() => save(item.stock_qty + 10)}>+10</button>
        </div>
      </td>
    </tr>
  )
}

export default function Inventory() {
  const [rows, setRows] = useState([])
  const [error, setError] = useState('')
  const { notify } = useNotifications()

  const load = useCallback(async () => {
    try {
      const result = await ownerApi.get('inventory')
      setRows(result.rows || [])
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }, [])

  useEffect(() => {
    load()
    const timer = window.setInterval(load, 20000)
    return () => window.clearInterval(timer)
  }, [load])

  async function saveStock(id, qty) {
    try {
      const result = await ownerApi.post('update_stock', { id, stock_qty: qty })
      const updated = result.rows?.[0]
      setRows((prev) => prev.map((row) => (row.id === id ? { ...row, ...updated } : row)))
      notify('Stock updated', `${rows.find((row) => row.id === id)?.name || 'Item'} is now ${qty}${qty > 0 ? ' and available' : ' and sold out'}.`, 'success')
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <>
      <div className="page-title">
        <div><h1>Inventory</h1><p className="muted">Adjust stock levels. Changes appear on the customer menu immediately.</p></div>
      </div>
      {error && <div className="error" style={{ marginBottom: 14 }}>{error}</div>}
      <div className="card table-wrap">
        <table>
          <thead><tr><th>Item</th><th>In stock</th><th>Alert below</th><th>Available</th><th>Adjust</th></tr></thead>
          <tbody>
            {rows.map((item) => <StockRow key={item.id} item={item} onSave={saveStock} />)}
          </tbody>
        </table>
        {!rows.length && <p className="muted" style={{ padding: 16 }}>No inventory items yet.</p>}
      </div>
    </>
  )
}
