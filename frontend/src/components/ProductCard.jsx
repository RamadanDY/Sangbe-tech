import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext.jsx'
import { formatGhs } from '../data/products.js'
import { ease } from '../lib/motion.js'

const categoryName = { gaming: 'Gaming console', accessories: 'Accessory', audio: 'Audio' }

// Stock label, in the same colours the admin uses.
function stockLabel(product) {
  if (product.stock === 0) return { text: 'Out of stock', className: 'bg-error-container text-on-error-container' }
  if (product.stock <= product.alertAt) return { text: `Only ${product.stock} left`, className: 'bg-warning-container text-on-warning-container' }
  return { text: 'In stock', className: 'bg-success-container text-on-success-container' }
}

// One product tile, used on the homepage and the shop page.
export default function ProductCard({ product, index = 0 }) {
  const { add } = useCart()
  const stock = stockLabel(product)
  const outOfStock = product.stock === 0
  const highlights = (product.specs || []).slice(0, 2).map(([, v]) => v).join(', ')

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.45, ease, delay: (index % 3) * 0.08 }}
      whileHover={{ y: -4 }}
      className="group h-full flex flex-col rounded-lg bg-surface overflow-hidden shadow-sm hover:shadow-lg transition-shadow duration-surface-enter"
    >
      <div className="relative h-28 sm:h-40 bg-surface-container-low">
        <Link to={`/product/${product.slug}`} className="block w-full h-full p-2 sm:p-gutter-md" aria-label={`View ${product.name}`}>
          <img
            src={product.image}
            alt=""
            loading="lazy"
            className="w-full h-full object-contain transition-transform duration-surface-enter group-hover:scale-105"
          />
        </Link>
        <span className={`absolute top-1.5 left-1.5 sm:top-2 sm:left-2 px-1.5 sm:px-2 py-0.5 rounded font-label text-[10px] sm:text-label-sm ${stock.className}`}>{stock.text}</span>
      </div>

      <div className="flex flex-col flex-1 gap-gutter-xs p-2.5 sm:p-gutter-md">
        <div className="flex flex-col gap-0.5 sm:gap-gutter-xs">
          <span className="font-body text-[11px] sm:text-body-sm text-on-surface-variant">{categoryName[product.category] ?? product.brand}</span>
          <h3 className="font-title text-body-sm sm:text-label-lg text-on-surface line-clamp-2 min-h-[2rem] sm:min-h-[2.5rem]">
            <Link to={`/product/${product.slug}`} className="hover:text-accent transition-colors duration-state-change">{product.name}</Link>
          </h3>
          {highlights && <p className="hidden sm:block font-body text-body-sm text-on-surface-variant line-clamp-1">{highlights}</p>}
        </div>

        <div className="mt-auto flex flex-col gap-1.5 sm:gap-gutter-sm pt-1 sm:pt-gutter-xs">
          <p className="font-mono text-body-md sm:text-title-md text-on-surface tabular-nums">{formatGhs(product.price)}</p>
          <motion.button
            type="button"
            onClick={() => add(product.slug, 1)}
            disabled={outOfStock}
            aria-label={outOfStock ? `${product.shortName} is out of stock` : `Add ${product.shortName} to cart`}
            whileTap={outOfStock ? undefined : { scale: 0.97 }}
            className="w-full inline-flex items-center justify-center gap-1 sm:gap-gutter-xs py-1.5 sm:py-2 rounded bg-primary text-on-primary font-label text-label-sm sm:text-label-md hover:bg-primary-hover disabled:bg-surface-container disabled:text-on-surface-variant disabled:cursor-not-allowed transition-colors duration-state-change focus-visible:outline-2 focus-visible:outline-accent"
          >
            <span className="material-symbols-outlined text-[16px] sm:text-[20px]" aria-hidden="true">{outOfStock ? 'block' : 'add_shopping_cart'}</span>
            <span className="truncate">{outOfStock ? 'Out of stock' : 'Add to cart'}</span>
          </motion.button>
        </div>
      </div>
    </motion.article>
  )
}
