import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Logo from './Logo.jsx'
import Icon from './Icon.jsx'
import BootSplash from './BootSplash.jsx'
import LiquidSurface from './LiquidSurface.jsx'

const links = [
  ['/owner', 'Dashboard', 'house', true],
  ['/owner/orders', 'Orders', 'orders'],
  ['/owner/kitchen', 'Kitchen', 'kitchen'],
  ['/owner/menu', 'Menu', 'menu'],
  ['/owner/inventory', 'Inventory', 'inventory'],
  ['/owner/payments', 'Payments', 'payments'],
  ['/owner/reports', 'Reports', 'reports'],
]

export default function OwnerLayout() {
  const { owner, ownerSignOut } = useAuth()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')

  const submitSearch = (event) => {
    event.preventDefault()
    const term = search.trim()
    navigate(term ? `/owner/orders?q=${encodeURIComponent(term)}` : '/owner/orders')
  }

  const signOut = () => {
    ownerSignOut()
    navigate('/owner/login', { replace: true })
  }

  return (
    <>
      <BootSplash variant="owner" />
      <div className="owner-shell">
      <aside className="owner-side">
        <div className="brand">
          <Logo size={42} />
          <span>Marwadi <span className="brand-dot">Canteen</span></span>
        </div>
        <p className="tagline">Canteen Admin Dashboard</p>
        <nav>
          {links.map(([to, label, icon, end]) => (
            <NavLink key={to} to={to} end={Boolean(end)}>
              <Icon name={icon} size={20} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <LiquidSurface className="lg-promo" radius={20}>
          <div className="owner-promo">
            <p>Keep today’s menu fresh and stock levels accurate.</p>
            <NavLink className="btn" to="/owner/menu">Manage menu</NavLink>
          </div>
        </LiquidSurface>
      </aside>

      <div className="owner-main">
        <div className="owner-top">
          <form className="search" onSubmit={submitSearch}>
            <Icon name="search" size={20} />
            <input
              aria-label="Search orders"
              placeholder="Search orders by token, name, phone…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </form>
          <button
            className="icon-btn"
            type="button"
            aria-label="Refresh page"
            title="Refresh page"
            onClick={() => window.location.reload()}
          >
            <Icon name="refresh" size={19} />
          </button>
          <div className="who">
            <span className="muted greeting" style={{ fontSize: 14 }}>Hello, <strong>{owner?.name || 'Owner'}</strong></span>
            <button className="btn btn-secondary btn-sm" onClick={signOut}>Sign out</button>
          </div>
        </div>
        <div className="owner-content"><Outlet /></div>
      </div>
      </div>
    </>
  )
}
