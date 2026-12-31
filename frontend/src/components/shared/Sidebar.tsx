import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Users, Package, ShoppingCart,
  ShoppingBag, Building2, History,
  Receipt, RotateCcw, CreditCard, Wallet, UserCog, BarChart3,
  Bell, Settings, ClipboardList, AlertTriangle,
} from 'lucide-react'

interface NavItem { label: string; path: string; icon: typeof LayoutDashboard }
interface Group { title: string; items: NavItem[] }

const groups: Group[] = [
  { title: 'Overview', items: [{ label: 'Overview', path: '/', icon: LayoutDashboard }] },
  { title: 'Parties', items: [
    { label: 'Parties', path: '/parties', icon: Users },
    { label: 'Members', path: '/parties/members', icon: Users },
    { label: 'Customers', path: '/parties/customers', icon: ShoppingBag },
    { label: 'Suppliers', path: '/parties/suppliers', icon: Building2 },
  ]},
  { title: 'Stock Management', items: [
    { label: 'Inventory Balances', path: '/inventory', icon: BarChart3 },
    { label: 'Low Stock', path: '/inventory/low-stock', icon: AlertTriangle },
    { label: 'Adjustments', path: '/inventory/adjustments', icon: ClipboardList },
    { label: 'Stock In', path: '/stock/in', icon: Package },
    { label: 'Stock Out', path: '/stock/out', icon: Package },
    { label: 'Stock Movements', path: '/stock/movements', icon: Package },
  ]},
  { title: 'Purchasing Management', items: [
    { label: 'Supplier Purchases', path: '/purchases/suppliers', icon: ShoppingCart },
    { label: 'Purchase History', path: '/purchases/history', icon: History },
  ]},
  { title: 'Inventory', items: [
    { label: 'Products', path: '/products', icon: Package },
    { label: 'Categories', path: '/product-categories', icon: ClipboardList },
    { label: 'Sales', path: '/sales', icon: Receipt },
    { label: 'Returns', path: '/returns', icon: RotateCcw },
  ]},
  { title: 'Finance', items: [
    { label: 'Payments', path: '/payments', icon: CreditCard },
    { label: 'Expenses', path: '/expenses', icon: Wallet },
  ]},
  { title: 'Administration', items: [
    { label: 'Employees', path: '/employees', icon: UserCog },
    { label: 'Reports', path: '/reports', icon: BarChart3 },
    { label: 'Notifications', path: '/notifications', icon: Bell },
    { label: 'Settings', path: '/settings', icon: Settings },
  ]},
]

interface Props {
  collapsed: boolean
  onNavigate?: () => void
}

export function Sidebar({ collapsed, onNavigate }: Props) {
  return (
    <nav className="flex h-full flex-col gap-4 overflow-y-auto p-3">
      <div className={`flex items-center gap-2 px-2 py-3 ${collapsed ? 'justify-center' : ''}`}>
        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-white">
          <Package className="h-5 w-5" />
        </div>
        {!collapsed && (
          <div>
            <div className="text-sm font-semibold text-text-primary">Qubsitu</div>
            <div className="text-xs text-text-secondary">Cooperative IMS</div>
          </div>
        )}
      </div>
      {groups.map((group) => (
        <div key={group.title} className="space-y-1">
          {!collapsed && <div className="px-2 text-xs font-medium uppercase tracking-wide text-text-secondary">{group.title}</div>}
          {group.items.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/parties'}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-md px-2 py-2 text-sm transition-colors ${collapsed ? 'justify-center' : ''} ${
                    isActive ? 'bg-primary text-white' : 'text-text-primary hover:bg-background'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            )
          })}
        </div>
      ))}
    </nav>
  )
}
