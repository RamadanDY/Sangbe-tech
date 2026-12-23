import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader.jsx'
import Spinner from '../components/Spinner.jsx'
import RequireCustomer from '../components/RequireCustomer.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { api } from '../lib/api.js'
import { formatGhs } from '../data/products.js'

const statusNote = {
  Pending: 'Waiting for confirmation on WhatsApp.',
  Confirmed: 'Confirmed. We will tell you when it is ready.',
  Ready: 'Ready to collect, or on its way to you.',
  Completed: 'Complete. Thank you for shopping with us.',
  Cancelled: 'Cancelled.',
}

const dateFormat = new Intl.DateTimeFormat('en-GH', { day: 'numeric', month: 'short', year: 'numeric' })

function AccountContent() {
  const { customer, signOut } = useAuth()
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api('/account/orders', { customer: true })
      .then((data) => setOrders(data.orders))
      .catch((err) => setError(err.message))
  }, [])

  return (
    <div className="min-h-screen bg-surface-container-low text-on-surface font-body flex flex-col">
      <SiteHeader />
      <main className="flex-1 py-section-sm">
        <div className="max-w-3xl mx-auto px-6 flex flex-col gap-gutter-lg">
          <div className="flex flex-wrap items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h1 className="font-headline text-headline-lg text-on-surface">Your account</h1>
              <p className="font-body text-body-md text-on-surface-variant">{customer?.name} · {customer?.email} · {customer?.phone}</p>
            </div>
            <button type="button" onClick={signOut} className="px-5 py-2.5 rounded bg-surface text-primary border border-outline-variant font-label text-label-lg hover:bg-surface-container-low">
              Sign out
            </button>
          </div>

          <section className="rounded-lg bg-surface p-gutter-xl flex flex-col gap-gutter-md">
            <h2 className="font-title text-title-lg text-on-surface">Your orders</h2>
            {error && <p role="alert" className="font-body text-body-md text-error">{error}</p>}
            {!orders && !error && <Spinner label="Loading your orders" />}
            {orders && orders.length === 0 && (
              <p className="font-body text-body-md text-on-surface-variant">
                No orders yet. <Link to="/shop" className="text-accent underline underline-offset-4">Browse the shop</Link>.
              </p>
            )}
            {orders?.map((o) => (
              <article key={o.id} className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-surface-container first:border-t-0">
                <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                  <span className="font-mono text-mono-md text-on-surface">{o.id}</span>
                  <span className="px-3 py-1 rounded bg-primary-container text-on-primary-container font-label text-label-md">{o.status}</span>
                </div>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {dateFormat.format(new Date(o.createdAt))} · {statusNote[o.status]}
                </p>
                <ul className="font-body text-body-md text-on-surface">
                  {o.lines.map((l) => (
                    <li key={l.slug}>{l.qty} × {l.name}</li>
                  ))}
                </ul>
                <p className="font-mono text-mono-md text-on-surface tabular-nums">Total {formatGhs(o.total)}</p>
              </article>
            ))}
          </section>
        </div>
      </main>
    </div>
  )
}

export default function AccountPage() {
  return (
    <RequireCustomer>
      <AccountContent />
    </RequireCustomer>
  )
}
