import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useStore } from './StoreContext.jsx'

const CartContext = createContext(null)
const STORAGE_KEY = 'sangbe-cart'

function readStored() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((i) => i && typeof i.slug === 'string' && i.qty > 0) : []
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const { findBySlug } = useStore()
  const [items, setItems] = useState(readStored)
  // Records the latest add so the header and toast can react to it.
  const [lastAdded, setLastAdded] = useState(null)

  // Save the cart whenever its items change, so a refresh keeps it.
  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items])

  const value = useMemo(() => {
    const add = (slug, qty = 1) => {
      setLastAdded({ slug, id: Date.now() })
      setItems((list) => {
        const found = list.find((i) => i.slug === slug)
        if (found) return list.map((i) => (i.slug === slug ? { ...i, qty: i.qty + qty } : i))
        return [...list, { slug, qty }]
      })
    }
    const setQty = (slug, qty) =>
      setItems((list) => (qty <= 0 ? list.filter((i) => i.slug !== slug) : list.map((i) => (i.slug === slug ? { ...i, qty } : i))))
    const remove = (slug) => setItems((list) => list.filter((i) => i.slug !== slug))
    const clear = () => setItems([])

    const lines = items
      .map((i) => ({ ...i, product: findBySlug(i.slug) }))
      .filter((l) => l.product)
    const count = lines.reduce((sum, l) => sum + l.qty, 0)
    const subtotal = lines.reduce((sum, l) => sum + l.qty * l.product.price, 0)

    return { items, lines, count, subtotal, lastAdded, add, setQty, remove, clear }
  }, [items, lastAdded, findBySlug])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}
