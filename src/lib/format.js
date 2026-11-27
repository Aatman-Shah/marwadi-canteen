export function money(value) {
  const n = Number(value || 0)
  return `₹${n.toFixed(2)}`
}

export function paymentLabel(method) {
  const labels = {
    cash: 'Cash',
    demo_cash: 'Cash',
    upi: 'UPI',
    demo_upi: 'UPI',
    card: 'Card',
    demo_card: 'Card',
  }
  const key = String(method || '').toLowerCase()
  return labels[key] || String(method || '—')
}

export function shortDate(value) {
  if (!value || (typeof value === 'object' && !Object.keys(value).length)) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return d.toLocaleString()
}

export function initials(name) {
  return String(name || '?')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}
