import { useEffect, useState } from 'react'
import { ownerApi } from '../../lib/api.js'
import { shortDate } from '../../lib/format.js'

export default function OwnerDataPage({ title, subtitle, view, columns }) {
  const [rows, setRows] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    ownerApi.get(view)
      .then((result) => { if (active) setRows(result.rows || []) })
      .catch((err) => { if (active) setError(err.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [view])

  function cell(row, column) {
    if (column.render) return column.render(row[column.key], row)
    const value = row[column.key]
    if (value == null) return '—'
    if (value instanceof Date || /created_at|updated_at/.test(column.key)) return shortDate(value)
    if (typeof value === 'object') return JSON.stringify(value)
    return String(value)
  }

  return (
    <>
      <div className="page-title">
        <div><h1>{title}</h1>{subtitle && <p className="muted">{subtitle}</p>}</div>
      </div>
      {error && <div className="error">{error}</div>}
      {loading && <p className="muted">Loading…</p>}
      {!loading && !error && (
        <div className="card table-wrap">
          <table>
            <thead><tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}</tr></thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.id || index}>{columns.map((c) => <td key={c.key}>{cell(row, c)}</td>)}</tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <p className="muted" style={{ padding: 16 }}>No records yet.</p>}
        </div>
      )}
    </>
  )
}
