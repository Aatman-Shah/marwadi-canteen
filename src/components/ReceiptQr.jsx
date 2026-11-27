import { useCallback, useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { useAuth } from '../context/AuthContext.jsx'
import { publicPost } from '../lib/publicApi.js'

const REFRESH_MS = 20 * 60 * 1000

export default function ReceiptQr({ orderId }) {
  const { customer } = useAuth()
  const [src, setSrc] = useState('')
  const [error, setError] = useState('')
  const phone = customer?.phone

  const load = useCallback(async () => {
    if (!orderId || !phone) return
    setError('')
    try {
      const { token } = await publicPost('receipt_token', { order_id: Number(orderId), phone })
      const url = `${window.location.origin}/api/receipt-download?token=${encodeURIComponent(token)}`
      const dataUrl = await QRCode.toDataURL(url, {
        width: 240,
        margin: 1,
        color: { dark: '#005a3b', light: '#ffffff' },
      })
      setSrc(dataUrl)
    } catch (err) {
      setError(err.message)
    }
  }, [orderId, phone])

  useEffect(() => {
    if (!orderId || !phone) return undefined
    load()
    const timer = window.setInterval(load, REFRESH_MS)
    return () => window.clearInterval(timer)
  }, [load, orderId, phone])

  if (!orderId || !phone) {
    return <p className="muted" style={{ fontSize: 12, marginTop: 12 }}>Sign in to view your receipt QR.</p>
  }
  if (error) {
    return (
      <div style={{ textAlign: 'center', marginTop: 14 }}>
        <p className="muted" style={{ fontSize: 12, marginBottom: 6 }}>QR unavailable — {error}</p>
        <button className="btn btn-secondary btn-sm" onClick={load}>Retry</button>
      </div>
    )
  }
  if (!src) return <p className="muted" style={{ fontSize: 12, marginTop: 12 }}>Generating receipt QR…</p>

  return (
    <div className="receipt-qr" style={{ textAlign: 'center', marginTop: 14 }}>
      <img src={src} alt="Scan to download receipt" width="110" height="110" />
      <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>Scan to download receipt</div>
    </div>
  )
}
