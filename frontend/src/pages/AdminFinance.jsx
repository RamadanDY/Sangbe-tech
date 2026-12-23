import { useEffect, useMemo, useState } from 'react'
import AdminLayout, { fieldClass } from '../components/AdminLayout.jsx'
import { useStore } from '../context/StoreContext.jsx'
import { formatGhs } from '../data/products.js'
import { api } from '../lib/api.js'
import { productMatches } from '../lib/search.js'

const dateFormat = new Intl.DateTimeFormat('en-GH', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const paymentLabel = { cash: 'Cash', 'mobile-money': 'Mobile money' }
const emptySummary = { today: 0, week: 0, month: 0, allTime: 0, walkIn: 0, online: 0, count: 0 }

export default function AdminFinance() {
  const { products, refreshProducts } = useStore()
  const [sales, setSales] = useState([])
  const [summary, setSummary] = useState(emptySummary)
  const [loaded, setLoaded] = useState(false)
  const [notice, setNotice] = useState({ type: '', text: '' })
  const [saving, setSaving] = useState(false)
  const [collectedPeriod, setCollectedPeriod] = useState('today')

  const [customerName, setCustomerName] = useState('')
  const [payment, setPayment] = useState('cash')
  const [amountReceived, setAmountReceived] = useState('')
  const [note, setNote] = useState('')
  const [slug, setSlug] = useState('')
  const [productSearch, setProductSearch] = useState('')
  const [qty, setQty] = useState(1)
  const [items, setItems] = useState([])

  const loadSales = async () => {
    const data = await api('/admin/sales', { admin: true })
    setSales(data.sales)
    setSummary(data.summary)
  }

  useEffect(() => {
    loadSales()
      .catch((err) => setNotice({ type: 'error', text: err.message }))
      .finally(() => setLoaded(true))
  }, [])

  const byslug = useMemo(() => new Map(products.map((p) => [p.slug, p])), [products])
  const available = products.filter((p) => p.stock > 0)
  const matching = available.filter((p) => productMatches(p, productSearch))
  const itemsTotal = items.reduce((sum, i) => sum + (byslug.get(i.slug)?.price ?? 0) * i.qty, 0)

  const addItem = () => {
    const product = byslug.get(slug)
    if (!product) return setNotice({ type: 'error', text: 'Choose a product first.' })
    const wanted = Math.max(1, Number(qty) || 1)
    const already = items.find((i) => i.slug === slug)?.qty ?? 0
    if (already + wanted > product.stock) {
      return setNotice({ type: 'error', text: `Only ${product.stock} of ${product.shortName || product.name} in stock.` })
    }
    setItems((prev) => {
      const existing = prev.find((i) => i.slug === slug)
      return existing
        ? prev.map((i) => (i.slug === slug ? { ...i, qty: i.qty + wanted } : i))
        : [...prev, { slug, qty: wanted }]
    })
    setSlug('')
    setQty(1)
    setNotice({ type: '', text: '' })
  }

  const received = Number(amountReceived)
  const cashShort = payment === 'cash' && (amountReceived === '' || received < itemsTotal)
  const change = payment === 'cash' && amountReceived !== '' ? received - itemsTotal : 0

  const removeItem = (target) => setItems((prev) => prev.filter((i) => i.slug !== target))

  const recordSale = async (e) => {
    e.preventDefault()
    if (items.length === 0) return setNotice({ type: 'error', text: 'Add at least one product to the sale.' })
    setSaving(true)
    setNotice({ type: '', text: '' })
    try {
      const data = await api('/admin/sales', {
        method: 'POST',
        admin: true,
        body: { customerName, payment, note, lines: items, amountReceived: payment === 'cash' ? received : null },
      })
      setItems([])
      setAmountReceived('')
      setCustomerName('')
      setNote('')
      setNotice({ type: 'success', text: `Sale recorded for ${formatGhs(data.sale.total)}.` })
      await Promise.all([loadSales(), refreshProducts()])
    } catch (err) {
      setNotice({ type: 'error', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  const deleteSale = async (sale) => {
    if (!window.confirm(`Delete this sale of ${formatGhs(sale.total)}? Its items go back into stock.`)) return
    try {
      await api(`/admin/sales/${sale.id}`, { method: 'DELETE', admin: true })
      setNotice({ type: 'success', text: 'Sale deleted and stock put back.' })
      await Promise.all([loadSales(), refreshProducts()])
    } catch (err) {
      setNotice({ type: 'error', text: err.message })
    }
  }

  const periodOptions = [
    { value: 'today', label: 'Today' },
    { value: 'week', label: 'This week' },
    { value: 'month', label: 'This month' },
    { value: 'allTime', label: 'All time' },
  ]
  const shown = periodOptions.find((p) => p.value === collectedPeriod) ?? periodOptions[0]

  return (
    <AdminLayout title="Finance">
      <section aria-labelledby="money-collected" className="flex flex-col gap-gutter-sm">
        <div>
          <h2 id="money-collected" className="font-title text-title-lg text-on-surface">Money collected</h2>
          <p className="font-body text-body-sm text-on-surface-variant">Walk-in sales, plus online orders marked Completed.</p>
        </div>
        <div role="group" aria-label="Choose period" className="flex flex-wrap gap-gutter-sm">
          {periodOptions.map((p) => (
            <button
              key={p.value}
              type="button"
              aria-pressed={collectedPeriod === p.value}
              onClick={() => setCollectedPeriod(p.value)}
              className={`px-4 py-2 rounded font-label text-label-lg transition-colors duration-state-change ${
                collectedPeriod === p.value ? 'bg-primary text-on-primary' : 'bg-surface text-on-surface border border-outline-variant hover:bg-surface-container-low'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="rounded-lg bg-surface p-gutter-md flex flex-col gap-1 w-full sm:w-72">
          <span className="font-label text-label-md text-on-surface-variant">{shown.label}</span>
          <span className="font-mono text-title-md text-on-surface" aria-live="polite">{formatGhs(summary[shown.value])}</span>
        </div>
      </section>

      <form onSubmit={recordSale} className="rounded-lg bg-surface p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-lg text-on-surface">Record a walk-in sale</h2>

        <div className="grid sm:grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Customer name (optional)</span>
            <input type="text" value={customerName} onChange={(e) => setCustomerName(e.target.value)} autoComplete="off" className={fieldClass} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Payment</span>
            <select value={payment} onChange={(e) => setPayment(e.target.value)} className={fieldClass}>
              <option value="cash">Cash</option>
              <option value="mobile-money">Mobile money</option>
            </select>
          </label>
        </div>

        {payment === 'cash' && (
          <div className="grid sm:grid-cols-2 gap-gutter-md items-end">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">Amount received (GH₵)</span>
              <input
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={amountReceived}
                onChange={(e) => setAmountReceived(e.target.value)}
                className={`${fieldClass} font-mono`}
              />
            </label>
            <p className="font-body text-body-md text-on-surface" aria-live="polite">
              {amountReceived === '' ? (
                <span className="text-on-surface-variant">Enter the cash given to see the change.</span>
              ) : cashShort ? (
                <span className="text-error">Still needed: <span className="font-mono">{formatGhs(itemsTotal - received)}</span></span>
              ) : (
                <>Change to give: <span className="font-mono text-title-md">{formatGhs(change)}</span></>
              )}
            </p>
          </div>
        )}

        <div className="grid sm:grid-cols-[1fr_6rem_auto] gap-gutter-sm items-end">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="sale-product-search" className="font-label text-label-md text-on-surface">Product</label>
            <input
              id="sale-product-search"
              type="search"
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              placeholder="Search products"
              autoComplete="off"
              className={fieldClass}
            />
            <select
              aria-label="Choose a product"
              size={Math.min(6, Math.max(2, matching.length))}
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className={`${fieldClass} font-body`}
            >
              {matching.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.name} · {formatGhs(p.price)} · {p.stock} in stock
                </option>
              ))}
            </select>
            {matching.length === 0 && (
              <span className="font-body text-body-sm text-on-surface-variant">No products match. Try another word.</span>
            )}
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Quantity</span>
            <input type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} className={fieldClass} />
          </label>
          <button
            type="button"
            onClick={addItem}
            className="px-5 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors duration-state-change"
          >
            Add item
          </button>
        </div>

        {items.length > 0 && (
          <ul className="flex flex-col divide-y divide-outline-variant border-y border-outline-variant">
            {items.map((i) => {
              const p = byslug.get(i.slug)
              return (
                <li key={i.slug} className="flex items-center justify-between gap-gutter-sm py-2.5">
                  <span className="font-body text-body-md text-on-surface">
                    {p?.name ?? i.slug} × {i.qty}
                  </span>
                  <span className="flex items-center gap-gutter-md">
                    <span className="font-mono text-mono-md text-on-surface">{formatGhs((p?.price ?? 0) * i.qty)}</span>
                    <button type="button" onClick={() => removeItem(i.slug)} className="font-label text-label-md text-error hover:underline">
                      Remove
                    </button>
                  </span>
                </li>
              )
            })}
          </ul>
        )}

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-on-surface">Note (optional)</span>
          <input type="text" value={note} onChange={(e) => setNote(e.target.value)} className={fieldClass} />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <span className="font-body text-body-md text-on-surface">
            Total <span className="font-mono text-title-md text-on-surface">{formatGhs(itemsTotal)}</span>
          </span>
          <button
            type="submit"
            disabled={saving || items.length === 0 || cashShort}
            className="px-6 py-3 rounded bg-success text-on-success font-label text-label-lg hover:opacity-90 disabled:opacity-50"
          >
            {saving ? 'Recording…' : 'Record sale'}
          </button>
        </div>

        {notice.text && (
          <p role={notice.type === 'error' ? 'alert' : 'status'} className={`font-body text-body-sm ${notice.type === 'error' ? 'text-error' : 'text-on-surface'}`}>
            {notice.text}
          </p>
        )}
      </form>

      <div className="rounded-lg bg-surface p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-lg text-on-surface">Recent sales</h2>
        {!loaded ? (
          <p className="font-body text-body-md text-on-surface-variant py-6">Loading sales…</p>
        ) : sales.length === 0 ? (
          <p className="font-body text-body-md text-on-surface-variant py-6">No walk-in sales recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-body text-body-sm">
              <thead>
                <tr className="border-b border-outline-variant text-on-surface-variant">
                  <th className="py-2 pr-4 font-label text-label-md">Date</th>
                  <th className="py-2 pr-4 font-label text-label-md">Customer</th>
                  <th className="py-2 pr-4 font-label text-label-md">Items</th>
                  <th className="py-2 pr-4 font-label text-label-md">Payment</th>
                  <th className="py-2 pr-4 font-label text-label-md text-right">Total</th>
                  <th className="py-2 font-label text-label-md"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {sales.map((s) => (
                  <tr key={s.id} className="border-b border-outline-variant align-top">
                    <td className="py-3 pr-4 whitespace-nowrap">{dateFormat.format(new Date(s.createdAt))}</td>
                    <td className="py-3 pr-4">{s.customerName || 'Walk-in'}{s.note && <span className="block text-on-surface-variant">{s.note}</span>}</td>
                    <td className="py-3 pr-4">{s.lines.map((l) => `${l.name} × ${l.qty}`).join(', ')}</td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      {paymentLabel[s.payment] ?? s.payment}
                      {s.payment === 'cash' && s.amountReceived != null && (
                        <span className="block text-on-surface-variant">
                          Given {formatGhs(s.amountReceived)}, change {formatGhs(s.amountReceived - s.total)}
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono text-mono-md whitespace-nowrap">{formatGhs(s.total)}</td>
                    <td className="py-3">
                      <button type="button" onClick={() => deleteSale(s)} className="font-label text-label-md text-error hover:underline">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
