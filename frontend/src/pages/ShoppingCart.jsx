import { Link } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader.jsx'
import { useCart } from '../context/CartContext.jsx'
import { formatGhs, store } from '../data/products.js'

export default function ShoppingCart() {
  const { lines, count, subtotal, setQty, remove, clear } = useCart()

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <SiteHeader />

      <main className="flex-1 bg-surface-container-low">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-gutter-lg flex flex-col gap-gutter-lg">
          <nav aria-label="Breadcrumb" className="font-body text-body-sm text-on-surface-variant">
            <Link to="/" className="hover:text-accent">Home</Link>
            <span aria-hidden="true"> / </span>
            <span className="text-on-surface">Cart</span>
          </nav>

          <h1 className="font-headline text-headline-lg text-on-surface">Your cart</h1>

          {lines.length === 0 ? (
            <div className="rounded-lg bg-surface p-gutter-xl flex flex-col gap-gutter-md items-start">
              <p className="font-title text-title-lg text-on-surface">Your cart is empty.</p>
              <p className="font-body text-body-md text-on-surface-variant">Browse the shop and add a console to your cart.</p>
              <Link to="/shop" className="inline-flex items-center px-6 py-3 rounded bg-primary text-on-primary hover:bg-primary-hover transition-colors duration-state-change">
                <span className="font-label text-label-lg">Shop now</span>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
              <ul className="lg:col-span-8 flex flex-col gap-gutter-md">
                {lines.map(({ slug, qty, product }) => (
                  <li key={slug} className="rounded-lg bg-surface p-gutter-md grid grid-cols-[96px_1fr] sm:grid-cols-[120px_1fr_auto] gap-gutter-md items-center">
                    <Link to={`/product/${slug}`} className="block w-24 h-24 sm:w-30 sm:h-30 rounded bg-white overflow-hidden">
                      <img src={product.image} alt={product.shortName} className="w-full h-full object-contain" />
                    </Link>
                    <div className="flex flex-col gap-gutter-xs min-w-0">
                      <Link to={`/product/${slug}`} className="font-title text-title-md text-on-surface hover:text-accent">{product.name}</Link>
                      <p className="font-mono text-body-md text-on-surface tabular-nums">{formatGhs(product.price)}</p>
                      <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
                        <div className="inline-flex items-center rounded bg-surface border border-outline-variant">
                          <button type="button" aria-label={`Decrease ${product.shortName}`} onClick={() => setQty(slug, qty - 1)} className="w-10 h-10 text-on-surface hover:text-accent">
                            <span className="material-symbols-outlined" aria-hidden="true">remove</span>
                          </button>
                          <span className="w-10 text-center font-label text-label-lg tabular-nums" aria-live="polite">{qty}</span>
                          <button type="button" aria-label={`Increase ${product.shortName}`} onClick={() => setQty(slug, qty + 1)} className="w-10 h-10 text-on-surface hover:text-accent">
                            <span className="material-symbols-outlined" aria-hidden="true">add</span>
                          </button>
                        </div>
                        <button type="button" onClick={() => remove(slug)} className="font-label text-label-md text-on-surface-variant underline underline-offset-4 hover:text-accent">
                          Remove
                        </button>
                      </div>
                    </div>
                    <p className="hidden sm:block font-mono text-title-md text-on-surface tabular-nums">{formatGhs(product.price * qty)}</p>
                  </li>
                ))}
              </ul>

              <aside className="lg:col-span-4 lg:sticky lg:top-28 rounded-lg bg-surface p-gutter-xl flex flex-col gap-gutter-lg">
                <h2 className="font-title text-title-lg text-on-surface">Order summary</h2>
                <dl className="flex flex-col gap-gutter-sm font-body text-body-md">
                  <div className="flex justify-between"><dt className="text-on-surface-variant">Items</dt><dd className="tabular-nums">{count}</dd></div>
                  <div className="flex justify-between"><dt className="text-on-surface-variant">Subtotal</dt><dd className="font-mono tabular-nums">{formatGhs(subtotal)}</dd></div>
                </dl>
                <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                  Delivery is arranged with Sangbe Tech after you order. Pick up at {store.location}.
                </p>
                <Link to="/checkout" className="inline-flex items-center justify-center px-6 py-3.5 rounded bg-primary text-on-primary hover:bg-primary-hover transition-colors duration-state-change">
                  <span className="font-label text-label-lg">Checkout</span>
                </Link>
                <button type="button" onClick={clear} className="font-label text-label-md text-on-surface-variant underline underline-offset-4 hover:text-accent w-fit">
                  Empty cart
                </button>
              </aside>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
