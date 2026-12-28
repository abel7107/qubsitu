import { Card } from '../../../components/ui'
import { purchases } from '../data/demoData'

export default function PurchaseHistoryPage() {
  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-semibold text-text-primary">Purchase History</h1><p className="text-text-secondary">Demo data</p></div>
      <Card className="p-4">
        <div className="overflow-x-auto">
          <table className="min-w-[900px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr><th className="py-2">Reference</th><th className="py-2">Date</th><th className="py-2">Type</th><th className="py-2">Farmer/Supplier</th><th className="py-2">Items</th><th className="py-2">Total</th><th className="py-2">Paid</th><th className="py-2">Outstanding</th><th className="py-2">Payment status</th><th className="py-2">Receiving status</th><th className="py-2">Buyer</th></tr>
            </thead>
            <tbody>
              {purchases.map((p) => (
                <tr key={p.id} className="border-b border-border">
                  <td className="py-2">{p.reference}</td><td className="py-2">{p.date}</td><td className="py-2">{p.type}</td><td className="py-2">{p.partyName}</td>
                  <td className="py-2">{p.items.length}</td><td className="py-2">{p.total.toFixed(2)}</td><td className="py-2">{p.payments.reduce((a, x) => a + x.amount, 0).toFixed(2)}</td>
                  <td className="py-2">{(p.total - p.payments.reduce((a, x) => a + x.amount, 0)).toFixed(2)}</td>
                  <td className="py-2">{p.paymentStatus}</td><td className="py-2">{p.receivingStatus}</td><td className="py-2">{p.buyer}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
