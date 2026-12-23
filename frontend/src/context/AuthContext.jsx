import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, customerToken } from '../lib/api.js'

// Shopper sign-in state, shared across the site.
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [customer, setCustomer] = useState(null)
  const [status, setStatus] = useState(customerToken.get() ? 'checking' : 'signed-out')

  useEffect(() => {
    if (!customerToken.get()) return
    let alive = true
    api('/auth/me', { customer: true })
      .then((data) => alive && (setCustomer(data.customer), setStatus('signed-in')))
      .catch(() => {
        customerToken.clear()
        if (alive) setStatus('signed-out')
      })
    return () => {
      alive = false
    }
  }, [])

  const accept = useCallback((data) => {
    customerToken.set(data.token)
    setCustomer(data.customer)
    setStatus('signed-in')
  }, [])

  const value = useMemo(
    () => ({
      customer,
      status,
      // Sign-up does not sign the shopper in. They must confirm their email first.
      register: (fields) => api('/auth/register', { method: 'POST', body: fields }),
      signIn: async (identifier, password) =>
        accept(await api('/auth/login', { method: 'POST', body: { identifier, password } })),
      googleSignIn: async (credential) =>
        accept(await api('/auth/google', { method: 'POST', body: { credential } })),
      signOut: async () => {
        try {
          await api('/auth/logout', { method: 'POST', customer: true })
        } catch {
          // Forget the session on this device even if the server cannot be reached.
        }
        customerToken.clear()
        setCustomer(null)
        setStatus('signed-out')
      },
    }),
    [customer, status, accept],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
