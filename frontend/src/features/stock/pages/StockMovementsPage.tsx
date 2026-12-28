import { useState } from 'react'
import { Button, Card, Badge, Input } from '../../../components/ui'
import { movements } from '../data/demoData'

export default function StockMovementsPage() {
  const [movement, setMovement] = useState<typeof movements[number] | null>(null)
  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-semibold text-text-primary">Stock Movements</h1><p className="text-text-secondary">Demo data</p></div>

      {movement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-lg border border-border bg-surface p-4">
            <h2 className="mb-3 text-lg font-semibold">Correction / Reversal Request</h2>
            <div className="space-y-2 text-sm">
              <p><span className="font-medium">Movement:</span> {movement.reference}</p>
              <p><span className="font-medium">Product:</span> {movement.product} ({movement.code})</p>
              <p><span className="font-medium">Previously reversed:</span> No</p>
            </div>
            <div className="mt-3 space-y-2">
              <select className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm"><option>Reversal</option><option>Correction</option></select>
              <Input placeholder="Reason" />
              <Input placeholder="Additional explanation" />
              <Button>Submit request</Button>
            </div>
            <div className="mt-4 flex gap-2">
              <Button variant="secondary" onClick={() => setMovement(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}

      <Card className="p-4">
        <div className="overflow-x-auto">
          <table className="min-w-[900px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr><th className="py-2">Reference</th><th className="py-2">Date</th><th className="py-2">Product</th><th className="py-2">Code</th><th className="py-2">Type</th><th className="py-2">Direction</th><th className="py-2">Qty In</th><th className="py-2">Qty Out</th><th className="py-2">Balance</th><th className="py-2">Unit</th><th className="py-2">Unit cost</th><th className="py-2">Ref</th><th className="py-2">Recorded by</th><th className="py-2">Actions</th></tr>
            </thead>
            <tbody>
              {movements.map((m) => (
                <tr key={m.id} className="border-b border-border">
                  <td className="py-2">{m.reference}</td><td className="py-2">{m.date}</td><td className="py-2">{m.product}</td><td className="py-2">{m.code}</td>
                  <td className="py-2">{m.type}</td><td className="py-2"><Badge variant={m.direction === 'In' ? 'success' : 'warning'}>{m.direction}</Badge></td>
                  <td className="py-2">{m.qtyIn}</td><td className="py-2">{m.qtyOut}</td><td className="py-2">{m.balance}</td>
                  <td className="py-2">{m.unit}</td><td className="py-2">{m.unitCost.toFixed(2)}</td><td className="py-2">{m.ref}</td><td className="py-2">{m.recordedBy}</td><td className="py-2"><div className="flex gap-1"><Button size="sm" variant="secondary">Details</Button><Button size="sm" variant="ghost" onClick={() => setMovement(m)}>Reversal / Correction</Button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
