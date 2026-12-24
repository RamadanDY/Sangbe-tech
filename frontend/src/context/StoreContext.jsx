import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api.js'

// Shared store for the storefront and the admin. Data comes from the Postgres-backed API.
const StoreContext = createContext(null)

export function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

export function StoreProvider({ children }) {
  const [products, setProducts] = useState([])
  const [productsLoaded, setProductsLoaded] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [orders, setOrders] = useState([])

  const refreshProducts = useCallback(async () => {
    try {
      const data = await api('/products')
      setProducts(data.products)
      setLoadError('')
    } catch (err) {
      setLoadError(err.message)
    } finally {
      setProductsLoaded(true)
    }
  }, [])

  useEffect(() => {
    refreshProducts()
  }, [refreshProducts])

  // Admin only: loads every order from the server.
  const refreshOrders = useCallback(async () => {
    const data = await api('/admin/orders', { admin: true })
    setOrders(data.orders)
    return data.orders
  }, [])

  const value = useMemo(() => {
    const findBySlug = (slug) => products.find((p) => p.slug === slug)

    // Adds a product when its slug is new, otherwise updates it. Throws with the server's message on failure.
    const saveProduct = async (product) => {
      const exists = products.some((p) => p.slug === product.slug)
      const data = exists
        ? await api(`/admin/products/${product.slug}`, {
            method: 'PUT',
            body: Object.fromEntries(Object.entries(product).filter(([k]) => k !== 'slug')),
            admin: true,
          })
        : await api('/admin/products', { method: 'POST', body: product, admin: true })
      setProducts((list) =>
        exists ? list.map((p) => (p.slug === data.product.slug ? data.product : p)) : [...list, data.product],
      )
      return data.product
    }

    const deleteProduct = async (slug) => {
      await api(`/admin/products/${slug}`, { method: 'DELETE', admin: true })
      setProducts((list) => list.filter((p) => p.slug !== slug))
    }

    // Sends only slugs and quantities. The server sets the prices and checks stock.
    const placeOrder = async ({ customer, lines, paystackReference }) => {
      const data = await api('/orders', {
        method: 'POST',
        customer: true,
        body: {
          customer,
          lines: lines.map((l) => ({ slug: l.slug, qty: l.qty })),
          paystackReference,
        },
      })
      refreshProducts()
      return data.order
    }

    const updateOrderStatus = async (id, status) => {
      const data = await api(`/admin/orders/${id}`, { method: 'PATCH', body: { status }, admin: true })
      setOrders((list) => list.map((o) => (o.id === id ? data.order : o)))
    }

    return {
      products,
      productsLoaded,
      loadError,
      findBySlug,
      saveProduct,
      deleteProduct,
      refreshProducts,
      orders,
      refreshOrders,
      placeOrder,
      updateOrderStatus,
    }
  }, [products, productsLoaded, loadError, orders, refreshProducts, refreshOrders])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}
