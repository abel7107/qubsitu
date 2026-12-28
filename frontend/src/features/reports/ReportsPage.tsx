import { Card } from '../../components/ui'
import { sales } from '../sales/data/demoData'
import { purchases } from '../purchases/data/demoData'
import { initialExpenses } from '../expenses/data/demoData'
import { inventory } from '../inventory/data/demoData'

const money = (n: number) => n.toFixed(2)

export default function ReportsPage() {
  const totalSales = sales.reduce((a, s) => a + s.total, 0)
  const totalPurchases = purchases.reduce((a, p) => a + p.total, 0)
  const approvedExpenses = initialExpenses.filter((e) => e.status === 'Approved').reduce((a, e) => a + e.amount, 0)
  const inventoryValue = inventory.reduce((a, i) => a + i.currentStock * i.averageCost, 0)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-text-primary">Reports & Analytics</h1>
        <p className="text-text-secondary">Monitor cooperative operations and analyze business performance. Demo data</p>
      </div>

      <div className="flex flex-wrap gap-4 [&>*]:flex-1 [&>*]:min-w-0">
        <Card className="p-4"><p className="text-sm text-text-secondary">Total Sales</p><p className="mt-2 text-2xl font-semibold">{money(totalSales)} ETB</p></Card>
        <Card className="p-4"><p className="text-sm text-text-secondary">Total Purchases</p><p className="mt-2 text-2xl font-semibold">{money(totalPurchases)} ETB</p></Card>
        <Card className="p-4"><p className="text-sm text-text-secondary">Approved Expenses</p><p className="mt-2 text-2xl font-semibold">{money(approvedExpenses)} ETB</p></Card>
        <Card className="p-4"><p className="text-sm text-text-secondary">Inventory Value</p><p className="mt-2 text-2xl font-semibold">{money(inventoryValue)} ETB</p></Card>
      </div>

      <Card className="p-4">
        <h2 className="mb-3 text-base font-semibold text-text-primary">Sales Report</h2>
        <div className="overflow-x-auto">
          <table className="min-w-[640px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr><th className="py-2">Reference</th><th className="py-2">Customer</th><th className="py-2">Total</th><th className="py-2">Payment status</th></tr>
            </thead>
            <tbody>
              {sales.map((s) => (
                <tr key={s.id} className="border-b border-border">
                  <td className="py-2">{s.reference}</td><td className="py-2">{s.customerName}</td><td className="py-2">{s.total.toFixed(2)}</td><td className="py-2">{s.paymentStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="p-4">
        <h2 className="mb-3 text-base font-semibold text-text-primary">Purchase Report</h2>
        <div className="overflow-x-auto">
          <table className="min-w-[640px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr><th className="py-2">Reference</th><th className="py-2">Type</th><th className="py-2">Party</th><th className="py-2">Total</th><th className="py-2">Payment status</th></tr>
            </thead>
            <tbody>
              {purchases.map((p) => (
                <tr key={p.id} className="border-b border-border">
                  <td className="py-2">{p.reference}</td><td className="py-2">{p.type}</td><td className="py-2">{p.partyName}</td><td className="py-2">{p.total.toFixed(2)}</td><td className="py-2">{p.paymentStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="p-4">
        <h2 className="mb-3 text-base font-semibold text-text-primary">Expense Report</h2>
        <div className="overflow-x-auto">
          <table className="min-w-[640px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr><th className="py-2">Title</th><th className="py-2">Category</th><th className="py-2">Amount</th><th className="py-2">Status</th></tr>
            </thead>
            <tbody>
              {initialExpenses.map((e) => (
                <tr key={e.id} className="border-b border-border">
                  <td className="py-2">{e.title}</td><td className="py-2">{e.category}</td><td className="py-2">{e.amount.toFixed(2)}</td><td className="py-2">{e.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="p-4">
        <h2 className="mb-3 text-base font-semibold text-text-primary">Inventory Report</h2>
        <div className="overflow-x-auto">
          <table className="min-w-[640px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr><th className="py-2">Product</th><th className="py-2">Code</th><th className="py-2">Stock</th><th className="py-2">Avg cost</th><th className="py-2">Value</th></tr>
            </thead>
            <tbody>
              {inventory.map((i) => (
                <tr key={i.productId} className="border-b border-border">
                  <td className="py-2">{i.name}</td><td className="py-2">{i.code}</td><td className="py-2">{i.currentStock}</td><td className="py-2">{i.averageCost.toFixed(2)}</td><td className="py-2">{(i.currentStock * i.averageCost).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
