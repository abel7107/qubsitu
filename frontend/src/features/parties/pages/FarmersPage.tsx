import { useState } from 'react'
import { Button, Card, Input, Badge } from '../../../components/ui'
import { farmers as initial } from '../data/demoData'
import type { Farmer } from '../types'

export default function FarmersPage() {
  const [items] = useState<Farmer[]>(initial)
  const [query, setQuery] = useState('')
  const filtered = items.filter((f) => f.name.toLowerCase().includes(query.toLowerCase()) || f.phone.includes(query))
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div><h1 className="text-2xl font-semibold text-text-primary">Farmers</h1><p className="text-text-secondary">Demo data</p></div>
        <Button>Register farmer</Button>
      </div>
      <Card className="p-4">
        <Input className="mb-4" placeholder="Search by name or phone" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="overflow-x-auto">
          <table className="min-w-[640px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr><th className="py-2">Farmer Name</th><th className="py-2">Phone</th><th className="py-2">Address</th><th className="py-2">Membership Relationship</th><th className="py-2">Status</th></tr>
            </thead>
            <tbody>
              {filtered.map((f) => (
                <tr key={f.id} className="border-b border-border">
                  <td className="py-2">{f.name}</td><td className="py-2">{f.phone}</td><td className="py-2">{f.address}</td>
                  <td className="py-2">{f.memberId ? 'Member' : 'Non-member'}</td>
                  <td className="py-2"><Badge variant={f.status === 'active' ? 'success' : 'default'}>{f.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
