import { useState } from 'react'
import { Button, Card, Input, Badge, Select } from '../../../components/ui'
import { members as initialMembers, parties } from '../data/demoData'
import type { Member } from '../types'

export default function MembersPage() {
  const [items, setItems] = useState<Member[]>(initialMembers)
  const [showRegister, setShowRegister] = useState(false)
  const [form, setForm] = useState({ fullName: '', gender: 'male', phone: '', email: '', address: '', membershipNumber: '', registrationDate: new Date().toISOString().slice(0,10), status: 'active', partyId: '' })
  const [errors, setErrors] = useState<Record<string,string>>({})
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
        <Button onClick={() => setShowRegister(true)}>Register member</Button>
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
      {showRegister && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-[720px] rounded-2xl border border-border bg-surface p-6 shadow-lg">
            <div className="mb-4 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="8.5" cy="7" r="4" /><line x1="20" y1="8" x2="20" y2="14" /><line x1="23" y1="11" x2="17" y2="11" /></svg>
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-text-primary">Register New Member</h2>
                  <p className="text-sm text-text-secondary">Register an individual as a cooperative member.</p>
                </div>
              </div>
              <button type="button" onClick={() => setShowRegister(false)} className="text-text-secondary hover:text-text-primary" aria-label="Close">✕</button>
            </div>
            <div className="max-h-[65vh] space-y-5 overflow-y-auto pr-1">
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-text-primary">Personal Information</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div><label className="mb-1 block text-sm font-medium text-text-primary">Full name</label><Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />{errors.fullName && <p className="text-sm text-error">{errors.fullName}</p>}</div>
                  <div><label className="mb-1 block text-sm font-medium text-text-primary">Gender</label><Select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></Select></div>
                  <div><label className="mb-1 block text-sm font-medium text-text-primary">Phone</label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />{errors.phone && <p className="text-sm text-error">{errors.phone}</p>}</div>
                  <div><label className="mb-1 block text-sm font-medium text-text-primary">Email (optional)</label><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                  <div className="sm:col-span-2"><label className="mb-1 block text-sm font-medium text-text-primary">Address / Village</label><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
                </div>
              </section>
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-text-primary">Membership Information</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div><label className="mb-1 block text-sm font-medium text-text-primary">Membership number</label><Input value={form.membershipNumber} onChange={(e) => setForm({ ...form, membershipNumber: e.target.value })} />{errors.membershipNumber && <p className="text-sm text-error">{errors.membershipNumber}</p>}</div>
                  <div><label className="mb-1 block text-sm font-medium text-text-primary">Registration date</label><Input type="date" value={form.registrationDate} onChange={(e) => setForm({ ...form, registrationDate: e.target.value })} /></div>
                  <div><label className="mb-1 block text-sm font-medium text-text-primary">Status</label><Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="active">Active</option><option value="inactive">Inactive</option></Select></div>
                </div>
              </section>
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-text-primary">Existing Party</h3>
                <Select value={form.partyId} onChange={(e) => setForm({ ...form, partyId: e.target.value })}>
                  <option value="">Register as new party</option>
                  {parties.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.relationships.join(', ')})</option>)}
                </Select>
                <p className="text-xs text-text-secondary">Associate with an existing party to avoid duplicate identity records.</p>
              </section>
            </div>
            <div className="mt-4 flex justify-end gap-2 border-t border-border pt-4">
              <Button variant="secondary" onClick={() => setShowRegister(false)}>Cancel</Button>
              <Button onClick={() => {
                const next: Record<string,string> = {}
                if (!form.fullName.trim()) next.fullName = 'Full name is required.'
                if (!form.membershipNumber.trim()) next.membershipNumber = 'Membership number is required.'
                else if (items.some((m) => m.membershipNumber === form.membershipNumber.trim())) next.membershipNumber = 'Membership number already exists.'
                setErrors(next)
                if (Object.keys(next).length) return
                const newMember: Member = {
                  id: `m${Date.now()}`, partyId: form.partyId || `p${Date.now()}`, membershipNumber: form.membershipNumber.trim(),
                  fullName: form.fullName.trim(), gender: form.gender as Member['gender'], phone: form.phone.trim(),
                  address: form.address.trim(), registrationDate: form.registrationDate, status: form.status as Member['status'],
                }
                setItems((prev) => [newMember, ...prev])
                setShowRegister(false)
              }}>Register Member</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
