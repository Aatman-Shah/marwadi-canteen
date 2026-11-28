import { useEffect, useState } from 'react'
// Apache-2.0 <liquid-glass> custom element from shayann07/liquidglass.
// See THIRD_PARTY_NOTICES.md. This registers the element once.
import '@shayxo.dev/liquidglass'
import { getTheme, subscribe } from '../lib/theme.js'

// Thin React wrapper. The Clear material is the closest match to iOS liquid
// glass: a crisp refracted rim with a very light tint. We keep that tint
// theme-aware so dark mode does not collapse into the package's opaque grey
// fallback when the OS asks for reduced transparency.
export default function LiquidSurface({
  children,
  className = '',
  shape = 'rect',
  radius = 20,
  variant = 'clear',
  tint,
  interactive = true,
  inline = false,
  ...rest
}) {
  const [theme, setTheme] = useState(getTheme)

  useEffect(() => subscribe(setTheme), [])

  const surfaceTint = tint ?? (theme === 'dark'
    ? 'rgb(10 14 22 / 0.08)'
    : 'rgb(255 255 255 / 0.08)')

  return (
    <liquid-glass
      {...rest}
      class={`lg-surface${inline ? ' lg-inline' : ''}${className ? ` ${className}` : ''}`}
      shape={shape}
      radius={radius}
      variant={variant}
      tint={surfaceTint}
      scheme={theme}
      interactive={interactive ? '' : undefined}
    >
      {children}
    </liquid-glass>
  )
}
