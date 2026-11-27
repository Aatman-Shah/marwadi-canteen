import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import Logo from '../../components/Logo.jsx'

export default function CustomerLogin() {
  const { customer, customerSignIn } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState(customer?.name || '')
  const [phone, setPhone] = useState(customer?.phone || '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (customer) navigate('/customer', { replace: true })
  }, [customer, navigate])

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await customerSignIn(name, phone)
      navigate('/customer', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={submit}>
        <div className="brand-hero">
          <Logo size={78} />
          <h1>Welcome to Marwadi Canteen</h1>
          <p className="muted">Enter your details to browse the menu and order.</p>
        </div>
        <div className="card">
          {error && <div className="error" style={{ marginBottom: 14 }}>{error}</div>}
          <div className="field">
            <label>Your name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Aatman" required />
          </div>
          <div className="field">
            <label>Phone number</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. 9876543210" required />
          </div>
          <button className="btn btn-accent btn-block" disabled={busy}>
            {busy ? 'Please wait…' : 'Continue to menu →'}
          </button>
        </div>
        <p className="muted" style={{ textAlign: 'center', fontSize: 12 }}>
          No password needed — your phone number keeps your order history.
        </p>
      </form>
    </div>
  )
}
