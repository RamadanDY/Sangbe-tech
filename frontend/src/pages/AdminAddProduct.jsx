import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import AdminLayout, { fieldClass } from '../components/AdminLayout.jsx'
import Spinner from '../components/Spinner.jsx'
import { slugify, useStore } from '../context/StoreContext.jsx'
import { api } from '../lib/api.js'
import { formatGhs } from '../data/products.js'

const categories = [
  ['gaming', 'Gaming console'],
  ['accessories', 'Accessories'],
  ['audio', 'Audio'],
]

const toLines = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean)
const linesFromSpecs = (specs = []) => specs.map(([k, v]) => `${k}: ${v}`).join('\n')
const specsFromLines = (text) =>
  toLines(text).map((line) => {
    const i = line.indexOf(':')
    return i > 0 ? [line.slice(0, i).trim(), line.slice(i + 1).trim()] : [line, '']
  })

// One form for both adding and editing. The parent keys it by slug so each product starts with fresh values.
function ProductForm({ existing }) {
  const navigate = useNavigate()
  const { products, saveProduct } = useStore()
  const [formError, setFormError] = useState('')
  const [form, setForm] = useState(() => ({
    name: existing?.name ?? '',
    brand: existing?.brand ?? '',
    category: existing?.category ?? 'gaming',
    price: existing?.price ?? '',
    stock: existing?.stock ?? 10,
    alertAt: existing?.alertAt ?? 3,
    image: existing?.image ?? '',
    summary: existing?.summary ?? '',
    specs: linesFromSpecs(existing?.specs),
    included: (existing?.included ?? []).join('\n'),
  }))
  const [errors, setErrors] = useState({})
  const [imageFile, setImageFile] = useState(null) // { name, dataUrl } for a newly chosen photo
  const [imageError, setImageError] = useState('')

  // Reads a photo from the user's computer, after checking its type and size.
  const chooseImage = (e) => {
    const file = e.target.files?.[0]
    setImageError('')
    setImageFile(null)
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setImageError('Choose a JPG, PNG or WebP image.')
      e.target.value = ''
      return
    }
    if (file.size > 3 * 1024 * 1024) {
      setImageError('That image is larger than 3 MB. Please choose a smaller one.')
      e.target.value = ''
      return
    }
    const reader = new FileReader()
    reader.onload = () => setImageFile({ name: file.name, dataUrl: reader.result })
    reader.readAsDataURL(file)
  }

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const validate = () => {
    const next = {}
    if (!form.name.trim()) next.name = 'Enter the product name.'
    if (!(Number(form.price) > 0)) next.price = 'Enter a price greater than 0.'
    if (form.stock === '' || Number(form.stock) < 0) next.stock = 'Stock cannot be negative.'
    if (!imageFile && !form.image) next.image = 'Choose a product photo from your computer.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setFormError('')

    // Upload a newly chosen photo first; the product then stores the address the server returns.
    let image = form.image
    if (imageFile) {
      try {
        const uploaded = await api('/admin/images', { method: 'POST', body: { dataUrl: imageFile.dataUrl }, admin: true })
        image = uploaded.url
      } catch (err) {
        setFormError(err.message)
        return
      }
    }

    const name = form.name.trim()
    let slug = existing?.slug
    if (!slug) {
      const base = slugify(name) || 'product'
      slug = base
      let n = 2
      while (products.some((p) => p.slug === slug)) slug = `${base}-${n++}`
    }

    try {
      await saveProduct({
      ...(existing ?? {}),
      slug,
      name,
      shortName: existing?.shortName ?? name,
      brand: form.brand.trim() || 'Sangbe Tech',
      category: form.category,
      price: Number(form.price),
      stock: Math.max(0, Number(form.stock) || 0),
      alertAt: Math.max(0, Number(form.alertAt) || 0),
      image,
      gallery: existing?.gallery?.length ? existing.gallery : [{ src: image, position: 'center' }],
      summary: form.summary.trim(),
      specs: specsFromLines(form.specs),
      included: toLines(form.included),
      })
    } catch (err) {
      setFormError(err.message)
      return
    }
    navigate('/admin/products')
  }

  const preview = {
    name: form.name || 'Product name',
    price: Number(form.price) || 0,
    image: imageFile?.dataUrl || form.image || '/images/placeholder.svg',
  }

  return (
    <form onSubmit={submit} noValidate className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-lg items-start">
      <div className="xl:col-span-8 rounded-lg bg-surface p-gutter-lg flex flex-col gap-gutter-md">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs md:col-span-2">
            <span className="font-label text-label-md text-on-surface">Product name</span>
            <input type="text" value={form.name} onChange={set('name')} className={fieldClass} aria-invalid={!!errors.name} />
            {errors.name && <span className="font-body text-body-sm text-error">{errors.name}</span>}
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">Brand</span>
            <input type="text" value={form.brand} onChange={set('brand')} className={fieldClass} />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">Category</span>
            <select value={form.category} onChange={set('category')} className={fieldClass}>
              {categories.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">Price (GH₵)</span>
            <input type="number" min="1" value={form.price} onChange={set('price')} className={`${fieldClass} font-mono`} aria-invalid={!!errors.price} />
            {errors.price && <span className="font-body text-body-sm text-error">{errors.price}</span>}
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">Stock</span>
            <input type="number" min="0" value={form.stock} onChange={set('stock')} className={`${fieldClass} font-mono`} aria-invalid={!!errors.stock} />
            {errors.stock && <span className="font-body text-body-sm text-error">{errors.stock}</span>}
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">Low stock alert at</span>
            <input type="number" min="0" value={form.alertAt} onChange={set('alertAt')} className={`${fieldClass} font-mono`} />
          </label>
          <label className="flex flex-col gap-gutter-xs md:col-span-2">
            <span className="font-label text-label-md text-on-surface">Product photo</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={chooseImage}
              className="font-body text-body-sm text-on-surface file:mr-4 file:px-4 file:py-2 file:rounded file:border-0 file:bg-primary file:text-on-primary file:font-label file:cursor-pointer"
            />
            <span className="font-body text-body-sm text-on-surface-variant">
              JPG, PNG or WebP, up to 3 MB.{' '}
              {imageFile ? `Selected: ${imageFile.name}` : existing ? 'Leave empty to keep the current photo.' : ''}
            </span>
            {(imageError || errors.image) && <span className="font-body text-body-sm text-error">{imageError || errors.image}</span>}
          </label>
        </div>

        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">Description</span>
          <textarea rows="3" value={form.summary} onChange={set('summary')} className={fieldClass} />
        </label>
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">Specifications, one per line as “Name: value”</span>
          <textarea rows="4" value={form.specs} onChange={set('specs')} className={`${fieldClass} font-mono text-mono-md`} />
        </label>
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">What is in the box, one item per line</span>
          <textarea rows="3" value={form.included} onChange={set('included')} className={fieldClass} />
        </label>

        <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-sm">
          {formError && <p role="alert" className="font-body text-body-sm text-error w-full">{formError}</p>}
          <button type="submit" className="px-6 py-3 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg transition-colors duration-state-change">
            {existing ? 'Save changes' : 'Add product'}
          </button>
          <Link to="/admin/products" className="px-6 py-3 rounded bg-surface text-primary border border-outline-variant font-label text-label-lg hover:bg-surface-container-low">
            Cancel
          </Link>
        </div>
      </div>

      <aside className="xl:col-span-4 rounded-lg bg-surface p-gutter-lg flex flex-col gap-gutter-md xl:sticky xl:top-8">
        <h2 className="font-title text-title-lg text-on-surface">Shop preview</h2>
        <div className="rounded bg-surface-container-low overflow-hidden">
          <div className="aspect-square bg-white flex items-center justify-center">
            <img src={preview.image} alt="" className="w-full h-full object-contain" />
          </div>
          <div className="p-gutter-md flex flex-col gap-gutter-xs">
            <p className="font-title text-title-md text-on-surface">{preview.name}</p>
            <p className="font-mono text-title-md text-on-surface tabular-nums">{formatGhs(preview.price)}</p>
          </div>
        </div>
      </aside>
    </form>
  )
}

export default function AdminAddProduct() {
  const { slug } = useParams()
  const { findBySlug, productsLoaded } = useStore()

  if (slug) {
    if (!productsLoaded) {
      return (
        <AdminLayout title="Edit product">
          <Spinner label="Loading product" />
        </AdminLayout>
      )
    }
    const existing = findBySlug(slug)
    return (
      <AdminLayout title={existing ? `Edit ${existing.shortName}` : 'Product not found'}>
        {existing ? (
          <ProductForm key={slug} existing={existing} />
        ) : (
          <p className="font-body text-body-md text-on-surface-variant">
            No product with that address. <Link to="/admin/products" className="text-accent underline">Back to products</Link>
          </p>
        )}
      </AdminLayout>
    )
  }

  return (
    <AdminLayout title="Add product">
      <ProductForm key="new" />
    </AdminLayout>
  )
}
