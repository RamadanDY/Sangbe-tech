import { useCallback, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader.jsx'
import GoogleSignIn from '../components/GoogleSignIn.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { api, customerToken } from '../lib/api.js'
import { store } from '../data/products.js'

const fieldClass =
  'rounded border border-outline-variant bg-surface px-4 py-2.5 font-body text-body-md text-on-surface placeholder:text-outline-text focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export default function AuthPage() {
  const { status, register, signIn, googleSignIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [mode, setMode] = useState('signin')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [awaitingEmail, setAwaitingEmail] = useState('') // set after sign-up, or when sign-in finds an unconfirmed email
  const [notice, setNotice] = useState('')
  const [form, setForm] = useState({ identifier: '', password: '', name: '', email: '', phone: '', confirm: '' })

  const destination = location.state?.from || '/account'
  if (status === 'signed-in') return <Navigate to={destination} replace />

  const handleGoogle = async (credential) => {
    setFormError('')
    setBusy(true)
    try {
      await googleSignIn(credential)
      navigate(destination, { replace: true })
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const handleGoogleError = useCallback((msg) => {
    setFormError(msg || 'Google sign-in failed. Please try again.')
  }, [])

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const switchMode = (next) => {
    setMode(next)
    setErrors({})
    setFormError('')
    setAwaitingEmail('')
    setNotice('')
  }

  const validate = () => {
    const next = {}
    if (mode === 'signin') {
      if (!form.identifier.trim()) next.identifier = 'Enter your email or phone number.'
      if (!form.password) next.password = 'Enter your password.'
    } else {
      if (form.name.trim().length < 2) next.name = 'Enter your full name.'
      if (!EMAIL.test(form.email.trim())) next.email = 'Enter a valid email address.'
      if (form.phone.replace(/\D/g, '').length < 9) next.phone = 'Enter a valid Ghana phone number, for example 0548834111.'
      if (form.password.length < 10) next.password = 'Use at least 10 characters.'
      if (form.confirm !== form.password) next.confirm = 'The passwords do not match.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const submit = async (e) => {
    e.preventDefault()
    setFormError('')
    setNotice('')
    if (!validate()) return
    setBusy(true)
    try {
      if (mode === 'signin') {
        await signIn(form.identifier.trim(), form.password)
        navigate(destination, { replace: true })
      } else {
        const data = await register({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          password: form.password,
        })
        setAwaitingEmail(form.email.trim().toLowerCase())
        if (!data.emailSent) setNotice('We could not send the email just now. Use the button below to try again.')
      }
    } catch (err) {
      if (err.status === 403 && mode === 'signin') {
        setAwaitingEmail(form.identifier.includes('@') ? form.identifier.trim().toLowerCase() : '')
      }
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const resend = async (email) => {
    setNotice('')
    try {
      const data = await api('/auth/resend', { method: 'POST', body: { email } })
      setNotice(data.message)
    } catch (err) {
      setNotice(err.message)
    }
  }

  const tab = (value, label) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === value}
      onClick={() => switchMode(value)}
      className={`flex-1 py-2.5 rounded font-label text-label-lg transition-colors duration-state-change ${
        mode === value ? 'bg-primary text-on-primary' : 'text-on-surface hover:bg-surface-container'
      }`}
    >
      {label}
    </button>
  )

  return (
    <div className="min-h-screen bg-surface-container-low text-on-surface font-body flex flex-col">
      <SiteHeader />
      <main className="flex-1 py-section-sm">
        <div className="max-w-md mx-auto px-6 flex flex-col gap-gutter-lg">
          {awaitingEmail ? (
            <div className="rounded-lg bg-surface p-gutter-xl flex flex-col gap-gutter-md" role="status">
              <h1 className="font-headline text-headline-md text-on-surface">Check your email</h1>
              <p className="font-body text-body-md text-on-surface-variant">
                We sent a confirmation link to <span className="text-on-surface">{awaitingEmail}</span>. Open it to activate your account, then sign in.
              </p>
              <p className="font-body text-body-sm text-on-surface-variant">The link works for 24 hours. Check your spam folder if you do not see it.</p>
              {notice && <p className="font-body text-body-sm text-on-surface">{notice}</p>}
              <div className="flex flex-wrap gap-gutter-sm">
                <button type="button" onClick={() => resend(awaitingEmail)} className="px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg">
                  Send the link again
                </button>
                <button type="button" onClick={() => switchMode('signin')} className="px-5 py-2.5 rounded bg-surface text-primary border border-outline-variant font-label text-label-lg hover:bg-surface-container-low">
                  Back to sign in
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-gutter-xs">
                <h1 className="font-headline text-headline-lg text-on-surface">{mode === 'signin' ? 'Welcome back' : 'Create your account'}</h1>
                <p className="font-body text-body-md text-on-surface-variant">
                  {mode === 'signin'
                    ? 'Sign in with your email or phone number to see your orders.'
                    : 'Your phone number and email are used to sign in and track orders. We will email you a link to confirm your address.'}
                </p>
              </div>

              <div className="rounded-lg bg-surface p-gutter-xl flex flex-col gap-gutter-lg">
                <div role="tablist" aria-label="Sign in or create account" className="flex gap-1 p-1 rounded bg-surface-container-low">
                  {tab('signin', 'Sign in')}
                  {tab('register', 'Create account')}
                </div>

                <GoogleSignIn onSuccess={handleGoogle} onError={handleGoogleError} />

                <div className="flex items-center gap-gutter-md">
                  <span className="flex-1 h-px bg-outline-variant" />
                  <span className="font-label text-label-sm text-on-surface-variant">or</span>
                  <span className="flex-1 h-px bg-outline-variant" />
                </div>

                <form onSubmit={submit} noValidate className="flex flex-col gap-gutter-md">
                  {mode === 'signin' ? (
                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-md text-on-surface">Email or phone number</span>
                      <input type="text" value={form.identifier} onChange={set('identifier')} autoComplete="username" className={fieldClass} aria-invalid={!!errors.identifier} />
                      {errors.identifier && <span className="font-body text-body-sm text-error">{errors.identifier}</span>}
                    </label>
                  ) : (
                    <>
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-md text-on-surface">Full name</span>
                        <input type="text" value={form.name} onChange={set('name')} autoComplete="name" className={fieldClass} aria-invalid={!!errors.name} />
                        {errors.name && <span className="font-body text-body-sm text-error">{errors.name}</span>}
                      </label>
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-md text-on-surface">Email address</span>
                        <input type="email" value={form.email} onChange={set('email')} autoComplete="email" className={fieldClass} aria-invalid={!!errors.email} />
                        {errors.email && <span className="font-body text-body-sm text-error">{errors.email}</span>}
                      </label>
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-md text-on-surface">Phone number</span>
                        <input type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" className={fieldClass} aria-invalid={!!errors.phone} />
                        {errors.phone && <span className="font-body text-body-sm text-error">{errors.phone}</span>}
                      </label>
                    </>
                  )}

                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-on-surface">Password{mode === 'register' ? ' (10 characters or more)' : ''}</span>
                    <input
                      type="password"
                      value={form.password}
                      onChange={set('password')}
                      autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                      className={fieldClass}
                      aria-invalid={!!errors.password}
                    />
                    {errors.password && <span className="font-body text-body-sm text-error">{errors.password}</span>}
                    {mode === 'signin' && (
                      <Link to="/forgot-password" className="font-label text-label-sm text-primary hover:underline w-fit">Forgot your password?</Link>
                    )}
                  </label>

                  {mode === 'register' && (
                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-md text-on-surface">Confirm password</span>
                      <input type="password" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" className={fieldClass} aria-invalid={!!errors.confirm} />
                      {errors.confirm && <span className="font-body text-body-sm text-error">{errors.confirm}</span>}
                    </label>
                  )}

                  {formError && <p role="alert" className="font-body text-body-sm text-error">{formError}</p>}
                  {notice && <p role="status" className="font-body text-body-sm text-on-surface">{notice}</p>}

                  <button type="submit" disabled={busy} className="py-3 rounded bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60 font-label text-label-lg transition-colors duration-state-change">
                    {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}
                  </button>

                  {mode === 'signin' && formError.includes('Confirm your email') && form.identifier.includes('@') && (
                    <button type="button" onClick={() => resend(form.identifier.trim())} className="font-label text-label-md text-accent underline underline-offset-4 w-fit">
                      Send me a new confirmation link
                    </button>
                  )}
                </form>
              </div>
            </>
          )}

          <p className="font-body text-body-sm text-on-surface-variant">
            Need help? Chat with us on WhatsApp at {store.phones[0]}.
          </p>
        </div>
      </main>
    </div>
  )
}
