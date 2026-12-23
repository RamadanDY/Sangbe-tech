import { useState } from 'react'
import { Link } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader.jsx'
import { api } from '../lib/api.js'

const fieldClass =
  'rounded border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-outline-text focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!email.trim()) return setError('Enter your email address.')
    setError('')
    setSubmitting(true)
    try {
      await api('/auth/forgot-password', { method: 'POST', body: { email: email.trim() } })
      setSent(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-surface-container-low text-on-surface font-body flex flex-col">
      <SiteHeader />
      <main className="flex-1 flex items-center justify-center py-section-sm">
        <div className="w-full max-w-md px-6">
          {sent ? (
            <section className="rounded-lg bg-surface p-gutter-xl flex flex-col gap-gutter-md">
              <h1 className="font-headline text-headline-md text-on-surface">Check your email</h1>
              <p className="font-body text-body-md text-on-surface-variant">
                If {email} has an account, we sent a link to reset your password. The link works for 1 hour.
              </p>
              <Link to="/login" className="font-label text-label-lg text-primary hover:underline w-fit">Back to sign in</Link>
            </section>
          ) : (
            <form onSubmit={submit} className="rounded-lg bg-surface p-gutter-xl flex flex-col gap-gutter-md">
              <h1 className="font-headline text-headline-md text-on-surface">Forgot your password?</h1>
              <p className="font-body text-body-md text-on-surface-variant">
                Enter the email address you signed up with and we will send you a link to reset your password.
              </p>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">Email</span>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={fieldClass} />
              </label>
              {error && <p role="alert" className="font-body text-body-sm text-error">{error}</p>}
              <button type="submit" disabled={submitting} className="w-full py-3 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover disabled:opacity-60 transition-colors duration-state-change">
                {submitting ? 'Sending…' : 'Send reset link'}
              </button>
              <Link to="/login" className="font-label text-label-md text-primary hover:underline w-fit">Back to sign in</Link>
            </form>
          )}
        </div>
      </main>
    </div>
  )
}
