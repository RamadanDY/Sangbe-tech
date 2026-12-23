import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { motion, useAnimationControls } from 'framer-motion'
import { ease } from '../lib/motion.js'
import SiteSearch from './SiteSearch.jsx'

const categoryLinks = [
  { label: 'Shop all', slug: '', image: '/images/placeholder.svg' },
  { label: 'Gaming', slug: 'gaming', image: '/images/ps4-slim.png' },
  { label: 'Accessories', slug: 'accessories', image: '/images/placeholder.svg' },
  { label: 'Audio', slug: 'audio', image: '/images/ddd8a7d428.png' },
]

export default function SiteHeader() {
  const { count, lastAdded } = useCart()
  const { status } = useAuth()
  // Signed-out visitors go to the sign-in page; signed-in shoppers go to their account.
  const signedIn = status === 'signed-in'
  const accountTo = signedIn ? '/account' : '/login'
  const accountLabel = signedIn ? 'Account' : 'Sign in'
  const cartIcon = useAnimationControls()

  // Wobble the cart icon each time something is added, to draw the eye to the cart.
  useEffect(() => {
    if (!lastAdded) return
    cartIcon.start({
      scale: [1, 1.3, 0.92, 1.08, 1],
      rotate: [0, -14, 12, -6, 0],
      transition: { duration: 0.6, ease },
    })
  }, [lastAdded, cartIcon])
  return (
    <header className="sticky top-0 z-40 bg-surface">
      <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 md:h-20 flex items-center gap-gutter-md md:gap-gutter-lg">
        <Link to="/" className="flex items-center gap-gutter-sm shrink-0 rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
          <img src="/images/705875a212.png" alt="Sangbe Tech home" className="w-10 h-10 md:w-11 md:h-11 rounded-full object-cover" />
          <span className="hidden sm:inline font-headline text-title-lg text-on-surface whitespace-nowrap">Sangbe Tech</span>
        </Link>

        <SiteSearch />

        <div className="flex items-center gap-gutter-md shrink-0">
          <Link to={accountTo} aria-label={accountLabel} className="hidden md:inline-flex items-center gap-gutter-xs font-label text-label-lg text-on-surface hover:text-accent transition-colors duration-state-change">
            <span className="material-symbols-outlined" aria-hidden="true">person</span>
            {!signedIn && <span>{accountLabel}</span>}
          </Link>
          <Link to={accountTo} aria-label={accountLabel} className="md:hidden inline-flex items-center justify-center w-10 h-10 text-on-surface">
            <span className="material-symbols-outlined" aria-hidden="true">person</span>
          </Link>
          <Link to="/cart" aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`} className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-on-surface hover:text-accent transition-colors duration-state-change">
              <motion.span animate={cartIcon} className="relative material-symbols-outlined" aria-hidden="true">
                shopping_cart
                {count > 0 && (
                  <motion.span
                    key={count}
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 16 }}
                    className="absolute -top-1.5 -right-2 min-w-[1.25rem] h-5 px-1 rounded-full bg-primary text-on-primary text-[11px] leading-5 text-center tabular-nums"
                  >
                    {count}
                  </motion.span>
                )}
              </motion.span>
              <span className="hidden md:inline">Cart</span>
            </Link>
        </div>
      </div>

      <nav aria-label="Categories" className="border-t border-surface-container">
        <ul className="max-w-7xl mx-auto px-2 md:px-6 py-2 grid grid-cols-4 gap-1 md:flex md:items-center md:gap-gutter-md">
          {categoryLinks.map((c) => (
            <li key={c.label} className="min-w-0 md:shrink-0">
              <Link
                to={c.slug ? `/shop?category=${c.slug}` : '/shop'}
                className="group flex flex-col md:flex-row items-center gap-1 md:gap-gutter-sm rounded-md px-1 py-1 md:pr-3 hover:bg-surface-container-low transition-colors duration-state-change focus-visible:outline-2 focus-visible:outline-primary"
              >
                <img src={c.image} alt="" className="w-10 h-10 md:w-10 md:h-10 rounded object-cover bg-surface-container-low" />
                <span className="font-label text-[12px] leading-tight md:text-label-lg text-on-surface text-center group-hover:text-accent transition-colors duration-state-change">{c.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
