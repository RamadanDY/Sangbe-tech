import { store } from '../data/products.js'

// Customer details are kept on this device only, to fill in checkout faster. There are no customer accounts yet.
const KEY = 'sangbe-customer'

export function loadCustomer() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) || 'null')
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function saveCustomer(details) {
  window.localStorage.setItem(KEY, JSON.stringify(details))
}

// WhatsApp link with the order already written out, so the shop sees it and can confirm payment.
export function whatsappOrderUrl(order) {
  const items = order.lines.map((l) => `${l.qty} x ${l.name}`).join(', ')
  const text = `Hello Sangbe Tech, I placed order ${order.id} (total GH₵ ${order.total.toLocaleString('en-GH')}). Items: ${items}. Name: ${order.customer.name}.`
  return `${store.whatsapp}?text=${encodeURIComponent(text)}`
}
