import { useParams } from 'react-router-dom'
import { Card } from '../../../components/ui'
import { inventory, movements } from '../data/demoData'

export default function InventoryDetailsPage() {
  const { productId } = useParams()
  const item = inventory.find((i) => i.productId === productId) ?? inventory[0]
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold text-text-primary">{item.name}</h1>
      <p className="text-text-secondary">Demo data</p>
      <Card className="p-4 space-y-2">
        <p><span className="font-medium">Code:</span> {item.code}</p>
        <p><span className="font-medium">Category:</span> {item.category}</p>
        <p><span className="font-medium">Unit:</span> {item.unit}</p>
        <p><span className="font-medium">Current stock:</span> {item.currentStock}</p>
        <p><span className="font-medium">Minimum stock:</span> {item.minimumStock}</p>
        <p><span className="font-medium">Avg cost:</span> {item.averageCost.toFixed(2)}</p>
        <p><span className="font-medium">Inventory value:</span> {(item.currentStock * item.averageCost).toFixed(2)} ETB</p>
      </Card>
      <Card className="p-4">
        <h2 className="mb-2 text-base font-semibold">Movement history</h2>
        <div className="overflow-x-auto">
          <table className="min-w-[720px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr><th className="py-2">Reference</th><th className="py-2">Date</th><th className="py-2">Type</th><th className="py-2">Added</th><th className="py-2">Removed</th><th className="py-2">Balance</th></tr>
            </thead>
            <tbody>
              {movements.map((m) => (
                <tr key={m.id} className="border-b border-border">
                  <td className="py-2">{m.reference}</td><td className="py-2">{m.date}</td><td className="py-2">{m.type}</td>
                  <td className="py-2">{m.quantityAdded}</td><td className="py-2">{m.quantityRemoved}</td><td className="py-2">{m.balance}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
