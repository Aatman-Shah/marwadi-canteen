import { Link } from 'react-router-dom'
import Logo from '../components/Logo.jsx'
import Icon from '../components/Icon.jsx'
import LiquidSurface from '../components/LiquidSurface.jsx'

export default function Landing() {
  return (
    <div className="hero">
      <div className="hero-content">
        <Logo size={92} />
        <h1>Marwadi <span className="brand-dot">Canteen.</span></h1>
        <p>Fresh food, quick ordering, and live order tracking for the campus.</p>
        <div className="hero-actions">
          <Link className="btn" to="/customer/login"><Icon name="arrow" size={18} /> Order food</Link>
          <Link className="btn btn-secondary" to="/owner/login"><Icon name="lock" size={18} /> Owner dashboard</Link>
        </div>
        <div className="grid hero-features">
          {[
            ['menu', 'Browse today’s menu'],
            ['cart', 'Order in a few taps'],
            ['bell', 'Track every status change'],
          ].map(([icon, text]) => (
            <LiquidSurface key={icon} className="lg-feature" radius={22}>
              <div className="card feature-card">
                <div className="stat icon feature-icon"><Icon name={icon} size={20} /></div>
                <div className="feature-title">{text}</div>
              </div>
            </LiquidSurface>
          ))}
        </div>
      </div>
    </div>
  )
}
