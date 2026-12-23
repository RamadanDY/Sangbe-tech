import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminLayout from '../components/AdminLayout.jsx'
import { useStore } from '../context/StoreContext.jsx'
import { formatGhs } from '../data/products.js'

const dateFormat = new Intl.DateTimeFormat('en-GH', { day: 'numeric', month: 'short', year: 'numeric' })

export default function AdminDashboard() {
  const { products, orders, refreshOrders } = useStore()
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    refreshOrders().catch((err) => setLoadError(err.message))
  }, [refreshOrders])

  const outOfStock = products.filter((p) => p.stock === 0)
  const lowStock = products.filter((p) => p.stock > 0 && p.stock <= p.alertAt)
  const pending = orders.filter((o) => o.status === 'Pending')
  const revenue = orders.filter((o) => o.status !== 'Cancelled').reduce((sum, o) => sum + o.total, 0)

  const stats = [
    { label: 'Products', value: products.length, to: '/admin/products' },
    { label: 'Low or out of stock', value: lowStock.length + outOfStock.length, to: '/admin/products' },
    { label: 'Pending orders', value: pending.length, to: '/admin/orders' },
    { label: 'Order value (not cancelled)', value: formatGhs(revenue) },
  ]

  return (
    <AdminLayout title="Dashboard">
      {loadError && <p role="alert" className="font-body text-body-md text-error">{loadError}</p>}
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-gutter-md">
        {stats.map((s) => (
          <div key={s.label} className="rounded-lg bg-surface p-gutter-lg flex flex-col gap-gutter-xs">
            <span className="font-body text-body-sm text-on-surface-variant">{s.label}</span>
            <span className="font-mono text-headline-sm text-on-surface tabular-nums">{s.value}</span>
            {s.to && (
              <Link to={s.to} className="font-label text-label-md text-accent underline underline-offset-4 w-fit">View</Link>
            )}
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-gutter-lg items-start">
        <section className="xl:col-span-2 rounded-lg bg-surface p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-lg text-on-surface">Recent orders</h2>
            <Link to="/admin/orders" className="font-label text-label-md text-accent underline underline-offset-4">All orders</Link>
          </div>
          {orders.length === 0 ? (
            <p className="font-body text-body-md text-on-surface-variant">No orders yet. Orders placed at checkout appear here.</p>
          ) : (
            <ul className="flex flex-col">
              {orders.slice(0, 5).map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-gutter-md py-3 border-t border-surface-container first:border-t-0">
                  <div className="flex flex-col min-w-0">
                    <Link to="/admin/orders" className="font-mono text-mono-md text-on-surface">{o.id}</Link>
                    <span className="font-body text-body-sm text-on-surface-variant truncate">
                      {o.customer.name} · {dateFormat.format(new Date(o.createdAt))}
                    </span>
                  </div>
                  <div className="flex flex-col items-end shrink-0">
                    <span className="font-mono text-mono-md text-on-surface tabular-nums">{formatGhs(o.total)}</span>
                    <span className="font-body text-body-sm text-on-surface-variant">{o.status}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-lg bg-surface p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg text-on-surface">Stock to restock</h2>
          {lowStock.length + outOfStock.length === 0 ? (
            <p className="font-body text-body-md text-on-surface-variant">Every product is above its alert level.</p>
          ) : (
            <ul className="flex flex-col gap-gutter-sm">
              {[...outOfStock, ...lowStock].map((p) => (
                <li key={p.slug} className="flex items-center justify-between gap-gutter-sm">
                  <Link to={`/admin/products/${p.slug}/edit`} className="font-body text-body-md text-on-surface hover:text-accent truncate">{p.shortName}</Link>
                  <span className={`font-label text-label-md shrink-0 ${p.stock === 0 ? 'text-error' : 'text-on-surface-variant'}`}>
                    {p.stock === 0 ? 'Out of stock' : `${p.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AdminLayout>
  )
}
