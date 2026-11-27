import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="auth-wrap">
      <div className="card" style={{ textAlign: 'center' }}>
        <h1>404</h1>
        <p className="muted">That page does not exist.</p>
        <Link className="btn" to="/">Back home</Link>
      </div>
    </div>
  )
}
