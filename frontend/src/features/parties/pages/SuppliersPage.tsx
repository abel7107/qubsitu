import { useState } from 'react'
import { Button, Card, Input, Badge } from '../../../components/ui'
import { suppliers as initial } from '../data/demoData'
import type { Supplier } from '../types'

export default function SuppliersPage() {
  const [items] = useState<Supplier[]>(initial)
  const [query, setQuery] = useState('')
  const filtered = items.filter((s) => s.name.toLowerCase().includes(query.toLowerCase()) || s.phone.includes(query))
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div><h1 className="text-2xl font-semibold text-text-primary">Suppliers</h1><p className="text-text-secondary">Demo data</p></div>
        <Button>Register supplier</Button>
      </div>
      <Card className="p-4">
        <Input className="mb-4" placeholder="Search by name or phone" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="overflow-x-auto">
          <table className="min-w-[720px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr><th className="py-2">Supplier Name</th><th className="py-2">Supplier Type</th><th className="py-2">Contact Person</th><th className="py-2">Phone</th><th className="py-2">Address</th><th className="py-2">Status</th><th className="py-2">Outstanding Balance (ETB)</th></tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id} className="border-b border-border">
                  <td className="py-2">{s.name}</td><td className="py-2">{s.supplierType}</td><td className="py-2">{s.contactPerson ?? '-'}</td>
                  <td className="py-2">{s.phone}</td><td className="py-2">{s.address}</td>
                  <td className="py-2"><Badge variant={s.status === 'active' ? 'success' : 'default'}>{s.status}</Badge></td>
                  <td className="py-2">{s.outstandingBalance.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
