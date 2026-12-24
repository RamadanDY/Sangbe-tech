import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { formatGhs } from '../data/products.js'
import { useStore } from '../context/StoreContext.jsx'
import { ease } from '../lib/motion.js'
import { productMatches } from '../lib/search.js'

const MIN_CHARS = 1
const MAX_SUGGESTIONS = 5

// Header search. After three letters it suggests matching products; Enter opens the top match or the full shop results.
export default function SiteSearch() {
  const navigate = useNavigate()
  const { products } = useStore()
  const containerRef = useRef(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)

  const term = query.trim().toLowerCase()
  const ready = term.length >= MIN_CHARS

  const matches = useMemo(() => {
    if (!ready) return []
    return products
      .filter((p) => productMatches(p, term))
      .slice(0, MAX_SUGGESTIONS)
  }, [term, ready, products])

  const showPanel = open && ready
  const shopUrl = `/shop?q=${encodeURIComponent(query.trim())}`

  const close = () => {
    setOpen(false)
    setActive(-1)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      close()
      return
    }
    if (!showPanel || matches.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => (i + 1) % matches.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => (i <= 0 ? matches.length - 1 : i - 1))
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!query.trim()) return
    if (showPanel && active >= 0 && matches[active]) {
      navigate(`/product/${matches[active].slug}`)
    } else {
      navigate(shopUrl)
    }
    close()
  }

  return (
    <div
      ref={containerRef}
      className="relative flex-1 min-w-0 max-w-3xl"
      onBlur={() => {
        // Wait for a tap/click on a suggestion to register before closing.
        setTimeout(() => {
          if (!containerRef.current?.contains(document.activeElement)) close()
        }, 200)
      }}
    >
      <form
        role="search"
        onSubmit={handleSubmit}
        className="flex items-center h-11 md:h-12 rounded-full bg-surface-container-low pl-3 md:pl-4 pr-1 focus-within:outline-2 focus-within:outline-primary"
      >
        <span className="hidden md:inline material-symbols-outlined text-on-surface-variant shrink-0" aria-hidden="true">search</span>
        <label htmlFor="site-search" className="sr-only">Search products, brands and categories</label>
        <input
          id="site-search"
          type="search"
          value={query}
          autoComplete="off"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls="site-search-suggestions"
          aria-autocomplete="list"
          aria-activedescendant={showPanel && active >= 0 ? `suggestion-${active}` : undefined}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
            setActive(-1)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search products, brands and categories"
          className="min-w-0 flex-1 bg-transparent px-3 font-body text-body-md text-on-surface placeholder:text-outline-text focus:outline-none"
        />
        <button type="submit" aria-label="Search" className="shrink-0 h-9 md:h-10 w-9 md:w-auto md:px-6 inline-flex items-center justify-center rounded-full bg-primary text-on-primary hover:bg-primary-hover transition-colors duration-state-change">
          <span className="material-symbols-outlined md:hidden" aria-hidden="true">search</span>
          <span className="hidden md:inline font-label text-label-lg">Search</span>
        </button>
      </form>

      <AnimatePresence>
        {showPanel && (
          <motion.div
            id="site-search-suggestions"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6, transition: { duration: 0.15 } }}
            transition={{ duration: 0.2, ease }}
            className="absolute left-0 right-0 top-full mt-2 z-50 rounded-lg bg-surface shadow-lg overflow-hidden"
          >
            {matches.length === 0 ? (
              <p className="px-4 py-4 font-body text-body-md text-on-surface-variant">
                No products match “{query.trim()}”. Try a console name such as PS4 or PS5.
              </p>
            ) : (
              <ul role="listbox" aria-label="Product suggestions" className="flex flex-col">
                {matches.map((p, i) => (
                  <li key={p.slug} id={`suggestion-${i}`} role="option" aria-selected={active === i}>
                    <Link
                      to={`/product/${p.slug}`}
                      onMouseEnter={() => setActive(i)}
                      onClick={close}
                      className={`flex items-center gap-gutter-md px-4 py-3 ${active === i ? 'bg-surface-container-low' : 'hover:bg-surface-container-low'}`}
                    >
                      <img src={p.image} alt="" className="w-12 h-12 rounded object-contain bg-white shrink-0" />
                      <span className="flex flex-col min-w-0 flex-1">
                        <span className="font-title text-title-md text-on-surface truncate">{p.name}</span>
                        <span className="font-body text-body-sm text-on-surface-variant truncate">{p.brand} · {p.category === 'gaming' ? 'Gaming console' : 'Accessory'}</span>
                      </span>
                      <span className="font-mono text-title-md text-on-surface tabular-nums shrink-0">{formatGhs(p.price)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {matches.length > 0 && (
              <Link to={shopUrl} onClick={close} className="block px-4 py-3 font-label text-label-lg text-accent hover:bg-surface-container-low border-t border-surface-container">
                See all results for “{query.trim()}”
              </Link>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
