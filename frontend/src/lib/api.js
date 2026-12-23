// Small fetch wrapper for the Sangbe Tech API. In development Vite forwards /api to the backend.
const ADMIN_TOKEN_KEY = 'sangbe-admin-token'
const CUSTOMER_TOKEN_KEY = 'sangbe-customer-token'

export const adminToken = {
  get: () => window.localStorage.getItem(ADMIN_TOKEN_KEY),
  set: (token) => window.localStorage.setItem(ADMIN_TOKEN_KEY, token),
  clear: () => window.localStorage.removeItem(ADMIN_TOKEN_KEY),
}

export const customerToken = {
  get: () => window.localStorage.getItem(CUSTOMER_TOKEN_KEY),
  set: (token) => window.localStorage.setItem(CUSTOMER_TOKEN_KEY, token),
  clear: () => window.localStorage.removeItem(CUSTOMER_TOKEN_KEY),
}

// `admin: true` sends the admin session; `customer: true` sends the shopper's session, if signed in.
export async function api(path, { method = 'GET', body, admin = false, customer = false } = {}) {
  const headers = {}
  if (body !== undefined) headers['content-type'] = 'application/json'
  const token = admin ? adminToken.get() : customer ? customerToken.get() : null
  if (token) headers.authorization = `Bearer ${token}`

  let res
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('We could not reach the server. Check your connection and try again.')
  }

  if (res.status === 204) return null
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.error || 'Something went wrong. Please try again.')
    err.status = res.status
    throw err
  }
  return data
}
