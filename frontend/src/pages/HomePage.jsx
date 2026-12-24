import { Link } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader.jsx'
import { formatGhs, store } from '../data/products.js'
import { useStore } from '../context/StoreContext.jsx'
import { useRef } from 'react'
import { motion, useScroll, useSpring, useTransform } from 'framer-motion'
import { ease } from '../lib/motion.js'
import { useCart } from '../context/CartContext.jsx'

const categories = [
  { name: 'Gaming', note: 'Consoles and controllers.', image: '/images/ps4-slim.png' },
  { name: 'Accessories', note: 'Cases, chargers, cables and peripherals.', image: '/images/category-accessories.jpg' },
  { name: 'Audio', note: 'Headphones and speakers for home, office and travel.', image: '/images/category-audio.jpg' },
]

const reasons = [
  ['Choice of condition', 'New, used and refurbished electronics, with the condition on each listing.'],
  ['Order from anywhere in Ghana', 'Browse devices online, compare configurations, and arrange delivery.'],
  ['Talk to a person', 'Direct assistance on WhatsApp and by phone for product questions and trade-ins.'],
  ['Delivery in Ghana', 'Coordinated delivery options across Accra and regional destinations.'],
]

function ProductCondition({ children }) {
  return <span className="font-label text-label-md text-on-surface-variant">{children}</span>
}

function Stars({ rating }) {
  return (
    <span className="flex items-center gap-1 text-on-surface">
      <span className="material-symbols-outlined text-body-md text-rating-gold" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">star</span>
      <span className="font-label text-label-md">{rating}</span>
    </span>
  )
}

export default function HomePage() {
  const { add } = useCart()
  const { products } = useStore()
  const heroRef = useRef(null)

  // Thin bar at the top of the page that fills as you scroll down, smoothed with a spring.
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 })

  // The hero photo moves slower than the page, so it drifts as you scroll past the banner.
  const { scrollYProgress: heroProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const heroY = useTransform(heroProgress, [0, 1], ['0%', '18%'])

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <motion.div
        aria-hidden="true"
        style={{ scaleX: progress }}
        className="fixed top-0 left-0 right-0 h-1 origin-left bg-primary z-50"
      />

      <div className="bg-primary text-on-primary px-6 py-2 text-center">
        <p className="font-label text-label-md">Welcome to Sangbe Tech, your technology store in Ghana.</p>
      </div>

      <SiteHeader />

      <main className="flex-1">
        {/* Hero: full banner, photo bleeds to the panel edge */}
        <section ref={heroRef} className="pt-gutter-md pb-section">
          <div className="max-w-7xl mx-auto px-4 md:px-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease }}
              className="grid grid-cols-1 lg:grid-cols-12 overflow-hidden rounded-lg bg-surface-container-low"
            >
              <div className="lg:col-span-6 flex flex-col justify-center gap-gutter-lg px-6 py-12 md:px-14 md:py-20">
                <h1 className="font-display text-display-lg text-on-surface text-balance">
                  Games and consoles,{' '}
                  <span className="text-primary">ready to play.</span>
                </h1>
                <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
                  Explore PlayStation, Xbox, controllers and accessories from Sangbe Tech, with prices in cedis.
                </p>
                <div className="flex flex-wrap items-center gap-gutter-md">
                  <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} className="inline-flex">
                    <Link to="/shop" className="inline-flex items-center gap-gutter-sm px-7 py-3.5 rounded bg-primary text-on-primary hover:bg-primary-hover">
                      <span className="font-label text-label-lg">Shop Now</span>
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_forward</span>
                    </Link>
                  </motion.div>
                  <Link to="/shop?category=gaming" className="inline-flex items-center justify-center px-7 py-3.5 rounded bg-surface text-primary hover:bg-surface-container transition-colors duration-state-change">
                    <span className="font-label text-label-lg">Explore Consoles</span>
                  </Link>
                </div>
                <ul className="flex flex-wrap items-center gap-x-gutter-xl gap-y-gutter-sm pt-gutter-md font-label text-label-md text-on-surface">
                  {[
                    ['sell', 'Clear prices in cedis'],
                    ['chat', 'Support on WhatsApp'],
                    ['local_shipping', 'Delivery across Ghana'],
                  ].map(([icon, text]) => (
                    <li key={text} className="flex items-center gap-gutter-xs">
                      <span className="material-symbols-outlined text-title-md text-primary" aria-hidden="true">{icon}</span>
                      {text}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="relative lg:col-span-6 min-h-[24rem] lg:min-h-[36rem]">
                <motion.img
                  src="/images/ps4-slim.png"
                  alt="PlayStation 4 Slim with two controllers"
                  initial={{ opacity: 0, scale: 1.05 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.8, ease }}
                  style={{ y: heroY }}
                  className="absolute inset-x-0 -top-[10%] h-[120%] w-full object-cover object-[center_35%]"
                />
              </div>
            </motion.div>
          </div>
        </section>

        {/* Categories: a list with a sticky heading, not a grid of identical tiles */}
        <section id="categories" className="py-section bg-surface-container-low">
          <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
            <div className="lg:col-span-4 lg:sticky lg:top-28 self-start flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-lg text-on-surface text-balance">Shop by category</h2>
              <p className="font-body text-body-md text-on-surface-variant max-w-prose">
                Five departments, from consoles to accessories.
              </p>
            </div>
            <ul className="lg:col-span-8 flex flex-col gap-gutter-xl">
              {categories.map((c, i) => (
                <motion.li
                  key={c.name}
                  initial={{ opacity: 0, x: -40 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.6, ease, delay: i * 0.1 }}
                >
                  <Link to="/shop" className="group grid grid-cols-[1fr_auto] sm:grid-cols-[1fr_144px] items-center gap-gutter-lg">
                    <div className="flex flex-col gap-gutter-xs">
                      <span className="font-headline text-headline-sm text-on-surface group-hover:text-primary transition-colors duration-state-change">{c.name}</span>
                      <span className="font-body text-body-md text-on-surface-variant">{c.note}</span>
                    </div>
                    <img src={c.image} alt="" className="w-28 h-20 sm:w-36 sm:h-24 rounded object-contain bg-white p-1" />
                  </Link>
                </motion.li>
              ))}
            </ul>
          </div>
        </section>

        {/* Products: the real catalogue, shown on the homepage */}
        <section id="products" className="py-section bg-surface">
          <div className="max-w-7xl mx-auto px-6 flex flex-col gap-gutter-xl">
            <div className="flex flex-wrap items-end justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs max-w-2xl">
                <h2 className="font-headline text-headline-lg text-on-surface text-balance">Consoles and games</h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  Prices in cedis, from Sangbe Tech. Confirm availability before you order.
                </p>
              </div>
              <Link to="/shop" className="font-label text-label-lg text-accent underline decoration-2 underline-offset-4 hover:text-accent-hover transition-colors duration-state-change">
                View all products
              </Link>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-3 gap-gutter-sm sm:gap-gutter-lg">
              {[...products].reverse().slice(0, 6).map((p, i) => (
                <motion.article
                  key={p.slug}
                  initial={{ opacity: 0, y: 64, scale: 0.94 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.7, ease, delay: (i % 3) * 0.12 }}
                  whileHover={{ y: -4 }}
                  className="h-full rounded bg-surface overflow-hidden flex flex-col hover:shadow-md"
                >
                  <div className="relative aspect-square bg-white overflow-hidden">
                    <Link to={`/product/${p.slug}`} className="block w-full h-full">
                      <img src={p.image} alt={p.shortName} className="w-full h-full object-contain object-center" />
                    </Link>
                    <motion.button type="button" onClick={() => add(p.slug, 1)} aria-label={`Add ${p.shortName} to cart`} whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.9 }} className="absolute top-2 right-2 sm:top-3 sm:right-3 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-surface text-primary shadow-md hover:bg-primary hover:text-on-primary inline-flex items-center justify-center focus-visible:outline-2 focus-visible:outline-accent">
                      <span className="material-symbols-outlined text-[18px] sm:text-[24px]" aria-hidden="true">add</span>
                    </motion.button>
                  </div>
                  <div className="p-2.5 sm:p-gutter-md flex flex-col gap-1 sm:gap-gutter-sm flex-1 justify-between">
                    <h3 className="font-title text-body-sm sm:text-title-md text-on-surface line-clamp-2">
                      <Link to={`/product/${p.slug}`} className="hover:text-accent">{p.name}</Link>
                    </h3>
                    <p className="font-mono text-body-md sm:text-title-md text-on-surface tabular-nums">{formatGhs(p.price)}</p>
                  </div>
                </motion.article>
              ))}
            </div>
          </div>
        </section>

        {/* Why: plain statements, no icons */}
        <section className="py-section bg-surface">
          <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
            <h2 className="lg:col-span-4 font-headline text-headline-lg text-on-surface text-balance">Why buy from Sangbe Tech</h2>
            <dl className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-x-gutter-xl gap-y-gutter-xl">
              {reasons.map(([title, body]) => (
                <div key={title} className="flex flex-col gap-gutter-sm">
                  <dt className="font-title text-title-lg text-on-surface">{title}</dt>
                  <dd className="font-body text-body-md text-on-surface-variant">{body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* One quote, set large. Placeholder, as the design states. */}
        <section className="py-section bg-surface-container-low">
          <figure className="max-w-4xl mx-auto px-6 flex flex-col gap-gutter-lg">
            <blockquote className="font-display text-headline-md text-on-surface text-pretty">
              <span aria-hidden="true">“</span>Smooth phone upgrade, and clear answers on WhatsApp before I paid.<span aria-hidden="true">”</span>
            </blockquote>
            <figcaption className="font-body text-body-sm text-on-surface-variant">
              Sample review placeholder, shown to illustrate layout. Customer Profile 1, Accra.
            </figcaption>
          </figure>
        </section>

        <section className="py-section-sm bg-surface">
          <div className="max-w-7xl mx-auto px-6 flex flex-col lg:flex-row items-start lg:items-end justify-between gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs max-w-xl">
              <h2 className="font-headline text-headline-md text-on-surface">Stay updated with Sangbe Tech</h2>
              <p className="font-body text-body-md text-on-surface-variant">Updates about new arrivals, promotions and exclusive offers.</p>
            </div>
            <form onSubmit={(e) => e.preventDefault()} className="flex flex-col sm:flex-row gap-gutter-sm w-full lg:w-auto">
              <label htmlFor="newsletter-email" className="sr-only">Email address</label>
              <input
                id="newsletter-email"
                type="email"
                autoComplete="email"
                required
                className="w-full sm:w-80 rounded border border-outline-variant bg-surface px-4 py-3 font-body text-body-md text-on-surface placeholder:text-outline-text focus:border-primary focus:outline-2 focus:outline-offset-0 focus:outline-primary"
              />
              <button type="submit" className="inline-flex items-center justify-center px-6 py-3 rounded bg-primary text-on-primary hover:bg-primary-hover transition-colors duration-state-change shrink-0">
                <span className="font-label text-label-lg">Subscribe</span>
              </button>
            </form>
          </div>
        </section>
      </main>

      <footer className="bg-dark-surface text-on-dark-surface pt-section pb-10">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter-xl">
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <img src="/images/705875a212.png" alt="Sangbe Tech logo" className="w-11 h-11 rounded-full object-cover" />
              <span className="font-headline text-title-lg">Sangbe Tech</span>
            </div>
            <p className="font-body text-body-md text-on-dark-surface-variant max-w-xs">
              A gaming and electronics retailer in Ghana for consoles, games and accessories.
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-col gap-gutter-sm">
            <span className="font-title text-title-md">Shop</span>
            <Link to="/shop" className="font-body text-body-md text-on-dark-surface-variant hover:text-on-dark-surface">All products</Link>
            <Link to="/orders" className="font-body text-body-md text-on-dark-surface-variant hover:text-on-dark-surface">Track an order</Link>
          </nav>
          <nav aria-label="Company" className="flex flex-col gap-gutter-sm">
            <span className="font-title text-title-md">Company</span>
            <Link to="/about" className="font-body text-body-md text-on-dark-surface-variant hover:text-on-dark-surface">About us</Link>
            <Link to="/contact" className="font-body text-body-md text-on-dark-surface-variant hover:text-on-dark-surface">Contact</Link>
            <Link to="/login" className="font-body text-body-md text-on-dark-surface-variant hover:text-on-dark-surface">Sign in</Link>
          </nav>
          <div className="flex flex-col gap-gutter-md">
            <span className="font-title text-title-md">Talk to us</span>
            <a href={store.whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex w-fit items-center gap-gutter-sm px-4 py-2.5 rounded bg-surface text-on-surface hover:bg-surface-container transition-colors duration-state-change">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">chat</span>
              <span className="font-label text-label-lg">Chat on WhatsApp</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
