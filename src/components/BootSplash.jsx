import { useLayoutEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import Logo from './Logo.jsx'

export default function BootSplash({ variant = 'customer' }) {
  const location = useLocation()
  const [visible, setVisible] = useState(true)

  useLayoutEffect(() => {
    setVisible(true)
    const timer = window.setTimeout(() => setVisible(false), 1300)
    return () => window.clearTimeout(timer)
  }, [location.pathname, variant])

  if (!visible) return null

  return (
    <div key={location.pathname} className={`boot-splash boot-${variant}`} aria-hidden="true">
      <div className="boot-mark">
        <div className="boot-logo"><Logo size={112} /></div>
        <strong>Marwadi Canteen</strong>
        <span>{variant === 'owner' ? 'Owner dashboard' : 'Fresh food, fast ordering'}</span>
      </div>
    </div>
  )
}
