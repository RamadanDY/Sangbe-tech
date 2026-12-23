import { useEffect, useMemo, useState } from 'react'
import AdminLayout, { fieldClass, orderStatuses } from '../components/AdminLayout.jsx'
import { Link, useNavigate } from 'react-router-dom'
import { useStore } from '../context/StoreContext.jsx'
import { formatGhs } from '../data/products.js'

const dateFormat = new Intl.DateTimeFormat('en-GH', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export default function AdminOrders() {
  const { orders, updateOrderStatus, refreshOrders } = useStore()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [notice, setNotice] = useState('')
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    refreshOrders()
      .catch((err) => setNotice(err.message))
      .finally(() => setLoaded(true))
  }, [refreshOrders])

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase()
    return orders.filter((o) => {
      const matchesText =
        !term || [o.id, o.customer.name, o.customer.phone].join(' ').toLowerCase().includes(term)
      const matchesStatus = status === 'all' || o.status === status
      return matchesText && matchesStatus
    })
  }, [orders, search, status])

  return (
    <AdminLayout title="Orders">
      <div className="rounded-lg bg-surface p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <input
            type="search"
            aria-label="Search orders"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order number, name or phone"
            className={`${fieldClass} w-full sm:w-80`}
          />
          <select aria-label="Filter by order status" value={status} onChange={(e) => setStatus(e.target.value)} className={fieldClass}>
            <option value="all">All statuses</option>
            {orderStatuses.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <span className="font-body text-body-sm text-on-surface-variant ml-auto">{visible.length} of {orders.length} orders</span>
        </div>

        {notice && <p role="alert" className="font-body text-body-sm text-error">{notice}</p>}
        {!loaded ? (
          <p className="font-body text-body-md text-on-surface-variant py-6">Loading orders…</p>
        ) : orders.length === 0 ? (
          <p className="font-body text-body-md text-on-surface-variant py-6">
            No orders yet. When a customer places an order at checkout, it appears here.
          </p>
        ) : visible.length === 0 ? (
          <p className="font-body text-body-md text-on-surface-variant py-6">No orders match these filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[48rem]">
              <thead>
                <tr className="font-label text-label-md text-on-surface-variant">
                  <th scope="col" className="py-3 pr-4 font-normal">Order</th>
                  <th scope="col" className="py-3 pr-4 font-normal">Customer</th>
                  <th scope="col" className="py-3 pr-4 font-normal">Items</th>
                  <th scope="col" className="py-3 pr-4 font-normal">Total</th>
                  <th scope="col" className="py-3 font-normal">Status</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((o) => (
                  <tr
                    key={o.id}
                    onClick={(e) => {
                      // Clicks on the status dropdown or a link keep their own behaviour.
                      if (e.target.closest('select, button, a, input, label')) return
                      navigate(`/admin/orders/${o.id}`)
                    }}
                    className="border-t border-surface-container align-top cursor-pointer hover:bg-surface-container-low"
                  >
                    <td className="py-3 pr-4">
                      <Link to={`/admin/orders/${o.id}`} className="font-mono text-mono-md text-primary hover:underline break-all">{o.id}</Link>
                      <p className="font-body text-body-sm text-on-surface-variant">{dateFormat.format(new Date(o.createdAt))}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-title text-title-md text-on-surface">{o.customer.name}</p>
                      <p className="font-body text-body-sm text-on-surface-variant">{o.customer.phone}</p>
                      <p className="font-body text-body-sm text-on-surface-variant">
                        {o.customer.fulfilment === 'delivery'
                          ? `Delivery to ${o.customer.zone || 'area not given'}${o.deliveryFee != null ? ` (GH₵ ${o.deliveryFee})` : ' (fee on WhatsApp)'}: ${o.customer.address}`
                          : 'Pickup in store'}
                      </p>
                    </td>
                    <td className="py-3 pr-4">
                      <ul className="font-body text-body-sm text-on-surface">
                        {o.lines.map((l) => (
                          <li key={l.slug}>{l.qty} × {l.name}</li>
                        ))}
                      </ul>
                    </td>
                    <td className="py-3 pr-4 font-mono text-mono-md tabular-nums">{formatGhs(o.total)}</td>
                    <td className="py-3">
                      <label className="flex flex-col gap-1">
                        <span className="sr-only">Status for order {o.id}</span>
                        <select
                          value={o.status}
                          onChange={(e) => {
                            setNotice('')
                            updateOrderStatus(o.id, e.target.value).catch((err) => setNotice(err.message))
                          }}
                          className={`${fieldClass} py-1.5`}
                        >
                          {orderStatuses.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </label>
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
