import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AdminLayout, { fieldClass } from '../components/AdminLayout.jsx'
import { formatGhs } from '../data/products.js'
import { api } from '../lib/api.js'

const periods = [
  { value: 'day', label: 'Daily' },
  { value: 'week', label: 'Weekly' },
  { value: 'month', label: 'Monthly' },
]
const dateLong = new Intl.DateTimeFormat('en-GH', { timeZone: 'Africa/Accra', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const dateShort = new Intl.DateTimeFormat('en-GH', { timeZone: 'Africa/Accra', day: 'numeric', month: 'short' })
const timeOnly = new Intl.DateTimeFormat('en-GH', { timeZone: 'Africa/Accra', hour: '2-digit', minute: '2-digit' })
const paymentLabel = { cash: 'Cash', 'mobile-money': 'Mobile money' }

// Today's date in Ghana time, as YYYY-MM-DD.
const todayKey = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Accra', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())

// Move the chosen date back or forward by one day, week or month.
function shiftDate(key, period, direction) {
  const [y, m, d] = key.split('-').map(Number)
  if (period === 'month') return new Date(Date.UTC(y, m - 1 + direction, 1)).toISOString().slice(0, 10)
  const step = period === 'week' ? 7 : 1
  return new Date(Date.UTC(y, m - 1, d + direction * step)).toISOString().slice(0, 10)
}

function rangeLabel(report) {
  const from = new Date(report.from)
  const last = new Date(new Date(report.to).getTime() - 1)
  if (report.period === 'day') return dateLong.format(from)
  return `${dateShort.format(from)} to ${dateShort.format(last)}`
}

export default function AdminSalesReport() {
  const [params, setParams] = useSearchParams()
  const period = periods.some((p) => p.value === params.get('period')) ? params.get('period') : 'day'
  const date = /^\d{4}-\d{2}-\d{2}$/.test(params.get('date') ?? '') ? params.get('date') : todayKey()
  const [report, setReport] = useState(null)
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setNotice('')
    api(`/admin/reports/sales?period=${period}&date=${date}`, { admin: true })
      .then((data) => { if (!cancelled) setReport(data) })
      .catch((err) => { if (!cancelled) setNotice(err.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [period, date])

  const update = (next) => setParams({ period: next.period ?? period, date: next.date ?? date })

  const cards = report
    ? [
        { label: 'Total sales', value: formatGhs(report.totals.total) },
        { label: 'Walk-in', value: formatGhs(report.totals.walkIn) },
        { label: 'Online', value: formatGhs(report.totals.online) },
        { label: 'Number of sales', value: report.totals.count },
      ]
    : []

  return (
    <AdminLayout title="Sales report">
      <div className="rounded-lg bg-surface p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-end gap-gutter-md">
          <div role="group" aria-label="Report period" className="flex rounded border border-outline-variant overflow-hidden">
            {periods.map((p) => (
              <button
                key={p.value}
                type="button"
                aria-pressed={period === p.value}
                onClick={() => update({ period: p.value })}
                className={`px-4 py-2 font-label text-label-lg transition-colors duration-state-change ${
                  period === p.value ? 'bg-primary text-on-primary' : 'bg-surface text-on-surface hover:bg-surface-container-low'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="flex items-end gap-gutter-sm">
            <button type="button" onClick={() => update({ date: shiftDate(date, period, -1) })} aria-label="Previous period" className="px-3 py-2.5 rounded border border-outline-variant font-label text-label-lg hover:bg-surface-container-low">←</button>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">Date</span>
              <input type="date" value={date} onChange={(e) => e.target.value && update({ date: e.target.value })} className={fieldClass} />
            </label>
            <button type="button" onClick={() => update({ date: shiftDate(date, period, 1) })} aria-label="Next period" className="px-3 py-2.5 rounded border border-outline-variant font-label text-label-lg hover:bg-surface-container-low">→</button>
            {date !== todayKey() && (
              <button type="button" onClick={() => update({ date: todayKey() })} className="px-3 py-2.5 font-label text-label-lg text-primary hover:underline">Today</button>
            )}
          </div>
          {report && <p className="font-title text-title-md text-on-surface ml-auto">{rangeLabel(report)}</p>}
        </div>

        {notice && <p role="alert" className="font-body text-body-sm text-error">{notice}</p>}
      </div>

      {loading && !report ? (
        <p className="font-body text-body-md text-on-surface-variant py-6">Loading sales…</p>
      ) : report && (
        <>
          <section aria-label="Totals" className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
            {cards.map((c) => (
              <div key={c.label} className="rounded-lg bg-surface p-gutter-md flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface-variant">{c.label}</span>
                <span className="font-mono text-title-md text-on-surface">{c.value}</span>
              </div>
            ))}
          </section>

          {report.period !== 'day' && report.byDay.length > 0 && (
            <section aria-labelledby="by-day" className="rounded-lg bg-surface p-gutter-lg flex flex-col gap-gutter-md">
              <h2 id="by-day" className="font-title text-title-lg text-on-surface">Day by day</h2>
              <table className="w-full text-left font-body text-body-md">
                <thead>
                  <tr className="font-label text-label-md text-on-surface-variant">
                    <th scope="col" className="py-2 pr-4 font-normal">Day</th>
                    <th scope="col" className="py-2 pr-4 font-normal text-right">Sales</th>
                    <th scope="col" className="py-2 font-normal text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {report.byDay.map((d) => (
                    <tr key={d.day} className="border-t border-surface-container">
                      <td className="py-2.5 pr-4">
                        <button type="button" onClick={() => update({ period: 'day', date: d.day })} className="text-primary hover:underline">
                          {dateLong.format(new Date(`${d.day}T12:00:00Z`))}
                        </button>
                      </td>
                      <td className="py-2.5 pr-4 text-right">{d.count}</td>
                      <td className="py-2.5 font-mono text-mono-md text-right">{formatGhs(d.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          <section aria-labelledby="sales-list" className="rounded-lg bg-surface p-gutter-lg flex flex-col gap-gutter-md">
            <h2 id="sales-list" className="font-title text-title-lg text-on-surface">Sales</h2>
            {report.sales.length === 0 ? (
              <p className="font-body text-body-md text-on-surface-variant py-6">No sales in this period.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left font-body text-body-sm min-w-[44rem]">
                  <thead>
                    <tr className="font-label text-label-md text-on-surface-variant">
                      <th scope="col" className="py-2 pr-4 font-normal">Time</th>
                      <th scope="col" className="py-2 pr-4 font-normal">Source</th>
                      <th scope="col" className="py-2 pr-4 font-normal">Customer</th>
                      <th scope="col" className="py-2 pr-4 font-normal">Items</th>
                      <th scope="col" className="py-2 pr-4 font-normal">Payment</th>
                      <th scope="col" className="py-2 font-normal text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.sales.map((s) => (
                      <tr key={`${s.source}-${s.id}`} className="border-t border-surface-container align-top">
                        <td className="py-2.5 pr-4 whitespace-nowrap">
                          {dateShort.format(new Date(s.createdAt))}, {timeOnly.format(new Date(s.createdAt))}
                        </td>
                        <td className="py-2.5 pr-4 whitespace-nowrap">
                          {s.source === 'online' ? (
                            <Link to={`/admin/orders/${s.id}`} className="text-primary hover:underline">Online · {s.id}</Link>
                          ) : (
                            'Walk-in'
                          )}
                        </td>
                        <td className="py-2.5 pr-4">{s.customerName}</td>
                        <td className="py-2.5 pr-4">{s.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}</td>
                        <td className="py-2.5 pr-4 whitespace-nowrap">{paymentLabel[s.payment] ?? s.payment}</td>
                        <td className="py-2.5 font-mono text-mono-md text-right whitespace-nowrap">{formatGhs(s.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </AdminLayout>
  )
}
