import { createBrowserRouter } from 'react-router-dom'
import AppLayout from '../layouts/AppLayout'
import LoginPage from '../features/auth/LoginPage'
import { PlaceholderPage } from '../components/shared/PlaceholderPage'
import DashboardPage from '../features/dashboard/DashboardPage'
import StoreManagerDashboardPage from '../features/dashboard/store-manager/StoreManagerDashboardPage'

const routes = [
  { path: '/', title: 'Overview' },
  { path: '/members', title: 'Members' },
  { path: '/customers', title: 'Customers' },
  { path: '/suppliers', title: 'Suppliers' },
  { path: '/products', title: 'Products' },
  { path: '/purchases', title: 'Purchases' },
  { path: '/inventory', title: 'Inventory' },
  { path: '/sales', title: 'Sales' },
  { path: '/returns', title: 'Returns' },
  { path: '/payments', title: 'Payments' },
  { path: '/expenses', title: 'Expenses' },
  { path: '/employees', title: 'Employees' },
  { path: '/reports', title: 'Reports' },
  { path: '/notifications', title: 'Notifications' },
  { path: '/settings', title: 'Settings' },
]

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { path: '', element: <DashboardPage /> },
      { path: 'store-manager', element: <StoreManagerDashboardPage /> },
      ...routes.filter((r) => r.path !== '/').map((r) => ({
        path: r.path.slice(1),
        element: <PlaceholderPage title={r.title} />,
      })),
    ],
  },
])
