import { useEffect, useState } from 'react'
import AdminLayout, { fieldClass } from '../components/AdminLayout.jsx'
import { api } from '../lib/api.js'
import { formatGhs } from '../data/products.js'

// Turns a typed fee into a number, or null when it is blank.
const feeValue = (text) => (text.trim() === '' ? null : Number(text))

export default function AdminDeliveryZones() {
  const [zones, setZones] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [notice, setNotice] = useState({ type: '', text: '' })
  const [newZone, setNewZone] = useState({ name: '', fee: '' })

  const load = async () => {
    const data = await api('/delivery-zones')
    setZones(data.zones)
  }

  useEffect(() => {
    load()
      .catch((err) => setNotice({ type: 'error', text: err.message }))
      .finally(() => setLoaded(true))
  }, [])

  // Runs a change, reloads the list, and shows the outcome.
  const run = async (action, success) => {
    setNotice({ type: '', text: '' })
    try {
      await action()
      await load()
      if (success) setNotice({ type: 'ok', text: success })
    } catch (err) {
      setNotice({ type: 'error', text: err.message })
    }
  }

  const saveFee = (zone, text) => {
    const fee = feeValue(text)
    if (fee === zone.fee) return
    run(
      () => api(`/admin/delivery-zones/${encodeURIComponent(zone.name)}`, { method: 'PUT', body: { fee }, admin: true }),
      `Saved ${zone.name}.`,
    )
  }

  const addZone = (e) => {
    e.preventDefault()
    const name = newZone.name.trim()
    run(
      async () => {
        await api('/admin/delivery-zones', { method: 'POST', body: { name, fee: feeValue(newZone.fee) }, admin: true })
        setNewZone({ name: '', fee: '' })
      },
      `Added ${name}.`,
    )
  }

  const removeZone = (zone) => {
    if (!window.confirm(`Remove ${zone.name} from the delivery areas? Customers will no longer be able to choose it.`)) return
    run(() => api(`/admin/delivery-zones/${encodeURIComponent(zone.name)}`, { method: 'DELETE', admin: true }), `Removed ${zone.name}.`)
  }

  return (
    <AdminLayout title="Delivery areas">
      {notice.text && (
        <p role={notice.type === 'error' ? 'alert' : 'status'} className={`font-body text-body-md ${notice.type === 'error' ? 'text-error' : 'text-success'}`}>
          {notice.text}
        </p>
      )}

      <section className="rounded-lg bg-surface p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-lg text-on-surface">Add an area</h2>
        <form onSubmit={addZone} className="grid grid-cols-1 md:grid-cols-[1fr_12rem_auto] gap-gutter-sm items-end">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">Area name</span>
            <input type="text" required value={newZone.name} onChange={(e) => setNewZone({ ...newZone, name: e.target.value })} className={fieldClass} />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">Fee (GH₵), blank if not set</span>
            <input type="number" min="0" step="1" value={newZone.fee} onChange={(e) => setNewZone({ ...newZone, fee: e.target.value })} className={`${fieldClass} font-mono`} />
          </label>
          <button type="submit" className="px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg">Add area</button>
        </form>
      </section>

      <section className="rounded-lg bg-surface p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-lg text-on-surface">Areas and fees</h2>
        <p className="font-body text-body-sm text-on-surface-variant">Change a fee and leave the box. Clear a fee to show "fee on WhatsApp" for that area.</p>
        {!loaded ? (
          <p className="font-body text-body-md text-on-surface-variant">Loading…</p>
        ) : (
          <ul className="flex flex-col">
            {zones.map((z) => (
              <li key={z.name} className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-sm py-3 border-t border-surface-container first:border-t-0">
                <div className="flex flex-col min-w-0">
                  <span className="font-title text-title-md text-on-surface">{z.name}</span>
                  <span className="font-body text-body-sm text-on-surface-variant">{z.fee == null ? 'Fee not set' : formatGhs(z.fee)}</span>
                </div>
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <label className="flex items-center gap-2">
                    <span className="sr-only">Fee for {z.name} in cedis</span>
                    <span className="font-mono text-mono-md text-on-surface-variant">GH₵</span>
                    <input
                      key={z.fee ?? 'none'}
                      type="number"
                      min="0"
                      step="1"
                      defaultValue={z.fee ?? ''}
                      onBlur={(e) => saveFee(z, e.target.value)}
                      className={`${fieldClass} w-28 py-1.5 font-mono tabular-nums`}
                    />
                  </label>
                  <button type="button" onClick={() => removeZone(z)} className="font-label text-label-md text-error underline underline-offset-4">Remove</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AdminLayout>
  )
}
