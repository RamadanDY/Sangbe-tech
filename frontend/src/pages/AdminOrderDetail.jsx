import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import AdminLayout, { fieldClass, orderStatuses } from '../components/AdminLayout.jsx'
import Spinner from '../components/Spinner.jsx'
import { useStore } from '../context/StoreContext.jsx'
import { formatGhs } from '../data/products.js'

const dateFormat = new Intl.DateTimeFormat('en-GH', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export default function AdminOrderDetail() {
  const { id } = useParams()
  const { orders, refreshOrders, updateOrderStatus } = useStore()
  const [loaded, setLoaded] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    refreshOrders()
      .catch((err) => setNotice(err.message))
      .finally(() => setLoaded(true))
  }, [refreshOrders])

  const order = orders.find((o) => o.id === id)
  const delivery = order?.customer.fulfilment === 'delivery'

  return (
    <AdminLayout
      title="Order details"
      actions={<Link to="/admin/orders" className="font-label text-label-lg text-primary hover:underline">← All orders</Link>}
    >
      {notice && <p role="alert" className="font-body text-body-sm text-error">{notice}</p>}

      {!loaded ? (
        <Spinner label="Loading order" />
      ) : !order ? (
        <div className="rounded-lg bg-surface p-gutter-lg flex flex-col gap-gutter-sm">
          <p className="font-title text-title-md text-on-surface">Order {id} was not found.</p>
          <Link to="/admin/orders" className="font-label text-label-lg text-primary hover:underline w-fit">Back to orders</Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-[1fr_20rem] gap-gutter-lg items-start">
          <div className="flex flex-col gap-gutter-lg">
            <section aria-labelledby="order-customer" className="rounded-lg bg-surface p-gutter-lg flex flex-col gap-gutter-md">
              <h2 id="order-customer" className="font-title text-title-lg text-on-surface">Customer</h2>
              <dl className="grid sm:grid-cols-2 gap-gutter-md font-body text-body-md">
                <div>
                  <dt className="font-label text-label-md text-on-surface-variant">Name</dt>
                  <dd className="text-on-surface">{order.customer.name}</dd>
                </div>
                <div>
                  <dt className="font-label text-label-md text-on-surface-variant">Phone</dt>
                  <dd className="font-mono text-on-surface">{order.customer.phone}</dd>
                </div>
                <div>
                  <dt className="font-label text-label-md text-on-surface-variant">How they get it</dt>
                  <dd className="text-on-surface">{delivery ? 'Delivery' : 'Pickup in store'}</dd>
                </div>
                <div>
                  <dt className="font-label text-label-md text-on-surface-variant">Payment</dt>
                  <dd className="text-on-surface">
                    {order.customer.payment === 'cash' ? 'Cash' : order.customer.payment === 'paystack' ? 'Paystack' : 'Mobile money'}
                    {order.paymentStatus === 'paid' && <span className="ml-2 inline-block px-2 py-0.5 rounded bg-success text-on-success font-label text-label-sm">Paid</span>}
                    {order.paymentStatus === 'unpaid' && order.customer.payment !== 'cash' && <span className="ml-2 inline-block px-2 py-0.5 rounded bg-outline-variant text-on-surface-variant font-label text-label-sm">Unpaid</span>}
                  </dd>
                </div>
                {delivery && (
                  <>
                    <div>
                      <dt className="font-label text-label-md text-on-surface-variant">Delivery area</dt>
                      <dd className="text-on-surface">{order.customer.zone || 'Not given'}</dd>
                    </div>
                    <div>
                      <dt className="font-label text-label-md text-on-surface-variant">Address</dt>
                      <dd className="text-on-surface">{order.customer.address || 'Not given'}</dd>
                    </div>
                  </>
                )}
              </dl>
            </section>

            <section aria-labelledby="order-items" className="rounded-lg bg-surface p-gutter-lg flex flex-col gap-gutter-md">
              <h2 id="order-items" className="font-title text-title-lg text-on-surface">Items</h2>
              <table className="w-full text-left font-body text-body-md">
                <thead>
                  <tr className="font-label text-label-md text-on-surface-variant">
                    <th scope="col" className="py-2 pr-4 font-normal">Product</th>
                    <th scope="col" className="py-2 pr-4 font-normal text-right">Price</th>
                    <th scope="col" className="py-2 pr-4 font-normal text-right">Qty</th>
                    <th scope="col" className="py-2 font-normal text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {order.lines.map((l) => (
                    <tr key={l.slug} className="border-t border-surface-container">
                      <td className="py-2.5 pr-4 text-on-surface">{l.name}</td>
                      <td className="py-2.5 pr-4 font-mono text-mono-md text-right">{formatGhs(l.price)}</td>
                      <td className="py-2.5 pr-4 text-right">{l.qty}</td>
                      <td className="py-2.5 font-mono text-mono-md text-right">{formatGhs(l.price * l.qty)}</td>
                    </tr>
                  ))}
                  {delivery && (
                    <tr className="border-t border-surface-container">
                      <td className="py-2.5 pr-4 text-on-surface" colSpan={3}>Delivery fee</td>
                      <td className="py-2.5 font-mono text-mono-md text-right">
                        {order.deliveryFee != null ? formatGhs(order.deliveryFee) : 'On WhatsApp'}
                      </td>
                    </tr>
                  )}
                  <tr className="border-t border-outline-variant">
                    <td className="py-3 pr-4 font-title text-title-md text-on-surface" colSpan={3}>Total</td>
                    <td className="py-3 font-mono text-title-md text-on-surface text-right">{formatGhs(order.total)}</td>
                  </tr>
                </tbody>
              </table>
            </section>
          </div>

          <aside aria-label="Order status" className="rounded-lg bg-surface p-gutter-lg flex flex-col gap-gutter-md">
            <div>
              <p className="font-mono text-title-md text-on-surface break-all">{order.id}</p>
              <p className="font-body text-body-sm text-on-surface-variant">{dateFormat.format(new Date(order.createdAt))}</p>
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">Status</span>
              <select
                value={order.status}
                onChange={(e) => {
                  setNotice('')
                  updateOrderStatus(order.id, e.target.value).catch((err) => setNotice(err.message))
                }}
                className={fieldClass}
              >
                {orderStatuses.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
          </aside>
        </div>
      )}
    </AdminLayout>
  )
}
