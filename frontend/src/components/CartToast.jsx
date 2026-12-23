import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useCart } from '../context/CartContext.jsx'
import { formatGhs } from '../data/products.js'
import { useStore } from '../context/StoreContext.jsx'
import { ease } from '../lib/motion.js'

// Slides in after an add-to-cart and points the shopper to the cart. Hides itself after a few seconds.
export default function CartToast() {
  const { lastAdded } = useCart()
  const { findBySlug } = useStore()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!lastAdded) return
    setOpen(true)
    const timer = setTimeout(() => setOpen(false), 3500)
    return () => clearTimeout(timer)
  }, [lastAdded])

  const product = lastAdded ? findBySlug(lastAdded.slug) : null

  return (
    <AnimatePresence>
      {open && product && (
        <motion.div
          key={lastAdded.id}
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 32, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, transition: { duration: 0.2 } }}
          transition={{ duration: 0.35, ease }}
          className="fixed z-50 bottom-4 left-4 right-4 md:left-auto md:right-6 md:bottom-6 md:w-96 flex items-center gap-gutter-md rounded-lg bg-surface p-gutter-md shadow-lg"
        >
          <img src={product.image} alt="" className="w-14 h-14 rounded object-contain bg-white shrink-0" />
          <div className="flex flex-col min-w-0 flex-1">
            <span className="font-label text-label-md text-on-surface">Added to cart</span>
            <span className="font-body text-body-sm text-on-surface-variant truncate">{product.shortName} · {formatGhs(product.price)}</span>
          </div>
          <Link to="/cart" onClick={() => setOpen(false)} className="shrink-0 inline-flex items-center gap-gutter-xs px-4 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover">
            View cart
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
