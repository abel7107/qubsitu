import { createBrowserRouter, Navigate } from 'react-router-dom'
import AppLayout from '../layouts/AppLayout'
import LoginPage from '../features/auth/LoginPage'
import { PrivateRoute } from '../components/shared/PrivateRoute'
import { PlaceholderPage } from '../components/shared/PlaceholderPage'
import DashboardPage from '../features/dashboard/DashboardPage'
import NotificationsPage from '../features/notifications/NotificationsPage'
import ReportsPage from '../features/reports/ReportsPage'
import EmployeeManagementPage from '../features/employees/EmployeeManagementPage'
import SettingsPage from '../features/settings/SettingsPage'
import StockInPage from '../features/stock/pages/StockInPage'
import StockOutPage from '../features/stock/pages/StockOutPage'
import StockMovementsPage from '../features/stock/pages/StockMovementsPage'
import PurchaseManagementPage from '../features/purchases/pages/PurchaseManagementPage'
import NewPurchasePage from '../features/purchases/pages/NewPurchasePage'
import PurchaseDetailsPage from '../features/purchases/pages/PurchaseDetailsPage'
import InventoryDetailsPage from '../features/inventory/pages/InventoryDetailsPage'
import InventoryOverviewPage from '../features/inventory/pages/InventoryOverviewPage'
import LowStockPage from '../features/inventory/pages/LowStockPage'
import AdjustmentsPage from '../features/inventory/pages/AdjustmentsPage'
import SalesListPage from '../features/sales/pages/SalesListPage'
import SaleDetailsPage from '../features/sales/pages/SaleDetailsPage'
import NewSalePage from '../features/sales/pages/NewSalePage'
import ProductListPage from '../features/products/pages/ProductListPage'
import ProductDetailsPage from '../features/products/pages/ProductDetailsPage'
import CategoryListPage from '../features/product-categories/CategoryListPage'
import MembersPage from '../features/parties/pages/MembersPage'
import PartiesPage from '../features/parties/pages/PartiesPage'
import CustomersPage from '../features/parties/pages/CustomersPage'
import SuppliersPage from '../features/parties/pages/SuppliersPage'
import PartyProfilePage from '../features/parties/pages/PartyProfilePage'
import StoreManagerDashboardPage from '../features/dashboard/store-manager/StoreManagerDashboardPage'
import ExpenseRecordsPage from '../features/expenses/ExpenseRecordsPage'

const routes = [
  { path: '/', title: 'Overview' },
  { path: '/members', title: 'Members' },
  { path: '/customers', title: 'Customers' },
  { path: '/suppliers', title: 'Suppliers' },
  { path: '/returns', title: 'Returns' },
  { path: '/payments', title: 'Payments' },
]

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    path: '/',
    element: <PrivateRoute />,
    children: [
      {
        path: '',
        element: <AppLayout />,
        children: [
          { path: '', element: <DashboardPage /> },
      { path: 'store-manager', element: <StoreManagerDashboardPage /> },
      { path: 'stock/in', element: <StockInPage /> },
      { path: 'stock/out', element: <StockOutPage /> },
      { path: 'stock/movements', element: <StockMovementsPage /> },
      { path: 'stock/adjustments', element: <AdjustmentsPage /> },
      { path: 'purchases/suppliers', element: <Navigate to='/purchases' replace /> },
      { path: 'purchases/history', element: <Navigate to='/purchases' replace /> },
      { path: 'expenses', element: <ExpenseRecordsPage /> },
      { path: 'employees', element: <EmployeeManagementPage /> },
      { path: 'notifications', element: <NotificationsPage /> },
      { path: 'reports', element: <ReportsPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'purchases', element: <PurchaseManagementPage /> },
      { path: 'purchases/new', element: <NewPurchasePage /> },
      { path: 'purchases/:id', element: <PurchaseDetailsPage /> },
      { path: 'inventory', element: <InventoryOverviewPage /> },
      { path: 'inventory/:productId', element: <InventoryDetailsPage /> },
      { path: 'inventory/low-stock', element: <LowStockPage /> },
      { path: 'inventory/adjustments', element: <Navigate to='/stock/adjustments' replace /> },
      { path: 'sales', element: <SalesListPage /> },
      { path: 'sales/new', element: <NewSalePage /> },
      { path: 'sales/:id', element: <SaleDetailsPage /> },
      { path: 'products', element: <ProductListPage /> },
      { path: 'products/:id', element: <ProductDetailsPage /> },
      { path: 'product-categories', element: <CategoryListPage /> },
      { path: 'parties', element: <PartiesPage /> },
      { path: 'parties/members', element: <MembersPage /> },
      { path: 'parties/customers', element: <CustomersPage /> },
      { path: 'parties/suppliers', element: <SuppliersPage /> },
      { path: 'parties/profile/:id', element: <PartyProfilePage /> },
      ...routes.filter((r) => r.path !== '/').map((r) => ({
        path: r.path.slice(1),
        element: <PlaceholderPage title={r.title} />,
      })),
        ],
      },
    ],
  },
])
