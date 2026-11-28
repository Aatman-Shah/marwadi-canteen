import { useEffect, useState } from 'react'
import { getTheme, setTheme, subscribe } from '../lib/theme.js'
import Icon from './Icon.jsx'
import LiquidSurface from './LiquidSurface.jsx'

export default function ThemeToggle() {
  const [theme, setLocalTheme] = useState(getTheme)

  useEffect(() => subscribe(setLocalTheme), [])

  const dark = theme === 'dark'
  return (
    <LiquidSurface inline className="lg-toggle" shape="capsule" radius={999}>
      <button
        type="button"
        className="theme-toggle"
        aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
        onClick={() => setTheme(dark ? 'light' : 'dark')}
      >
        <Icon name={dark ? 'sun' : 'moon'} size={18} />
        <span>{dark ? 'Light' : 'Dark'}</span>
      </button>
    </LiquidSurface>
  )
}
