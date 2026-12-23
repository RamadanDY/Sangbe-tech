import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { adminToken, api } from '../lib/api.js'
import AdminLayout, { fieldClass } from '../components/AdminLayout.jsx'

export default function AdminLogin() {
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (adminToken.get()) return <Navigate to="/admin" replace />

  const submit = async (e) => {
    e.preventDefault()
    if (!form.username.trim() || !form.password) {
      setError('Enter your username and password.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const data = await api('/admin/login', { method: 'POST', body: form })
      adminToken.set(data.token)
      navigate(location.state?.from || '/admin', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen bg-surface-container-low text-on-surface font-body flex items-center justify-center p-gutter-lg">
      <form onSubmit={submit} noValidate className="w-full max-w-sm rounded-lg bg-surface p-gutter-xl flex flex-col gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-md text-on-surface">Admin sign in</h1>
          <p className="font-body text-body-sm text-on-surface-variant">Sangbe Tech staff only.</p>
        </div>
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">Username</span>
          <input type="text" autoComplete="username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className={fieldClass} />
        </label>
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">Password</span>
          <input type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={fieldClass} />
        </label>
        {error && <p role="alert" className="font-body text-body-sm text-error">{error}</p>}
        <button type="submit" disabled={busy} className="py-3 rounded bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60 font-label text-label-lg">
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  )
}
