import { useState } from 'react'
import { Button, Card, Input, Badge } from '../../../components/ui'
import { customers as initial } from '../data/demoData'
import type { Customer } from '../types'

export default function CustomersPage() {
  const [items] = useState<Customer[]>(initial)
  const [query, setQuery] = useState('')
  const filtered = items.filter((c) => c.name.toLowerCase().includes(query.toLowerCase()) || c.phone.includes(query))
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div><h1 className="text-2xl font-semibold text-text-primary">Customers</h1><p className="text-text-secondary">Demo data</p></div>
        <Button>Register customer</Button>
      </div>
      <Card className="p-4">
        <Input className="mb-4" placeholder="Search by name or phone" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="overflow-x-auto">
          <table className="min-w-[640px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr><th className="py-2">Customer Name</th><th className="py-2">Customer Type</th><th className="py-2">Phone</th><th className="py-2">Address</th><th className="py-2">Status</th><th className="py-2">Outstanding Balance (ETB)</th></tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id} className="border-b border-border">
                  <td className="py-2">{c.name}</td><td className="py-2">{c.type}</td><td className="py-2">{c.phone}</td><td className="py-2">{c.address}</td>
                  <td className="py-2"><Badge variant={c.status === 'active' ? 'success' : 'default'}>{c.status}</Badge></td>
                  <td className="py-2">{c.outstandingBalance.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
