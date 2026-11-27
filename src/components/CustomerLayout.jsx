import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useCart } from '../context/CartContext.jsx'
import Logo from './Logo.jsx'
import Icon from './Icon.jsx'
import BootSplash from './BootSplash.jsx'

export default function CustomerLayout() {
  const { customer, customerSignOut } = useAuth()
  const { count } = useCart()
  const navigate = useNavigate()

  const signOut = () => {
    customerSignOut()
    navigate('/customer/login', { replace: true })
  }

  return (
    <>
      <BootSplash variant="customer" />
      <header className="site-header">
        <div className="inner">
          <NavLink to="/customer" className="brand">
            <Logo size={38} />
            <span>Marwadi <span className="brand-dot">Canteen</span></span>
          </NavLink>
          <nav>
            <NavLink to="/customer"><Icon name="menu" size={17} /> Menu</NavLink>
            <NavLink to="/customer/history"><Icon name="history" size={17} /> Order History</NavLink>
            <NavLink to="/customer/checkout">
              <Icon name="cart" size={17} /> Cart <span className="cart-pill">{count}</span>
            </NavLink>
            <span className="muted customer-name" style={{ fontSize: 13 }}>{customer?.name}</span>
            <button className="btn btn-secondary btn-sm" onClick={signOut}>Sign out</button>
          </nav>
        </div>
      </header>
      <main className="page"><Outlet /></main>
    </>
  )
}
