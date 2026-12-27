import { useState } from 'react'
import { Button, Card, Input, Badge } from '../../../components/ui'
import { members as initialMembers } from '../data/demoData'
import type { Member } from '../types'

export default function MembersPage() {
  const [items, setItems] = useState<Member[]>(initialMembers)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const pageSize = 5

  const filtered = items.filter((m) => {
    const q = query.toLowerCase()
    const matches = m.fullName.toLowerCase().includes(q) || m.phone.includes(q) || m.membershipNumber.toLowerCase().includes(q)
    const statusOk = statusFilter === 'all' || m.status === statusFilter
    return matches && statusOk
  })
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize)

  const toggleStatus = (id: string) => {
    setItems((prev) => prev.map((m) => (m.id === id ? { ...m, status: m.status === 'active' ? 'inactive' : 'active' } : m)))
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary">Members</h1>
          <p className="text-text-secondary">Demo data</p>
        </div>
        <Button>Register member</Button>
      </div>
      <Card className="p-4">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row">
          <Input placeholder="Search by name, phone, membership number" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1) }} />
          <select className="h-10 rounded-md border border-border bg-surface px-3 text-sm" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-[720px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr>
                <th className="py-2">Membership Number</th>
                <th className="py-2">Full Name</th>
                <th className="py-2">Gender</th>
                <th className="py-2">Phone</th>
                <th className="py-2">Address</th>
                <th className="py-2">Registration Date</th>
                <th className="py-2">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((m) => (
                <tr key={m.id} className="border-b border-border">
                  <td className="py-2">{m.membershipNumber}</td>
                  <td className="py-2">{m.fullName}</td>
                  <td className="py-2">{m.gender}</td>
                  <td className="py-2">{m.phone}</td>
                  <td className="py-2">{m.address}</td>
                  <td className="py-2">{m.registrationDate}</td>
                  <td className="py-2"><Badge variant={m.status === 'active' ? 'success' : 'default'}>{m.status}</Badge></td>
                  <td className="py-2">
                    <Button size="sm" variant="secondary" onClick={() => toggleStatus(m.id)}>
                      {m.status === 'active' ? 'Deactivate' : 'Activate'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex items-center justify-between text-sm">
          <span>Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
            <Button size="sm" variant="secondary" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        </div>
      </Card>
    </div>
  )
}
