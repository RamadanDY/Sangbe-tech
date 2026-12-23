import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader.jsx'
import Spinner from '../components/Spinner.jsx'
import { formatGhs, store } from '../data/products.js'
import { useStore } from '../context/StoreContext.jsx'
import { useCart } from '../context/CartContext.jsx'
import { motion } from 'framer-motion'

// WhatsApp link that opens the chat with this product's details already written in.
function productWhatsappUrl(product) {
  const link = `${window.location.origin}/product/${product.slug}`
  const specs = (product.specs || []).slice(0, 4).map(([k, v]) => `- ${k}: ${v}`)
  const lines = [
    `Hello Sangbe Tech, I'm interested in ${product.name}.`,
    `Price: ${formatGhs(product.price)}`,
    ...specs,
    `Link: ${link}`,
  ]
  return `${store.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`
}

export default function ProductPage() {
  const { slug } = useParams()
  const { findBySlug, productsLoaded } = useStore()
  const product = findBySlug(slug)
  const [active, setActive] = useState(0)
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)
  const { add } = useCart()
  const navigate = useNavigate()

  if (!product && !productsLoaded) {
    return (
      <div className="min-h-screen bg-surface text-on-surface font-body flex flex-col">
        <SiteHeader />
        <div className="max-w-7xl mx-auto px-6 py-section-sm"><Spinner label="Loading product" /></div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col bg-surface text-on-surface">
        <SiteHeader />
        <main className="flex-1 max-w-7xl mx-auto px-6 py-section flex flex-col gap-gutter-md">
          <h1 className="font-headline text-headline-md">We could not find that product</h1>
          <Link to="/shop" className="font-label text-label-lg text-accent underline decoration-2 underline-offset-4 w-fit">Back to the shop</Link>
        </main>
      </div>
    )
  }

  const view = product.gallery[active]

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <SiteHeader />

      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-4 md:px-6 pt-gutter-md pb-section flex flex-col gap-gutter-xl">
          <nav aria-label="Breadcrumb" className="font-body text-body-sm text-on-surface-variant">
            <Link to="/" className="hover:text-accent">Home</Link>
            <span aria-hidden="true"> / </span>
            <Link to="/shop?category=gaming" className="hover:text-accent">Gaming</Link>
            <span aria-hidden="true"> / </span>
            <span className="text-on-surface">{product.shortName}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
            <div className="lg:col-span-7 flex flex-col gap-gutter-md">
              <div className="overflow-hidden rounded-lg bg-white aspect-[4/3]">
                <img
                  src={view.src}
                  alt={view.label || product.name}
                  style={{ objectPosition: view.position }}
                  className="w-full h-full object-contain transition-[object-position] duration-surface-enter ease-surface-enter"
                />
              </div>
              {product.gallery.length > 1 && (
                <div className="grid grid-cols-3 gap-gutter-md">
                  {product.gallery.map((g, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActive(i)}
                      aria-label={`Show ${g.label || 'photo ' + (i + 1)}`}
                      aria-pressed={active === i}
                      className={`overflow-hidden rounded bg-white aspect-[4/3] focus-visible:outline-2 focus-visible:outline-accent ${active === i ? 'ring-2 ring-accent' : 'hover:ring-2 hover:ring-outline-variant'} transition-shadow duration-state-change`}
                    >
                      <motion.img src={g.src} alt="" style={{ objectPosition: g.position }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="w-full h-full object-contain" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <aside className="lg:col-span-5 lg:sticky lg:top-28 flex flex-col gap-gutter-lg rounded-lg bg-surface-container-low p-gutter-xl">
              <div className="flex flex-col gap-gutter-md">
                <h1 className="font-headline text-headline-md text-on-surface text-balance">{product.name}</h1>
                <p className="font-mono text-headline-sm text-on-surface tabular-nums">{formatGhs(product.price)}</p>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                <span className="font-label text-label-lg text-on-surface">Quantity</span>
                <div className="inline-flex items-center rounded bg-surface border border-outline-variant w-fit">
                  <button type="button" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))} className="w-11 h-11 text-on-surface hover:text-accent">
                    <span className="material-symbols-outlined" aria-hidden="true">remove</span>
                  </button>
                  <span className="w-10 text-center font-label text-label-lg tabular-nums" aria-live="polite">{qty}</span>
                  <button type="button" aria-label="Increase quantity" onClick={() => setQty((q) => q + 1)} className="w-11 h-11 text-on-surface hover:text-accent">
                    <span className="material-symbols-outlined" aria-hidden="true">add</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => { add(product.slug, qty); setAdded(true) }}
                  className="w-full inline-flex items-center justify-center px-6 py-3.5 rounded bg-primary text-on-primary hover:bg-primary-hover transition-colors duration-state-change"
                >
                  <span className="font-label text-label-lg">Add to Cart</span>
                </button>
                <button
                  type="button"
                  onClick={() => { add(product.slug, qty); navigate('/cart') }}
                  className="w-full inline-flex items-center justify-center px-6 py-3.5 rounded bg-surface text-primary border border-primary hover:bg-primary-container transition-colors duration-state-change"
                >
                  <span className="font-label text-label-lg">Buy Now</span>
                </button>
                <p role="status" aria-live="polite" className="font-body text-body-md text-on-surface-variant">
                  {added && <>Added {qty} to your cart. <Link to="/cart" className="text-accent underline underline-offset-4">View cart</Link></>}
                </p>
              </div>

              <p className="font-body text-body-md text-on-surface-variant text-pretty">
                Tested and working, with original controllers. Pick up in {store.location}, or ask about delivery on WhatsApp.
              </p>
              <a href={productWhatsappUrl(product)} target="_blank" rel="noopener noreferrer" className="font-label text-label-lg text-accent underline decoration-2 underline-offset-4 hover:text-accent-hover transition-colors duration-state-change w-fit">
                Chat on WhatsApp: {store.phones[0]}
              </a>
            </aside>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
            {product.summary && (
              <section className="lg:col-span-12 flex flex-col gap-gutter-md">
                <h2 className="font-headline text-headline-sm text-on-surface">About this product</h2>
                <p className="font-body text-body-md text-on-surface-variant max-w-prose whitespace-pre-line">{product.summary}</p>
              </section>
            )}
            <section className="lg:col-span-5 flex flex-col gap-gutter-lg">
              <h2 className="font-headline text-headline-sm text-on-surface">Specifications</h2>
              <dl className="flex flex-col gap-gutter-md">
                {product.specs.map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[9rem_1fr] gap-gutter-md">
                    <dt className="font-label text-label-lg text-on-surface-variant">{k}</dt>
                    <dd className="font-body text-body-lg text-on-surface">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className="lg:col-span-7 flex flex-col gap-gutter-lg">
              <h2 className="font-headline text-headline-sm text-on-surface">What's in the box</h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                {product.included.map((item) => (
                  <li key={item} className="flex items-center gap-gutter-sm font-body text-body-lg text-on-surface">
                    <span className="material-symbols-outlined text-title-md text-primary" aria-hidden="true">check</span>
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </main>
    </div>
  )
}
