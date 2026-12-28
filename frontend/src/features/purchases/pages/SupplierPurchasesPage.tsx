import { useState } from 'react'
import type { Purchase } from '../types'
import { Button, Card, Input } from '../../../components/ui'
import { purchases } from '../data/demoData'

export default function SupplierPurchasesPage() {
  const [role, setRole] = useState('Buyer')
  const [returnPurchase, setReturnPurchase] = useState<Purchase | null>(null)
  const rows = purchases.filter((p) => p.type === 'Supplier')
  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-semibold text-text-primary">Supplier Purchases</h1><p className="text-text-secondary">Demo data</p></div>

      <div className="flex items-center gap-2">
        <select className="h-10 rounded-md border border-border bg-surface px-3 text-sm" value={role} onChange={(e) => setRole(e.target.value)}><option>Buyer</option><option>Manager</option><option>Cashier</option></select>
      </div>

      {returnPurchase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-lg border border-border bg-surface p-4">
            <h2 className="mb-3 text-lg font-semibold">Return to Supplier</h2>
            <div className="space-y-2 text-sm">
              <p><span className="font-medium">Original purchase:</span> {returnPurchase.reference}</p>
              <p><span className="font-medium">Supplier:</span> {returnPurchase.partyName}</p>
              <p><span className="font-medium">Items:</span> {returnPurchase.items.length}</p>
              <p><span className="font-medium">Previously returned:</span> 0</p>
            </div>
            <div className="mt-3 space-y-2">
              <Input placeholder="Return reason" />
              <Input placeholder="Additional notes" />
              <Input placeholder="Returned quantity" />
              <div className="flex gap-2"><Button>Submit return request</Button></div>
            </div>
            <div className="mt-4 flex gap-2">
              {role === 'Manager' && <><Button>Approve</Button><Button variant="secondary">Reject</Button></>}
              <Button variant="secondary" onClick={() => setReturnPurchase(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}

      <Card className="p-4">
        <div className="overflow-x-auto">
          <table className="min-w-[900px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr><th className="py-2">Reference</th><th className="py-2">Date</th><th className="py-2">Supplier</th><th className="py-2">Items</th><th className="py-2">Expected qty</th><th className="py-2">Received qty</th><th className="py-2">Total</th><th className="py-2">Paid</th><th className="py-2">Outstanding</th><th className="py-2">Payment status</th><th className="py-2">Receiving status</th><th className="py-2">Actions</th></tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="border-b border-border">
                  <td className="py-2">{p.reference}</td><td className="py-2">{p.date}</td><td className="py-2">{p.partyName}</td><td className="py-2">{p.items.length}</td>
                  <td className="py-2">{p.expectedQuantity}</td><td className="py-2">{p.receivedQuantity}</td><td className="py-2">{p.total.toFixed(2)}</td>
                  <td className="py-2">{p.payments.reduce((a, x) => a + x.amount, 0).toFixed(2)}</td>
                  <td className="py-2">{(p.total - p.payments.reduce((a, x) => a + x.amount, 0)).toFixed(2)}</td>
                  <td className="py-2">{p.paymentStatus}</td><td className="py-2">{p.receivingStatus}</td><td className="py-2"><div className="flex gap-1"><Button size="sm" variant="secondary">Details</Button><Button size="sm" variant="ghost" onClick={() => setReturnPurchase(p)}>Return to Supplier</Button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
