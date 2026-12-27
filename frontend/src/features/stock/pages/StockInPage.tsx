import { Card } from '../../../components/ui'
import { stockIn } from '../data/demoData'

export default function StockInPage() {
  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-semibold text-text-primary">Stock In</h1><p className="text-text-secondary">Demo data</p></div>
      <Card className="p-4">
        <div className="overflow-x-auto">
          <table className="min-w-[900px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr><th className="py-2">Reference</th><th className="py-2">Date</th><th className="py-2">Product</th><th className="py-2">Code</th><th className="py-2">Source</th><th className="py-2">Source ref</th><th className="py-2">Qty</th><th className="py-2">Unit</th><th className="py-2">Unit cost</th><th className="py-2">Total</th><th className="py-2">Recorded by</th><th className="py-2">Status</th></tr>
            </thead>
            <tbody>
              {stockIn.map((r) => (
                <tr key={r.id} className="border-b border-border">
                  <td className="py-2">{r.reference}</td><td className="py-2">{r.date}</td><td className="py-2">{r.product}</td><td className="py-2">{r.code}</td>
                  <td className="py-2">{r.source}</td><td className="py-2">{r.sourceRef}</td><td className="py-2">{r.quantity}</td><td className="py-2">{r.unit}</td>
                  <td className="py-2">{r.unitCost.toFixed(2)}</td><td className="py-2">{r.total.toFixed(2)}</td><td className="py-2">{r.recordedBy}</td><td className="py-2">{r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
