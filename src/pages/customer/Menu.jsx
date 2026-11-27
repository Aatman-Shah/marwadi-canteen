import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchMenu, imageUrl } from '../../lib/menu.js'
import { useCart } from '../../context/CartContext.jsx'
import { money } from '../../lib/format.js'

export default function Menu() {
  const { cart, add, setQty } = useCart()
  const [data, setData] = useState({ categories: [], items: [], byCategory: {} })
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [vegOnly, setVegOnly] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    const load = ({ silent = false } = {}) => {
      if (!silent) {
        setLoading(true)
        setError('')
      }
      return fetchMenu({ search, category, vegOnly })
        .then((result) => {
          if (!active) return
          setData(result)
          if (silent) setError('')
        })
        .catch((err) => {
          if (active && !silent) setError(err.message)
        })
        .finally(() => {
          if (active && !silent) setLoading(false)
        })
    }

    load()
    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') load({ silent: true })
    }
    const timer = window.setInterval(refreshIfVisible, 5000)

    window.addEventListener('focus', refreshIfVisible)
    document.addEventListener('visibilitychange', refreshIfVisible)
    return () => {
      active = false
      window.clearInterval(timer)
      window.removeEventListener('focus', refreshIfVisible)
      document.removeEventListener('visibilitychange', refreshIfVisible)
    }
  }, [search, category, vegOnly])

  return (
    <>
      <div className="page-title">
        <div>
          <h1>Menu</h1>
          <p className="muted">Pick your favourites and add them to the cart.</p>
        </div>
        <Link className="btn" to="/customer/checkout">View cart</Link>
      </div>

      <div className="toolbar">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search food…" />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="all">All categories</option>
          {data.categories.map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
        </select>
        <label className="veg-filter"><input type="checkbox" checked={vegOnly} onChange={(e) => setVegOnly(e.target.checked)} /> Veg only</label>
      </div>

      {error && <div className="error">{error}</div>}
      {loading && <p className="muted">Loading menu…</p>}

      {!loading && !error && data.items.length === 0 && <div className="card">No items found.</div>}

      <div className="grid menu-grid">
        {data.items.map((item) => {
          const qty = Number(cart[item.id] || 0)
          const available = Number(item.is_available) === 1 && Number(item.stock_qty) > 0
          return (
            <article className="card menu-card" key={item.id}>
              {Number(item.has_image) === 1
                ? <img src={imageUrl(item.id, item.updated_at)} alt="" loading="lazy" />
                : <div className="menu-image-placeholder" aria-hidden="true">🍽️</div>}
              <div className="body">
                <h3>{item.name}</h3>
                <p>{item.description || 'Freshly prepared.'}</p>
                <div>
                  <span className={`badge ${Number(item.is_veg) === 1 ? 'veg' : ''}`}>
                    {Number(item.is_veg) === 1 ? 'Veg' : 'Non-veg'}
                  </span>
                  {!available && <span className="badge sold" style={{ marginLeft: 6 }}>Sold out</span>}
                </div>
                <div className="price-row">
                  <span className="price">{money(item.price)}</span>
                  {available ? (
                    qty > 0 ? (
                      <div className="qty">
                        <button onClick={() => setQty(item.id, qty - 1)}>−</button>
                        <strong>{qty}</strong>
                        <button onClick={() => add(item.id, 1, item.name)}>+</button>
                      </div>
                    ) : (
                      <button className="btn btn-sm" onClick={() => add(item.id, 1, item.name)}>Add +</button>
                    )
                  ) : <span className="muted" style={{ fontSize: 13 }}>Unavailable</span>}
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}
