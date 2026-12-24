import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader.jsx'
import { formatGhs, store } from '../data/products.js'
import { useStore } from '../context/StoreContext.jsx'
import { useCart } from '../context/CartContext.jsx'
import { productMatches } from '../lib/search.js'
import { motion } from 'framer-motion'
import { ease } from '../lib/motion.js'

const categories = [
  { value: 'all', label: 'All categories' },
  { value: 'gaming', label: 'Gaming consoles' },
  { value: 'accessories', label: 'Accessories and audio' },
]

const priceRanges = [
  { value: 'any', label: 'Any price', test: () => true },
  { value: 'under-2000', label: 'Under GH₵ 2,000', test: (p) => p < 2000 },
  { value: '2000-3500', label: 'GH₵ 2,000 to 3,500', test: (p) => p >= 2000 && p <= 3500 },
  { value: '3500-7000', label: 'GH₵ 3,500 to 7,000', test: (p) => p >= 3500 && p <= 7000 },
  { value: 'over-7000', label: 'Over GH₵ 7,000', test: (p) => p > 7000 },
]

const sorts = {
  popular: (a, b) => 0,
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  name: (a, b) => a.name.localeCompare(b.name),
}


function Radio({ name, value, checked, onChange, children }) {
  return (
    <label className="flex items-center gap-gutter-sm font-body text-body-md text-on-surface cursor-pointer">
      <input type="radio" name={name} value={value} checked={checked} onChange={() => onChange(value)} className="accent-primary" />
      <span>{children}</span>
    </label>
  )
}

function Check({ value, checked, onChange, children }) {
  return (
    <label className="flex items-center gap-gutter-sm font-body text-body-md text-on-surface cursor-pointer">
      <input type="checkbox" value={value} checked={checked} onChange={() => onChange(value)} className="accent-primary rounded" />
      <span>{children}</span>
    </label>
  )
}

export default function ShopCatalogue() {
  const { products } = useStore()
  const brands = [...new Set(products.map((p) => p.brand))]
  const { add } = useCart()
  const [searchParams, setSearchParams] = useSearchParams()
  const category = searchParams.get('category') || 'all'
  const [query, setQuery] = useState(() => searchParams.get('q') || '')
  const [brand, setBrand] = useState([])
  const [price, setPrice] = useState('any')
  const [sort, setSort] = useState('popular')
  const [filtersOpen, setFiltersOpen] = useState(false)

  const setCategory = (value) => {
    const next = new URLSearchParams(searchParams)
    if (value === 'all') next.delete('category')
    else next.set('category', value)
    setSearchParams(next)
  }

  const toggleBrand = (value) =>
    setBrand((list) => (list.includes(value) ? list.filter((b) => b !== value) : [...list, value]))

  const reset = () => {
    setQuery('')
    setBrand([])
    setPrice('any')
    setSort('popular')
    setSearchParams({})
  }

  const priceTest = priceRanges.find((r) => r.value === price).test
  const q = query.trim().toLowerCase()
  const visible = products
    .filter((p) => category === 'all' || p.category === category)
    .filter((p) => brand.length === 0 || brand.includes(p.brand))
    .filter((p) => priceTest(p.price))
    .filter((p) => productMatches(p, q))
    .slice()
    .sort(sorts[sort])

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <SiteHeader />

      <main className="flex-1 bg-surface-container-low">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-gutter-lg flex flex-col gap-gutter-lg">
          <nav aria-label="Breadcrumb" className="font-body text-body-sm text-on-surface-variant">
            <Link to="/" className="hover:text-accent">Home</Link>
            <span aria-hidden="true"> / </span>
            <span className="text-on-surface">Shop</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h1 className="font-headline text-headline-lg text-on-surface">Shop all products</h1>
              <p className="font-body text-body-md text-on-surface-variant" aria-live="polite">
                Showing {visible.length} of {products.length} products. Confirm availability and GH₵ pricing with Sangbe Tech.
              </p>
            </div>
            <div className="flex flex-wrap gap-gutter-sm">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search products"
                placeholder="Search consoles and accessories"
                className="w-72 rounded border border-outline-variant bg-surface px-4 py-2.5 font-body text-body-md text-on-surface placeholder:text-outline-text focus:outline-2 focus:outline-primary"
              />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Sort products"
                className="rounded border border-outline-variant bg-surface px-4 py-2.5 font-body text-body-md text-on-surface focus:outline-2 focus:outline-primary"
              >
                <option value="popular">Sort: Featured</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="name">Name: A to Z</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
            <button
              type="button"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              aria-controls="shop-filters"
              className="lg:hidden flex items-center justify-between rounded-full bg-surface px-gutter-lg py-3 font-label text-label-lg text-on-surface"
            >
              <span>{filtersOpen ? 'Hide filters' : 'Show filters'}</span>
              <span className="material-symbols-outlined text-primary" aria-hidden="true">{filtersOpen ? 'expand_less' : 'tune'}</span>
            </button>

            <aside id="shop-filters" className={`${filtersOpen ? 'flex' : 'hidden'} lg:flex lg:col-span-3 lg:sticky lg:top-28 rounded-lg bg-surface p-gutter-lg flex-col gap-gutter-lg`}>
              <div className="flex items-center justify-between">
                <h2 className="font-title text-title-lg text-on-surface">Filters</h2>
                <button type="button" onClick={reset} className="font-label text-label-md text-accent underline decoration-2 underline-offset-4 hover:text-accent-hover">
                  Reset all
                </button>
              </div>

              <fieldset className="flex flex-col gap-gutter-sm">
                <legend className="font-label text-label-lg text-on-surface pb-1">Category</legend>
                {categories.map((c) => (
                  <Radio key={c.value} name="category" value={c.value} checked={category === c.value} onChange={setCategory}>{c.label}</Radio>
                ))}
              </fieldset>

              <fieldset className="flex flex-col gap-gutter-sm">
                <legend className="font-label text-label-lg text-on-surface pb-1">Brand</legend>
                {brands.map((b) => (
                  <Check key={b} value={b} checked={brand.includes(b)} onChange={toggleBrand}>{b}</Check>
                ))}
              </fieldset>

              <fieldset className="flex flex-col gap-gutter-sm">
                <legend className="font-label text-label-lg text-on-surface pb-1">Price</legend>
                <select
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  aria-label="Price range"
                  className="w-full rounded border border-outline-variant bg-surface px-3 py-2.5 font-body text-body-md text-on-surface focus:outline-2 focus:outline-primary"
                >
                  {priceRanges.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </fieldset>
            </aside>

            <section className="lg:col-span-9 flex flex-col gap-gutter-lg">
              {visible.length === 0 ? (
                <div className="rounded-lg bg-surface p-gutter-xl flex flex-col gap-gutter-sm">
                  <p className="font-title text-title-lg text-on-surface">No products match these filters.</p>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Try another category or price range, or <button type="button" onClick={reset} className="text-accent underline underline-offset-4">reset the filters</button>. You can also ask on WhatsApp: {store.phones[0]}.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 xl:grid-cols-3 gap-gutter-sm sm:gap-gutter-lg">
                  {visible.map((p, i) => (
                    <motion.article
                      key={p.slug}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, ease, delay: Math.min(i, 6) * 0.04 }}
                      whileHover={{ y: -4 }}
                      className="h-full rounded bg-surface overflow-hidden flex flex-col hover:shadow-md"
                    >
                      <div className="relative aspect-square bg-white overflow-hidden">
                        <Link to={`/product/${p.slug}`} className="block w-full h-full">
                          <img src={p.image} alt={p.shortName} className="w-full h-full object-contain object-center" />
                        </Link>
                        <motion.button type="button" onClick={() => add(p.slug, 1)} aria-label={`Add ${p.shortName} to cart`} whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.9 }} className="absolute top-3 right-3 w-9 h-9 rounded-full bg-surface text-primary shadow-md hover:bg-primary hover:text-on-primary inline-flex items-center justify-center focus-visible:outline-2 focus-visible:outline-accent">
                          <span className="material-symbols-outlined" aria-hidden="true">add</span>
                        </motion.button>
                      </div>
                      <div className="p-gutter-md flex flex-col gap-gutter-sm flex-1 justify-between">
                        <div className="flex flex-col gap-gutter-xs">
                          <h3 className="font-title text-title-md text-on-surface">
                            <Link to={`/product/${p.slug}`} className="hover:text-accent">{p.name}</Link>
                          </h3>
                        </div>
                        <p className="font-mono text-title-md text-on-surface tabular-nums">{formatGhs(p.price)}</p>
                      </div>
                    </motion.article>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  )
}
