import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import Logo from '../../components/Logo.jsx'

export default function OwnerLogin() {
  const { owner, ownerSignIn } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await ownerSignIn(username, password)
      navigate('/owner', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (owner) navigate('/owner', { replace: true })
  }, [owner, navigate])

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={submit} autoComplete="off">
        <div className="brand-hero">
          <Logo size={72} />
          <h1 style={{ fontSize: 22 }}>Marwadi Canteen</h1>
          <p className="muted">Owner dashboard — manage orders, menu, and reports.</p>
        </div>
        <div className="card">
          {error && <div className="error" style={{ marginBottom: 14 }}>{error}</div>}
          <div className="field">
            <label>Username</label>
            <input value={username} onChange={(e) => setUsername(e.target.value)} required />
          </div>
          <div className="field">
            <label>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button className="btn btn-block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in →'}</button>
        </div>
      </form>
    </div>
  )
}
