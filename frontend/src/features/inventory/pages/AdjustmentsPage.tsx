import { Card, Badge } from '../../../components/ui'
import { adjustments } from '../data/demoData'

export default function AdjustmentsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold text-text-primary">Stock Adjustments</h1>
      <p className="text-text-secondary">Demo data</p>
      <Card className="p-4">
        <div className="overflow-x-auto">
          <table className="min-w-[720px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr><th className="py-2">Reference</th><th className="py-2">Product</th><th className="py-2">Direction</th><th className="py-2">Quantity</th><th className="py-2">Reason</th><th className="py-2">Status</th><th className="py-2">Requested by</th></tr>
            </thead>
            <tbody>
              {adjustments.map((a) => (
                <tr key={a.id} className="border-b border-border">
                  <td className="py-2">{a.reference}</td><td className="py-2">{a.product}</td><td className="py-2">{a.direction}</td>
                  <td className="py-2">{a.quantity}</td><td className="py-2">{a.reason}</td>
                  <td className="py-2"><Badge variant={a.status === 'Approved' ? 'success' : a.status === 'Rejected' ? 'error' : 'warning'}>{a.status}</Badge></td>
                  <td className="py-2">{a.requestedBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
