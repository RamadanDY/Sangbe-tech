import { useMemo, useState } from 'react'
import { formatGhs } from '../data/products.js'

const fieldClass =
  'rounded border border-outline-variant bg-surface px-4 py-2.5 font-body text-body-md text-on-surface placeholder:text-outline-text focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none'

// Search box for delivery areas. Shows each area's fee once one is set.
export default function ZonePicker({ zones, value, onChange, invalid }) {
  const [query, setQuery] = useState(value || '')
  const [open, setOpen] = useState(false)

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    // Before typing: three suggestions. While typing: every area that matches.
    if (!q) return zones.slice(0, 3)
    return zones.filter((z) => z.name.toLowerCase().includes(q)).slice(0, 8)
  }, [zones, query])

  const choose = (zone) => {
    onChange(zone.name)
    setQuery(zone.name)
    setOpen(false)
  }

  const selected = zones.find((z) => z.name === value)

  return (
    <div className="flex flex-col gap-gutter-xs relative">
      <label className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-md text-on-surface">Delivery area</span>
        <input
          type="text"
          value={query}
          placeholder="Search your area"
          autoComplete="off"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
            if (value) onChange('')
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          className={fieldClass}
          aria-invalid={invalid}
        />
      </label>

      {open && matches.length > 0 && (
        <ul role="listbox" aria-label="Delivery areas" className="absolute top-full left-0 right-0 mt-1 z-20 rounded-lg bg-surface shadow-lg overflow-hidden">
          {matches.map((z) => (
            <li key={z.name} role="option" aria-selected={z.name === value}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(z)}
                className="w-full flex items-center justify-between gap-gutter-md px-4 py-2.5 text-left hover:bg-surface-container-low"
              >
                <span className="font-body text-body-md text-on-surface">{z.name}</span>
                <span className="font-mono text-mono-md text-on-surface-variant tabular-nums">
                  {z.fee == null ? 'Fee on WhatsApp' : formatGhs(z.fee)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {selected && (
        <p className="font-body text-body-sm text-on-surface-variant">
          Delivery to {selected.name}:{' '}
          {selected.fee == null ? 'fee confirmed on WhatsApp.' : <span className="font-mono text-on-surface">{formatGhs(selected.fee)}</span>}
        </p>
      )}
    </div>
  )
}
