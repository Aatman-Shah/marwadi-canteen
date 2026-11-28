// Local prototype only: lightweight light/dark theme store.
const KEY = 'marwadi-theme'
let current = 'dark'

try {
  const saved = window.localStorage.getItem(KEY)
  if (saved === 'dark' || saved === 'light') current = saved
} catch {
  // Storage can be unavailable in private browsing; fall back to dark.
}

const listeners = new Set()

function apply() {
  document.documentElement.dataset.theme = current
  document.documentElement.style.colorScheme = current
}

export function initTheme() {
  apply()
  return current
}

export function getTheme() {
  return current
}

export function setTheme(next) {
  if (next !== 'light' && next !== 'dark') return
  current = next
  try {
    window.localStorage.setItem(KEY, current)
  } catch {
    // Ignore storage failures.
  }
  apply()
  listeners.forEach((listener) => listener(current))
}

export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
