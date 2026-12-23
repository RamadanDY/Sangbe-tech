import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader.jsx'
import { api } from '../lib/api.js'

const fieldClass =
  'rounded border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-outline-text focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (password.length < 10) return setError('Use at least 10 characters.')
    if (password !== confirm) return setError('Passwords do not match.')
    setError('')
    setSubmitting(true)
    try {
      await api('/auth/reset-password', { method: 'POST', body: { token, password } })
      setDone(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-surface-container-low text-on-surface font-body flex flex-col">
        <SiteHeader />
        <main className="flex-1 flex items-center justify-center py-section-sm">
          <div className="w-full max-w-md px-6 rounded-lg bg-surface p-gutter-xl flex flex-col gap-gutter-md">
            <h1 className="font-headline text-headline-md text-on-surface">Invalid link</h1>
            <p className="font-body text-body-md text-on-surface-variant">This password-reset link is missing or broken.</p>
            <Link to="/forgot-password" className="font-label text-label-lg text-primary hover:underline w-fit">Request a new link</Link>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-surface-container-low text-on-surface font-body flex flex-col">
      <SiteHeader />
      <main className="flex-1 flex items-center justify-center py-section-sm">
        <div className="w-full max-w-md px-6">
          {done ? (
            <section className="rounded-lg bg-surface p-gutter-xl flex flex-col gap-gutter-md">
              <h1 className="font-headline text-headline-md text-on-surface">Password changed</h1>
              <p className="font-body text-body-md text-on-surface-variant">Your password has been reset. You can sign in now.</p>
              <Link to="/login" className="px-6 py-3 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover w-fit transition-colors duration-state-change">
                Sign in
              </Link>
            </section>
          ) : (
            <form onSubmit={submit} className="rounded-lg bg-surface p-gutter-xl flex flex-col gap-gutter-md">
              <h1 className="font-headline text-headline-md text-on-surface">Choose a new password</h1>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">New password</span>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" className={fieldClass} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">Confirm new password</span>
                <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" className={fieldClass} />
              </label>
              {error && <p role="alert" className="font-body text-body-sm text-error">{error}</p>}
              <button type="submit" disabled={submitting} className="w-full py-3 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover disabled:opacity-60 transition-colors duration-state-change">
                {submitting ? 'Resetting…' : 'Reset password'}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  )
}
