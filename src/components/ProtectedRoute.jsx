import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function ProtectedRoute({ type, children }) {
  const { customer, owner } = useAuth()
  const allowed = type === 'owner' ? owner : customer
  const login = type === 'owner' ? '/owner/login' : '/customer/login'

  if (!allowed) return <Navigate to={login} replace />
  return children
}
