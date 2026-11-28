// Local prototype only: pointer-driven "liquid glass" highlights and tilt.
// Sets CSS variables consumed by src/styles/glass.css. No app data is touched.

const TARGETS = [
  '.card',
  '.stat',
  '.menu-card',
  '.kitchen-card',
  '.toast',
  '.owner-side nav a',
  '.site-header nav a',
  '.btn',
  '.pay-btn',
  '.icon-btn',
  'liquid-glass',
].join(', ')

export function initLiquidGlass() {
  if (typeof window === 'undefined') return () => {}

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const coarse = window.matchMedia('(pointer: coarse)')
  if (reduced.matches || coarse.matches) return () => {}

  let active = null
  let activeGlass = null

  const reset = (el) => {
    if (!el) return
    el.style.removeProperty('--mx')
    el.style.removeProperty('--my')
    el.style.removeProperty('--rx')
    el.style.removeProperty('--ry')
  }

  const setVars = (el, px, py) => {
    el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
    el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
    el.style.setProperty('--rx', `${((0.5 - py) * 7).toFixed(2)}deg`)
    el.style.setProperty('--ry', `${((px - 0.5) * 7).toFixed(2)}deg`)
  }

  const onMove = (event) => {
    const el = event.target instanceof Element ? event.target.closest(TARGETS) : null
    const glass = el instanceof Element ? el.closest('liquid-glass') : null

    if (el !== active) {
      reset(active)
      active = el
    }
    if (glass !== activeGlass) {
      reset(activeGlass)
      activeGlass = glass
    }
    if (!el) return

    const rect = el.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const px = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
    const py = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height))
    setVars(el, px, py)

    // The <liquid-glass> host gets its own tilt so the refraction moves too.
    if (glass && glass !== el) {
      const gr = glass.getBoundingClientRect()
      if (gr.width && gr.height) {
        setVars(
          glass,
          Math.min(1, Math.max(0, (event.clientX - gr.left) / gr.width)),
          Math.min(1, Math.max(0, (event.clientY - gr.top) / gr.height)),
        )
      }
    }
  }

  const clear = () => {
    reset(active)
    reset(activeGlass)
    active = null
    activeGlass = null
  }

  window.addEventListener('pointermove', onMove, { passive: true })
  window.addEventListener('pointerleave', clear, { passive: true })
  window.addEventListener('blur', clear)

  return () => {
    clear()
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerleave', clear)
    window.removeEventListener('blur', clear)
  }
}
