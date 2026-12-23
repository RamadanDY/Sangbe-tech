import { useEffect, useState } from 'react'
import AdminLayout, { fieldClass } from '../components/AdminLayout.jsx'
import { api } from '../lib/api.js'

const dateFormat = new Intl.DateTimeFormat('en-GH', { day: 'numeric', month: 'short', year: 'numeric' })

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [me, setMe] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [notice, setNotice] = useState({ type: '', text: '' })
  const [newUser, setNewUser] = useState({ username: '', password: '' })
  const [passwords, setPasswords] = useState({})

  const load = async () => {
    const [list, who] = await Promise.all([api('/admin/users', { admin: true }), api('/admin/me', { admin: true })])
    setUsers(list.users)
    setMe(who.username)
  }

  useEffect(() => {
    load()
      .catch((err) => setNotice({ type: 'error', text: err.message }))
      .finally(() => setLoaded(true))
  }, [])

  // Runs a change, then reloads the list. Shows the server's message on failure.
  const run = async (action, success) => {
    setNotice({ type: '', text: '' })
    try {
      await action()
      await load()
      if (success) setNotice({ type: 'ok', text: success })
    } catch (err) {
      setNotice({ type: 'error', text: err.message })
    }
  }

  const addUser = (e) => {
    e.preventDefault()
    run(
      async () => {
        await api('/admin/users', { method: 'POST', body: newUser, admin: true })
        setNewUser({ username: '', password: '' })
      },
      `Added ${newUser.username.trim().toLowerCase()}. They can sign in now.`,
    )
  }

  const changePassword = (username) =>
    run(async () => {
      await api(`/admin/users/${username}/password`, { method: 'PUT', body: { password: passwords[username] || '' }, admin: true })
      setPasswords((p) => ({ ...p, [username]: '' }))
    }, `Password changed for ${username}. They have been signed out everywhere.`)

  const removeUser = (username) => {
    if (!window.confirm(`Remove admin "${username}"? They will lose access immediately.`)) return
    run(() => api(`/admin/users/${username}`, { method: 'DELETE', admin: true }), `Removed ${username}.`)
  }

  return (
    <AdminLayout title="Admin accounts">
      {notice.text && (
        <p role={notice.type === 'error' ? 'alert' : 'status'} className={`font-body text-body-md ${notice.type === 'error' ? 'text-error' : 'text-success'}`}>
          {notice.text}
        </p>
      )}

      <section className="rounded-lg bg-surface p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-lg text-on-surface">Add an admin</h2>
        <form onSubmit={addUser} className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-gutter-sm items-end">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">Username</span>
            <input type="text" required value={newUser.username} onChange={(e) => setNewUser({ ...newUser, username: e.target.value })} autoComplete="off" className={fieldClass} />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">Temporary password (10+ characters)</span>
            <input type="password" required minLength={10} value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} autoComplete="new-password" className={fieldClass} />
          </label>
          <button type="submit" className="px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg">Add admin</button>
        </form>
      </section>

      <section className="rounded-lg bg-surface p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-lg text-on-surface">Current admins</h2>
        {!loaded ? (
          <p className="font-body text-body-md text-on-surface-variant">Loading…</p>
        ) : (
          <ul className="flex flex-col">
            {users.map((u) => (
              <li key={u.username} className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-sm py-4 border-t border-surface-container first:border-t-0">
                <div className="flex flex-col min-w-0">
                  <span className="font-title text-title-md text-on-surface">
                    {u.username} {u.username === me && <span className="font-body text-body-sm text-on-surface-variant">(you)</span>}
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">Added {dateFormat.format(new Date(u.createdAt))}</span>
                </div>
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <label className="flex items-center gap-2">
                    <span className="sr-only">New password for {u.username}</span>
                    <input
                      type="password"
                      placeholder="New password"
                      value={passwords[u.username] || ''}
                      onChange={(e) => setPasswords((p) => ({ ...p, [u.username]: e.target.value }))}
                      autoComplete="new-password"
                      className={`${fieldClass} py-1.5 w-44`}
                    />
                  </label>
                  <button type="button" onClick={() => changePassword(u.username)} className="font-label text-label-md text-accent underline underline-offset-4">Change password</button>
                  {u.username !== me && (
                    <button type="button" onClick={() => removeUser(u.username)} className="font-label text-label-md text-error underline underline-offset-4">Remove</button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AdminLayout>
  )
}
