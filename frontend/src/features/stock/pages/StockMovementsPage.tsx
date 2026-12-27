import { Card, Badge } from '../../../components/ui'
import { movements } from '../data/demoData'

export default function StockMovementsPage() {
  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-semibold text-text-primary">Stock Movements</h1><p className="text-text-secondary">Demo data</p></div>
      <Card className="p-4">
        <div className="overflow-x-auto">
          <table className="min-w-[900px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr><th className="py-2">Reference</th><th className="py-2">Date</th><th className="py-2">Product</th><th className="py-2">Code</th><th className="py-2">Type</th><th className="py-2">Direction</th><th className="py-2">Qty In</th><th className="py-2">Qty Out</th><th className="py-2">Balance</th><th className="py-2">Unit</th><th className="py-2">Unit cost</th><th className="py-2">Ref</th><th className="py-2">Recorded by</th></tr>
            </thead>
            <tbody>
              {movements.map((m) => (
                <tr key={m.id} className="border-b border-border">
                  <td className="py-2">{m.reference}</td><td className="py-2">{m.date}</td><td className="py-2">{m.product}</td><td className="py-2">{m.code}</td>
                  <td className="py-2">{m.type}</td><td className="py-2"><Badge variant={m.direction === 'In' ? 'success' : 'warning'}>{m.direction}</Badge></td>
                  <td className="py-2">{m.qtyIn}</td><td className="py-2">{m.qtyOut}</td><td className="py-2">{m.balance}</td>
                  <td className="py-2">{m.unit}</td><td className="py-2">{m.unitCost.toFixed(2)}</td><td className="py-2">{m.ref}</td><td className="py-2">{m.recordedBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
