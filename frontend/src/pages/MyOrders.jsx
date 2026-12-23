import { useState } from 'react'
import { Link } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader.jsx'
import { api } from '../lib/api.js'
import { formatGhs } from '../data/products.js'

const fieldClass =
  'rounded border border-outline-variant bg-surface px-4 py-2.5 font-body text-body-md text-on-surface placeholder:text-outline-text focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none'

const statusNote = {
  Pending: 'We have your order and will confirm it with you on WhatsApp.',
  Confirmed: 'Your order is confirmed. We will tell you when it is ready.',
  Ready: 'Your order is ready to collect or on its way to you.',
  Completed: 'This order is complete. Thank you for shopping with Sangbe Tech.',
  Cancelled: 'This order was cancelled. Contact us on WhatsApp if you have questions.',
}

const dateFormat = new Intl.DateTimeFormat('en-GH', { day: 'numeric', month: 'short', year: 'numeric' })

export default function MyOrders() {
  const [form, setForm] = useState({ id: '', phone: '' })
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    setOrder(null)
    try {
      const params = new URLSearchParams({ id: form.id.trim(), phone: form.phone.trim() })
      const data = await api(`/orders/lookup?${params}`)
      setOrder(data.order)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen bg-surface-container-low text-on-surface font-body flex flex-col">
      <SiteHeader />
      <main className="flex-1 py-section-sm">
        <div className="max-w-3xl mx-auto px-6 flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-on-surface">Track your order</h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Enter the order number from your confirmation and the phone number you ordered with.
            </p>
          </div>

          <form onSubmit={submit} noValidate className="rounded-lg bg-surface p-gutter-xl grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-gutter-md items-end">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">Order number</span>
              <input type="text" required value={form.id} onChange={(e) => setForm({ ...form, id: e.target.value })} className={`${fieldClass} font-mono uppercase`} />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">Phone number</span>
              <input type="tel" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} autoComplete="tel" className={fieldClass} />
            </label>
            <button type="submit" disabled={busy} className="px-6 py-3 rounded bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60 font-label text-label-lg">
              {busy ? 'Finding…' : 'Find order'}
            </button>
          </form>

          {error && <p role="alert" className="font-body text-body-md text-error">{error}</p>}

          {order && (
            <section className="rounded-lg bg-surface p-gutter-xl flex flex-col gap-gutter-md" aria-label="Order details">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <p className="font-mono text-mono-md text-on-surface">{order.id}</p>
                <span className="px-3 py-1 rounded bg-primary-container text-on-primary-container font-label text-label-md">{order.status}</span>
              </div>
              <p className="font-body text-body-md text-on-surface-variant">{statusNote[order.status]}</p>
              <p className="font-body text-body-sm text-on-surface-variant">
                Placed {dateFormat.format(new Date(order.createdAt))} · {order.fulfilment === 'delivery' ? 'Delivery' : 'Pickup in store'}
              </p>
              <ul className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-surface-container">
                {order.lines.map((l) => (
                  <li key={l.slug} className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-body text-body-md text-on-surface">{l.qty} × {l.name}</span>
                    <span className="font-mono text-mono-md tabular-nums">{formatGhs(l.price * l.qty)}</span>
                  </li>
                ))}
              </ul>
              <div className="flex items-center justify-between pt-gutter-sm border-t border-surface-container">
                <span className="font-title text-title-lg text-on-surface">Total</span>
                <span className="font-mono text-headline-sm text-primary tabular-nums">{formatGhs(order.total)}</span>
              </div>
            </section>
          )}

          <Link to="/shop" className="w-fit font-label text-label-lg text-accent underline underline-offset-4">Continue shopping</Link>
        </div>
      </main>
    </div>
  )
}
