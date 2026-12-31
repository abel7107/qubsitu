import { useState } from 'react'
import { Menu, Bell, User, LogOut } from 'lucide-react'
import { useLocation, Link, useNavigate } from 'react-router-dom'
import { initialNotifications } from '../../features/notifications/data/demoData'
import { useAuth } from '../../contexts/authContext'

const titles: Record<string, string> = {
  '/': 'Overview',
  '/members': 'Members',
  '/customers': 'Customers',
  '/suppliers': 'Suppliers',
  '/products': 'Products',
  '/purchases': 'Purchases',
  '/inventory': 'Stock Movements',
  '/sales': 'Sales',
  '/returns': 'Returns',
  '/payments': 'Payments',
  '/expenses': 'Expenses',
  '/employees': 'Employees',
  '/reports': 'Reports',
  '/notifications': 'Notifications',
  '/settings': 'Settings',
}

interface Props {
  onToggleSidebar: () => void
}

export function Topbar({ onToggleSidebar }: Props) {
  const location = useLocation()
  const title = titles[location.pathname] ?? 'Qubsitu'
  const [open, setOpen] = useState(false)
  const unread = initialNotifications.filter((n) => !n.read).length
  const { logout, isLoading } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <header className="flex h-14 items-center justify-between border-b border-border bg-surface px-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md text-text-primary hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          aria-label="Toggle sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h2 className="text-base font-semibold text-text-primary">{title}</h2>
      </div>
      <div className="flex items-center gap-2">
        <div className="relative">
          <button type="button" onClick={() => setOpen((v) => !v)} className="inline-flex h-9 w-9 items-center justify-center rounded-md text-text-secondary hover:bg-background" aria-label="Notifications">
            <Bell className="h-5 w-5" />
            {unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-error px-1 text-[10px] text-white">{unread}</span>}
          </button>
          {open && (
            <div className="absolute right-0 top-11 z-50 w-72 rounded-lg border border-border bg-surface p-3 shadow-md">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-semibold">Notifications</span>
                <Link to="/notifications" onClick={() => setOpen(false)} className="text-sm text-primary">View all</Link>
              </div>
              <ul className="space-y-2">
                {initialNotifications.slice(0,3).map((n) => (
                  <li key={n.id} className="text-sm">
                    <p className="font-medium">{n.title}</p>
                    <p className="text-text-secondary">{n.description}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <button type="button" className="inline-flex h-9 w-9 items-center justify-center rounded-md text-text-secondary hover:bg-background" aria-label="User profile">
          <User className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={isLoading}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md text-text-secondary hover:bg-background"
          aria-label="Sign out"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </div>
    </header>
  )
}
