import { Menu, Bell, User } from 'lucide-react'
import { useLocation } from 'react-router-dom'

const titles: Record<string, string> = {
  '/': 'Overview',
  '/members': 'Members',
  '/customers': 'Customers',
  '/suppliers': 'Suppliers',
  '/products': 'Products',
  '/purchases': 'Purchases',
  '/inventory': 'Inventory',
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
        <button type="button" className="inline-flex h-9 w-9 items-center justify-center rounded-md text-text-secondary hover:bg-background" aria-label="Notifications">
          <Bell className="h-5 w-5" />
        </button>
        <button type="button" className="inline-flex h-9 w-9 items-center justify-center rounded-md text-text-secondary hover:bg-background" aria-label="User profile">
          <User className="h-5 w-5" />
        </button>
      </div>
    </header>
  )
}
