import { useState } from 'react'
import { Link } from 'react-router-dom'
import AdminLayout, { fieldClass } from '../components/AdminLayout.jsx'
import { useStore } from '../context/StoreContext.jsx'
import { formatGhs } from '../data/products.js'

function stockStatus(p) {
  if (p.stock === 0) return { label: 'Out of stock', className: 'bg-error-container text-on-error-container' }
  if (p.stock <= p.alertAt) return { label: 'Low stock', className: 'bg-warning-container text-on-warning-container' }
  return { label: 'In stock', className: 'bg-success-container text-on-success-container' }
}

export default function AdminProducts() {
  const { products, saveProduct, deleteProduct, productsLoaded, loadError } = useStore()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [notice, setNotice] = useState('')

  // Runs a server action and shows its error, if any.
  const run = async (action) => {
    setNotice('')
    try {
      await action()
    } catch (err) {
      setNotice(err.message)
    }
  }

  const term = search.trim().toLowerCase()
  const visible = products.filter((p) => {
    const matchesText = !term || [p.name, p.brand, p.slug].join(' ').toLowerCase().includes(term)
    const s = stockStatus(p).label
    const matchesStatus =
      status === 'all' ||
      (status === 'in' && s === 'In stock') ||
      (status === 'low' && s === 'Low stock') ||
      (status === 'out' && s === 'Out of stock')
    return matchesText && matchesStatus
  })

  const remove = (p) => {
    if (window.confirm(`Delete "${p.name}" from the shop? This cannot be undone.`)) run(() => deleteProduct(p.slug))
  }

  return (
    <AdminLayout
      title="Products"
      actions={
        <Link to="/admin/products/new" className="px-4 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg">
          Add product
        </Link>
      }
    >
      <div className="rounded-lg bg-surface p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <input
            type="search"
            aria-label="Search products"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, brand or slug"
            className={`${fieldClass} w-full sm:w-72`}
          />
          <select aria-label="Filter by stock" value={status} onChange={(e) => setStatus(e.target.value)} className={fieldClass}>
            <option value="all">All stock levels</option>
            <option value="in">In stock</option>
            <option value="low">Low stock</option>
            <option value="out">Out of stock</option>
          </select>
          <span className="font-body text-body-sm text-on-surface-variant ml-auto">{visible.length} of {products.length} products</span>
        </div>

        {notice && <p role="alert" className="font-body text-body-sm text-error">{notice}</p>}
        {loadError && <p role="alert" className="font-body text-body-sm text-error">{loadError}</p>}
        {!productsLoaded ? (
          <p className="font-body text-body-md text-on-surface-variant py-6">Loading products…</p>
        ) : visible.length === 0 ? (
          <p className="font-body text-body-md text-on-surface-variant py-6">No products match these filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[44rem]">
              <thead>
                <tr className="font-label text-label-md text-on-surface-variant">
                  <th scope="col" className="py-3 pr-4 font-normal">Product</th>
                  <th scope="col" className="py-3 pr-4 font-normal">Price</th>
                  <th scope="col" className="py-3 pr-4 font-normal">Stock</th>
                  <th scope="col" className="py-3 pr-4 font-normal">Status</th>
                  <th scope="col" className="py-3 font-normal text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((p) => {
                  const s = stockStatus(p)
                  return (
                    <tr key={p.slug} className="border-t border-surface-container">
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-gutter-sm">
                          <img src={p.image} alt="" className="w-12 h-12 rounded object-contain bg-white shrink-0" />
                          <div className="min-w-0">
                            <p className="font-title text-title-md text-on-surface truncate max-w-xs">{p.name}</p>
                            <p className="font-body text-body-sm text-on-surface-variant">{p.brand} · {p.category}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4 font-mono text-mono-md tabular-nums">{formatGhs(p.price)}</td>
                      <td className="py-3 pr-4">
                        <label className="flex items-center gap-2">
                          <span className="sr-only">Stock for {p.shortName}</span>
                          <input
                            key={p.stock}
                            type="number"
                            min="0"
                            defaultValue={p.stock}
                            onBlur={(e) => {
                              const next = Math.max(0, Number(e.target.value) || 0)
                              if (next !== p.stock) run(() => saveProduct({ slug: p.slug, stock: next }))
                            }}
                            className={`${fieldClass} w-24 py-1.5 font-mono tabular-nums`}
                          />
                        </label>
                      </td>
                      <td className="py-3 pr-4">
                        <span className={`inline-flex px-2.5 py-1 rounded font-label text-label-md ${s.className}`}>{s.label}</span>
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <Link to={`/product/${p.slug}`} className="font-label text-label-md text-accent underline underline-offset-4 mr-4">View</Link>
                        <Link to={`/admin/products/${p.slug}/edit`} className="font-label text-label-md text-accent underline underline-offset-4 mr-4">Edit</Link>
                        <button type="button" onClick={() => remove(p)} className="font-label text-label-md text-error underline underline-offset-4">Delete</button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
