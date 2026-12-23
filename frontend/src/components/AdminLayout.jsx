import { NavLink, useNavigate } from 'react-router-dom'
import { adminToken, api } from '../lib/api.js'

export const orderStatuses = ['Pending', 'Confirmed', 'Ready', 'Completed', 'Cancelled']

export const fieldClass =
  'rounded border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-outline-text focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none'

const links = [
  { to: '/admin', label: 'Dashboard', icon: 'dashboard', end: true },
  { to: '/admin/products', label: 'Products', icon: 'inventory_2' },
  { to: '/admin/products/new', label: 'Add product', icon: 'add_box' },
  { to: '/admin/orders', label: 'Orders', icon: 'receipt_long' },
  { to: '/admin/finance', label: 'Finance', icon: 'payments' },
  { to: '/admin/sales', label: 'Sales report', icon: 'bar_chart' },
  { to: '/admin/delivery', label: 'Delivery areas', icon: 'local_shipping' },
  { to: '/admin/users', label: 'Admins', icon: 'manage_accounts' },
]

const linkClass = ({ isActive }) =>
  `flex items-center gap-gutter-sm px-3 py-2.5 rounded font-label text-label-md transition-colors duration-state-change ${
    isActive ? 'bg-primary text-on-primary' : 'text-on-dark-surface-variant hover:text-on-dark-surface'
  }`

// Shared frame for every admin page: dark sidebar on desktop, a compact nav bar on phones.
export default function AdminLayout({ title, actions, children }) {
  const navigate = useNavigate()
  const signOut = async () => {
    try {
      await api('/admin/logout', { method: 'POST', admin: true })
    } catch {
      // Even if the server is unreachable, this browser should forget the session.
    }
    adminToken.clear()
    navigate('/admin/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-surface-container-low text-on-surface font-body flex flex-col md:flex-row">
      <aside className="bg-dark-surface text-on-dark-surface md:w-60 md:min-h-screen md:sticky md:top-0 md:self-start flex flex-col gap-gutter-md p-gutter-md">
        <NavLink to="/" className="font-headline text-title-lg text-on-dark-surface px-3 py-1">
          Sangbe Tech <span className="font-body text-body-sm text-on-dark-surface-variant">Admin</span>
        </NavLink>
        <nav aria-label="Admin" className="flex md:flex-col gap-1 overflow-x-auto">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={linkClass}>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">{l.icon}</span>
              <span className="whitespace-nowrap">{l.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="md:mt-auto flex md:flex-col gap-1">
          <NavLink to="/shop" className="px-3 py-2.5 font-label text-label-md text-on-dark-surface-variant hover:text-on-dark-surface">
            View shop →
          </NavLink>
          <button type="button" onClick={signOut} className="px-3 py-2.5 text-left font-label text-label-md text-on-dark-surface-variant hover:text-on-dark-surface">
            Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-gutter-lg md:p-section-sm flex flex-col gap-gutter-lg">
        <header className="flex flex-wrap items-end justify-between gap-gutter-md">
          <h1 className="font-headline text-headline-md text-on-surface">{title}</h1>
          {actions}
        </header>
        {children}
      </main>
    </div>
  )
}
