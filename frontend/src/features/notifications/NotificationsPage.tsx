import { useState } from 'react'
import { Button, Card, Badge } from '../../components/ui'
import { initialNotifications } from './data/demoData'

export default function NotificationsPage() {
  const [items, setItems] = useState(initialNotifications)
  const [filter, setFilter] = useState('all')
  const [category, setCategory] = useState('all')

  const filtered = items.filter((n) => {
    const readOk = filter === 'all' || (filter === 'unread' ? !n.read : n.read)
    const catOk = category === 'all' || n.category === category
    return readOk && catOk
  })
  const unreadCount = items.filter((n) => !n.read).length

  const markRead = (id: string) => setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
  const markUnread = (id: string) => setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: false } : n)))
  const markAllRead = () => setItems((prev) => prev.map((n) => ({ ...n, read: true })))

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div><h1 className="text-2xl font-semibold text-text-primary">Notifications</h1><p className="text-text-secondary">Stay informed about important cooperative activities. Demo data</p></div>
        <div className="flex items-center gap-2">
          <Badge variant="info">Unread: {unreadCount}</Badge>
          <Button variant="secondary" onClick={markAllRead}>Mark All as Read</Button>
        </div>
      </div>
      <Card className="p-4">
        <div className="mb-4 flex flex-col gap-2 md:flex-row">
          <select className="h-10 rounded-md border border-border bg-surface px-3 text-sm" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All Notifications</option>
            <option value="unread">Unread</option>
            <option value="read">Read</option>
          </select>
          <select className="h-10 rounded-md border border-border bg-surface px-3 text-sm" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="all">All categories</option>
            {['Inventory', 'Sales', 'Purchasing', 'Expense', 'Payment', 'Employee'].map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        {filtered.length === 0 ? (
          <p className="text-sm text-text-secondary">No notifications available.</p>
        ) : (
          <ul className="space-y-3">
            {filtered.map((n) => (
              <li key={n.id} className="rounded-md border border-border p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-text-primary">{n.title}</p>
                    <p className="text-sm text-text-secondary">{n.description}</p>
                    <p className="mt-1 text-xs text-text-secondary">{n.category} • {n.date}{n.reference ? ` • ${n.reference}` : ''}</p>
                  </div>
                  <Badge variant={n.read ? 'default' : 'info'}>{n.read ? 'Read' : 'Unread'}</Badge>
                </div>
                <div className="mt-2 flex gap-2">
                  {!n.read && <Button size="sm" variant="secondary" onClick={() => markRead(n.id)}>Mark read</Button>}
                  {n.read && <Button size="sm" variant="secondary" onClick={() => markUnread(n.id)}>Mark unread</Button>}
                  {n.module && <Button size="sm" variant="ghost" onClick={() => window.location.assign(n.module!)}>Open</Button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
