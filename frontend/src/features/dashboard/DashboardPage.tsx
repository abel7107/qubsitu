import {
  Users, UserCircle, Truck, Package, Warehouse, Receipt, ShoppingCart, CreditCard,
} from 'lucide-react'
import { Badge, Card } from '../../components/ui'
import { kpis, lowStock, approvals, recentTransactions } from './data/demoData'

const icons = [Users, UserCircle, Truck, Package, Warehouse, Receipt, ShoppingCart, CreditCard]

export default function DashboardPage() {
  const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-2xl font-semibold text-text-primary">Overview</h1>
            <p className="text-text-secondary">Cooperative operational overview.</p>
          </div>
          <span className="rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-medium text-warning">Demo data</span>
        </div>
        <p className="text-sm text-text-secondary">{today}</p>
      </div>

      <div className="kpi-grid flex flex-wrap gap-3">
        {kpis.map((kpi, i) => {
          const Icon = icons[i]
          return (
            <Card key={kpi.label} className="flex min-h-[112px] flex-col justify-between p-4 min-w-0">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-text-secondary break-words">{kpi.label}</p>
                <Icon className="h-5 w-5 text-primary" />
              </div>
              <p className="mt-3 text-2xl font-semibold text-text-primary break-words">{kpi.value}</p>
            </Card>
          )
        })}
      </div>

      <div className="flex flex-wrap gap-4 [&>*]:flex-1 [&>*]:min-w-0">
        <Card className="p-4">
          <h2 className="mb-3 text-base font-semibold text-text-primary">Low-stock products</h2>
          <ul className="space-y-2">
            {lowStock.map((item) => (
              <li key={item.sku} className="flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium text-text-primary">{item.name}</p>
                  <p className="text-text-secondary">{item.sku}</p>
                </div>
                <Badge variant="warning">{item.stock} / {item.reorder}</Badge>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-4">
          <h2 className="mb-3 text-base font-semibold text-text-primary">Pending approvals</h2>
          <ul className="space-y-2">
            {approvals.map((a) => (
              <li key={a.label} className="flex items-center justify-between text-sm">
                <span className="text-text-primary">{a.label}</span>
                <Badge variant="info">{a.count}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="p-4">
        <h2 className="mb-3 text-base font-semibold text-text-primary">Recent transactions</h2>
        <div className="overflow-x-auto">
          <table className="min-w-[640px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr>
                <th className="py-2">Reference</th>
                <th className="py-2">Type</th>
                <th className="py-2">Date</th>
                <th className="py-2">Party</th>
                <th className="py-2">Amount (ETB)</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {recentTransactions.map((t) => (
                <tr key={t.reference} className="border-b border-border">
                  <td className="py-2 text-text-primary">{t.reference}</td>
                  <td className="py-2 text-text-secondary">{t.type}</td>
                  <td className="py-2 text-text-secondary">{t.date}</td>
                  <td className="py-2 text-text-secondary">{t.party}</td>
                  <td className="py-2 text-text-primary">{t.amount}</td>
                  <td className="py-2">
                    <Badge variant={t.status === 'Completed' ? 'success' : t.status === 'Pending' ? 'warning' : 'error'}>
                      {t.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="p-4">
        <h2 className="mb-3 text-base font-semibold text-text-primary">Financial overview</h2>
        <p className="text-sm text-text-secondary">
          Visualization of sales, purchases, and expenses will be added when charting is introduced. Current figures are demonstration data only.
        </p>
      </Card>
    </div>
  )
}
