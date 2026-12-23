import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader.jsx'
import { api } from '../lib/api.js'

// Opened from the link in the confirmation email.
export default function VerifyEmail() {
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const [state, setState] = useState({ phase: 'working', message: '' })

  useEffect(() => {
    let alive = true
    api('/auth/verify', { method: 'POST', body: { token } })
      .then((data) => alive && setState({ phase: 'done', message: `${data.email} is confirmed. You can sign in now.` }))
      .catch((err) => alive && setState({ phase: 'failed', message: err.message }))
    return () => {
      alive = false
    }
  }, [token])

  return (
    <div className="min-h-screen bg-surface-container-low text-on-surface font-body flex flex-col">
      <SiteHeader />
      <main className="flex-1 py-section-sm">
        <div className="max-w-md mx-auto px-6">
          <div className="rounded-lg bg-surface p-gutter-xl flex flex-col gap-gutter-md" role="status">
            <h1 className="font-headline text-headline-md text-on-surface">
              {state.phase === 'working' ? 'Confirming your email…' : state.phase === 'done' ? 'Email confirmed' : 'Link not valid'}
            </h1>
            {state.phase !== 'working' && <p className="font-body text-body-md text-on-surface-variant">{state.message}</p>}
            {state.phase === 'done' && (
              <Link to="/login" className="w-fit px-6 py-3 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover">Sign in</Link>
            )}
            {state.phase === 'failed' && (
              <Link to="/login" className="w-fit text-accent underline underline-offset-4 font-label text-label-lg">Go to sign in to ask for a new link</Link>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
