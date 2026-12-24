import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { api } from '../lib/api.js'
import ZonePicker from '../components/ZonePicker.jsx'
import { useStore } from '../context/StoreContext.jsx'
import { formatGhs, store } from '../data/products.js'
import { loadCustomer, saveCustomer, whatsappOrderUrl } from '../lib/customer.js'

const fieldClass =
  'rounded border border-outline-variant bg-surface px-4 py-2.5 font-body text-body-md text-on-surface placeholder:text-outline-text focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none'

const paymentOptions = [
  ['paystack', 'Mobile money', 'MTN, Vodafone or AirtelTigo. Secure Paystack checkout.'],
  ['cash', 'Cash on pickup or delivery', 'Pay when you collect or receive the order.'],
]

const PAYSTACK_PUBLIC_KEY = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY ?? ''

function openPaystack({ email, amountPesewa, metadata }) {
  return new Promise((resolve, reject) => {
    if (!window.PaystackPop || !PAYSTACK_PUBLIC_KEY) {
      reject(new Error('Online payment is not available right now. Please pick cash.'))
      return
    }
    const popup = new window.PaystackPop()
    popup.newTransaction({
      key: PAYSTACK_PUBLIC_KEY,
      email,
      amount: amountPesewa,
      currency: 'GHS',
      channels: ['mobile_money'],
      metadata,
      onSuccess: (txn) => resolve(txn.reference),
      onCancel: () => reject(new Error('Payment was cancelled. You have not been charged.')),
      onError: (err) => reject(new Error(err?.message || 'Payment failed. Please try again.')),
    })
  })
}

export default function Checkout() {
  const { lines, subtotal, clear } = useCart()
  const { customer } = useAuth()
  const [zones, setZones] = useState([])

  useEffect(() => {
    api('/delivery-zones')
      .then((data) => setZones(data.zones))
      .catch(() => setZones([]))
  }, [])
  const { placeOrder } = useStore()
  const [form, setForm] = useState(() => {
    const saved = loadCustomer()
    return {
      name: saved.name ?? customer?.name ?? '',
      phone: saved.phone ?? customer?.phone ?? '',
      fulfilment: saved.fulfilment ?? 'pickup',
      address: saved.address ?? '',
      zone: saved.zone ?? '',
      payment: 'paystack',
    }
  })
  const [errors, setErrors] = useState({})
  const [placed, setPlaced] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState('')

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const validate = () => {
    const next = {}
    if (!form.name.trim()) next.name = 'Enter your full name.'
    if (form.phone.replace(/\D/g, '').length < 9) next.phone = 'Enter a phone number with at least 9 digits.'
    if (form.fulfilment === 'delivery' && !form.zone) next.zone = 'Search and choose your delivery area.'
    if (form.fulfilment === 'delivery' && !form.address.trim()) next.address = 'Enter a delivery address.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const submit = async (e) => {
    e.preventDefault()
    if (lines.length === 0 || !validate()) return
    setSubmitting(true)
    setServerError('')
    try {
      const area = form.fulfilment === 'delivery' ? zones.find((z) => z.name === form.zone) : null
      const total = subtotal + (area?.fee ?? 0)
      const customerDetails = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        fulfilment: form.fulfilment,
        address: form.fulfilment === 'delivery' ? form.address.trim() : '',
        zone: form.fulfilment === 'delivery' ? form.zone : '',
        payment: form.payment,
      }

      let paystackReference
      if (form.payment === 'paystack') {
        if (!customer?.email) throw new Error('Please sign in to pay online.')
        paystackReference = await openPaystack({
          email: customer.email,
          amountPesewa: total * 100,
          metadata: { customer_name: customerDetails.name, phone: customerDetails.phone },
        })
      }

      const order = await placeOrder({ customer: customerDetails, lines, paystackReference })
      saveCustomer({ name: form.name.trim(), phone: form.phone.trim(), fulfilment: form.fulfilment, address: form.address.trim(), zone: form.zone })
      clear()
      setPlaced(order)
    } catch (err) {
      setServerError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const shell = (content) => (
    <div className="bg-surface-container-low text-on-surface font-body antialiased min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 py-section-sm">
        <div className="max-w-7xl mx-auto px-6 flex flex-col gap-gutter-lg">{content}</div>
      </main>
    </div>
  )

  if (placed) {
    return shell(
      <section className="max-w-2xl rounded-lg bg-surface p-gutter-xl flex flex-col gap-gutter-md" role="status">
        <h1 className="font-headline text-headline-md text-on-surface">Thank you, {placed.customer.name.split(' ')[0]}.</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Your order <span className="font-mono text-on-surface">{placed.id}</span> is in.
          {placed.paymentStatus === 'paid'
            ? ' Payment received — we will confirm the delivery details on WhatsApp.'
            : ` We will confirm it on WhatsApp at ${placed.customer.phone} before you pay or collect.`}
        </p>
        <p className="font-body text-body-md text-on-surface-variant">
          {placed.customer.fulfilment === 'pickup'
            ? `Pick up at ${store.location}.`
            : placed.deliveryFee != null
              ? `We will deliver to ${placed.customer.address}. Delivery fee: GH₵ ${placed.deliveryFee.toLocaleString('en-US')}.`
              : `We will deliver to ${placed.customer.address}. Delivery fee is confirmed on WhatsApp.`}
        </p>
        <a href={whatsappOrderUrl(placed)} target="_blank" rel="noopener noreferrer" className="w-fit px-6 py-3 rounded bg-success text-on-success font-label text-label-lg hover:opacity-90">
          Send order on WhatsApp
        </a>
        <Link to="/shop" className="w-fit px-6 py-3 rounded bg-surface text-primary border border-outline-variant font-label text-label-lg hover:bg-surface-container-low">
          Continue shopping
        </Link>
      </section>,
    )
  }

  if (lines.length === 0) {
    return shell(
      <section className="max-w-2xl rounded-lg bg-surface p-gutter-xl flex flex-col gap-gutter-md">
        <h1 className="font-headline text-headline-md text-on-surface">Checkout</h1>
        <p className="font-body text-body-md text-on-surface-variant">Your cart is empty, so there is nothing to check out yet.</p>
        <Link to="/shop" className="w-fit px-6 py-3 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover">
          Shop now
        </Link>
      </section>,
    )
  }

  return shell(
    <>
      <h1 className="font-headline text-headline-lg text-on-surface">Checkout</h1>

      <form onSubmit={submit} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
          <section className="rounded-lg bg-surface p-6 flex flex-col gap-gutter-md">
            <h2 className="font-title text-title-lg text-on-surface">1. Your details</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">Full name</span>
                <input type="text" value={form.name} onChange={update('name')} autoComplete="name" className={fieldClass} aria-invalid={!!errors.name} />
                {errors.name && <span className="font-body text-body-sm text-error">{errors.name}</span>}
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">Phone number</span>
                <input type="tel" value={form.phone} onChange={update('phone')} autoComplete="tel" className={fieldClass} aria-invalid={!!errors.phone} />
                {errors.phone && <span className="font-body text-body-sm text-error">{errors.phone}</span>}
              </label>
            </div>
          </section>

          <section className="rounded-lg bg-surface p-6 flex flex-col gap-gutter-md">
            <h2 className="font-title text-title-lg text-on-surface">2. Pickup or delivery</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              {[
                ['pickup', 'Pick up in store', store.location],
                ['delivery', 'Delivery', 'Fee confirmed on WhatsApp'],
              ].map(([value, label, note]) => (
                <label key={value} className={`rounded-lg p-4 flex flex-col gap-1 cursor-pointer border-2 ${form.fulfilment === value ? 'border-primary bg-primary-container' : 'border-outline-variant bg-surface'}`}>
                  <span className="flex items-center gap-gutter-sm">
                    <input type="radio" name="fulfilment" value={value} checked={form.fulfilment === value} onChange={update('fulfilment')} className="text-primary focus:ring-primary" />
                    <span className="font-label text-label-lg text-on-surface">{label}</span>
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant pl-6">{note}</span>
                </label>
              ))}
            </div>
            {form.fulfilment === 'delivery' && (
              <>
                <ZonePicker zones={zones} value={form.zone} onChange={(zone) => setForm((f) => ({ ...f, zone }))} invalid={!!errors.zone} />
                {errors.zone && <span className="font-body text-body-sm text-error">{errors.zone}</span>}
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">Delivery address</span>
                <input type="text" value={form.address} onChange={update('address')} className={fieldClass} aria-invalid={!!errors.address} />
                {errors.address && <span className="font-body text-body-sm text-error">{errors.address}</span>}
              </label>
              </>
            )}
          </section>

          <section className="rounded-lg bg-surface p-6 flex flex-col gap-gutter-md">
            <h2 className="font-title text-title-lg text-on-surface">3. Payment</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              {paymentOptions.map(([value, label, note]) => (
                <label key={value} className={`rounded-lg p-4 flex flex-col gap-1 cursor-pointer border-2 ${form.payment === value ? 'border-primary bg-primary-container' : 'border-outline-variant bg-surface'}`}>
                  <span className="flex items-center gap-gutter-sm">
                    <input type="radio" name="payment" value={value} checked={form.payment === value} onChange={update('payment')} className="text-primary focus:ring-primary" />
                    <span className="font-label text-label-lg text-on-surface">{label}</span>
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant pl-6">{note}</span>
                </label>
              ))}
            </div>
          </section>
        </div>

        <aside className="lg:col-span-4 rounded-lg bg-surface p-6 flex flex-col gap-gutter-md lg:sticky lg:top-28">
          <h2 className="font-title text-title-lg text-on-surface">Order summary</h2>
          <ul className="flex flex-col gap-gutter-sm">
            {lines.map((l) => (
              <li key={l.slug} className="flex items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <img src={l.product.image} alt="" className="w-12 h-12 rounded object-contain bg-white shrink-0" />
                  <div className="min-w-0">
                    <p className="font-label text-label-md text-on-surface truncate">{l.product.shortName}</p>
                    <p className="font-body text-body-sm text-on-surface-variant">Qty: {l.qty}</p>
                  </div>
                </div>
                <span className="font-mono text-mono-md text-on-surface tabular-nums shrink-0">{formatGhs(l.qty * l.product.price)}</span>
              </li>
            ))}
          </ul>
          {(() => {
            const area = form.fulfilment === 'delivery' ? zones.find((z) => z.name === form.zone) : null
            return (
              <>
                {area && (
                  <div className="flex items-center justify-between font-body text-body-md">
                    <span className="text-on-surface-variant">Delivery to {area.name}</span>
                    <span className="font-mono text-mono-md tabular-nums">{area.fee == null ? 'On WhatsApp' : formatGhs(area.fee)}</span>
                  </div>
                )}
                <div className="pt-3 border-t border-outline-variant flex items-center justify-between">
                  <span className="font-title text-title-lg text-on-surface">Total</span>
                  <span className="font-mono text-headline-sm text-primary tabular-nums">{formatGhs(subtotal + (area?.fee ?? 0))}</span>
                </div>
              </>
            )
          })()}
          {serverError && <p role="alert" className="font-body text-body-sm text-error">{serverError}</p>}
          <button type="submit" disabled={submitting} className="w-full py-3.5 px-6 rounded bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60 font-label text-label-lg transition-colors duration-state-change">
            {submitting
              ? (form.payment === 'paystack' ? 'Opening mobile money…' : 'Placing order…')
              : (form.payment === 'paystack' ? `Pay ${formatGhs(subtotal + ((form.fulfilment === 'delivery' ? zones.find((z) => z.name === form.zone)?.fee : 0) ?? 0))} with mobile money` : 'Place order')}
          </button>
        </aside>
      </form>
    </>,
  )
}
