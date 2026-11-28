import { useCallback, useEffect, useState } from 'react'
import { ownerApi } from '../../lib/api.js'
import { money } from '../../lib/format.js'
import Icon from '../../components/Icon.jsx'
import LiquidSurface from '../../components/LiquidSurface.jsx'

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const result = await ownerApi.get('overview')
      setStats(result.stats || {})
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

  if (error) return <div className="error">{error}</div>
  if (!stats) return <p className="muted">Loading dashboard…</p>

  const cards = [
    ['Orders today', stats.orders_today, 'orders'],
    ['Revenue today', money(stats.revenue_today), 'payments'],
    ['Pending orders', stats.pending_orders, 'kitchen'],
    ['Low stock items', stats.low_stock_items, 'inventory'],
    ['Total orders', stats.total_orders, 'reports'],
    ['Total revenue', money(stats.total_revenue), 'menu'],
  ]

  return (
    <>
      <div className="page-title">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">Overview of today’s canteen activity.</p>
        </div>
      </div>
      <div className="stats">
        {cards.map(([label, value, icon]) => (
          <LiquidSurface key={label} className="lg-stat" radius={20}>
            <div className="stat">
              <div className="label">{label}</div>
              <div className="value">{value ?? '—'}</div>
              <div className="icon"><Icon name={icon} size={22} /></div>
            </div>
          </LiquidSurface>
        ))}
      </div>
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Quick actions</h3>
        <p className="muted">Use the sidebar to update order statuses, edit the menu, or check inventory.</p>
      </div>
    </>
  )
}
