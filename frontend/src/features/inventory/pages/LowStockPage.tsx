import { Card } from '../../../components/ui'
import { inventory } from '../data/demoData'

export default function LowStockPage() {
  const low = inventory.filter((i) => i.currentStock <= i.minimumStock)
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold text-text-primary">Low Stock</h1>
      <p className="text-text-secondary">Demo data</p>
      <Card className="p-4">
        <div className="overflow-x-auto">
          <table className="min-w-[640px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr><th className="py-2">Product</th><th className="py-2">Code</th><th className="py-2">Category</th><th className="py-2">Current</th><th className="py-2">Minimum</th><th className="py-2">Unit</th></tr>
            </thead>
            <tbody>
              {low.map((i) => (
                <tr key={i.productId} className="border-b border-border">
                  <td className="py-2">{i.name}</td><td className="py-2">{i.code}</td><td className="py-2">{i.category}</td>
                  <td className="py-2">{i.currentStock}</td><td className="py-2">{i.minimumStock}</td><td className="py-2">{i.unit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
