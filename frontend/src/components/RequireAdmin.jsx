import { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { adminToken, api } from '../lib/api.js'

// Lets a page through only when the stored admin session is still valid.
export default function RequireAdmin({ children }) {
  const location = useLocation()
  const [state, setState] = useState('checking')

  useEffect(() => {
    let alive = true
    if (!adminToken.get()) {
      setState('out')
      return
    }
    api('/admin/me', { admin: true })
      .then(() => alive && setState('in'))
      .catch(() => {
        adminToken.clear()
        if (alive) setState('out')
      })
    return () => {
      alive = false
    }
  }, [])

  if (state === 'checking') {
    return <p className="p-gutter-xl font-body text-body-md text-on-surface-variant">Checking your sign-in…</p>
  }
  if (state === 'out') {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }
  return children
}
