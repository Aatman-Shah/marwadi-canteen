import { Link } from 'react-router-dom'
import Logo from '../components/Logo.jsx'
import Icon from '../components/Icon.jsx'

export default function Landing() {
  return (
    <div className="hero">
      <div>
        <Logo size={92} />
        <h1>Marwadi <span className="brand-dot">Canteen.</span></h1>
        <p>Fresh food, quick ordering, and live order tracking for the campus.</p>
        <div className="hero-actions">
          <Link className="btn" to="/customer/login"><Icon name="arrow" size={18} /> Order food</Link>
          <Link className="btn btn-secondary" to="/owner/login"><Icon name="lock" size={18} /> Owner dashboard</Link>
        </div>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', maxWidth: 720, margin: '44px auto 0' }}>
          {[
            ['menu', 'Browse today’s menu'],
            ['cart', 'Order in a few taps'],
            ['bell', 'Track every status change'],
          ].map(([icon, text]) => (
            <div className="card" key={icon} style={{ padding: 18 }}>
              <div className="stat icon" style={{ position: 'static', display: 'inline-grid', marginBottom: 10 }}><Icon name={icon} size={20} /></div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>{text}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
