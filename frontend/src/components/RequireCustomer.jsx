import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

// Shows the page only to signed-in shoppers. Others are sent to the sign-in page and brought back afterwards.
export default function RequireCustomer({ children }) {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'checking') {
    return <p className="p-gutter-xl font-body text-body-md text-on-surface-variant">Checking your sign-in…</p>
  }
  if (status === 'signed-out') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return children
}
