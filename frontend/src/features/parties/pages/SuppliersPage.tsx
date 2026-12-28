import { useState } from 'react'
import { Button, Card, Input, Badge, Select, Textarea } from '../../../components/ui'
import { suppliers as initial, parties } from '../data/demoData'
import type { Supplier } from '../types'

export default function SuppliersPage() {
  const [items, setItems] = useState(initial)
  const [query, setQuery] = useState('')
  const [showRegister, setShowRegister] = useState(false)
  const [type, setType] = useState<'individual' | 'organization'>('individual')
  const [form, setForm] = useState({ name: '', contactPerson: '', phone: '', email: '', address: '', notes: '', partyId: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const filtered = items.filter((s) => s.name.toLowerCase().includes(query.toLowerCase()) || s.phone.includes(query))

  const handleRegister = () => {
    const next: Record<string, string> = {}
    if (!form.name.trim()) next.name = 'Name is required.'
    if (!form.phone.trim()) next.phone = 'Phone is required.'
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Invalid email.'
    if (type === 'organization' && !form.contactPerson.trim()) next.contactPerson = 'Contact person is required.'
    setErrors(next)
    if (Object.keys(next).length) return
    const newSupplier: Supplier = {
      id: `s${Date.now()}`, partyId: form.partyId || `p${Date.now()}`, name: form.name.trim(),
      supplierType: type, contactPerson: form.contactPerson || undefined, phone: form.phone.trim(),
      address: form.address.trim(), status: 'active', outstandingBalance: 0,
    }
    setItems((prev) => [newSupplier, ...prev])
    setShowRegister(false)
    setForm({ name: '', contactPerson: '', phone: '', email: '', address: '', notes: '', partyId: '' })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div><h1 className="text-2xl font-semibold text-text-primary">Suppliers</h1><p className="text-text-secondary">Demo data</p></div>
        <Button onClick={() => setShowRegister(true)}>Register supplier</Button>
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

      {showRegister && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-[720px] rounded-2xl border border-border bg-surface p-6 shadow-lg">
            <div className="mb-4 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-text-primary">Register Supplier</h2>
                  <p className="text-sm text-text-secondary">Add a supplier to the cooperative system.</p>
                </div>
              </div>
              <button type="button" onClick={() => setShowRegister(false)} className="text-text-secondary hover:text-text-primary" aria-label="Close">✕</button>
            </div>
            <div className="max-h-[65vh] space-y-5 overflow-y-auto pr-1">
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-text-primary">Supplier Type</h3>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setType('individual')} className={`rounded-md px-3 py-2 text-sm ${type === 'individual' ? 'bg-primary text-white' : 'border border-border'}`}>Individual</button>
                  <button type="button" onClick={() => setType('organization')} className={`rounded-md px-3 py-2 text-sm ${type === 'organization' ? 'bg-primary text-white' : 'border border-border'}`}>Organization / Business</button>
                </div>
              </section>
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-text-primary">Supplier Information</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-primary">{type === 'individual' ? 'Full name' : 'Business / Organization name'}</label>
                    <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                    {errors.name && <p className="text-sm text-error">{errors.name}</p>}
                  </div>
                  {type === 'organization' && (
                    <div>
                      <label className="mb-1 block text-sm font-medium text-text-primary">Contact person</label>
                      <Input value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} />
                      {errors.contactPerson && <p className="text-sm text-error">{errors.contactPerson}</p>}
                    </div>
                  )}
                </div>
              </section>
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-text-primary">Contact Information</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-primary">Phone number</label>
                    <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                    {errors.phone && <p className="text-sm text-error">{errors.phone}</p>}
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-primary">Email (optional)</label>
                    <Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                    {errors.email && <p className="text-sm text-error">{errors.email}</p>}
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-sm font-medium text-text-primary">Address</label>
                    <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                  </div>
                </div>
              </section>
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-text-primary">Supplier Relationship</h3>
                <Select value={form.partyId} onChange={(e) => setForm({ ...form, partyId: e.target.value })}>
                  <option value="">Register as new party</option>
                  {parties.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.relationships.join(', ')})</option>)}
                </Select>
                <p className="text-xs text-text-secondary">Associate with an existing party to avoid duplicate identity records.</p>
              </section>
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-text-primary">Additional Information</h3>
                <Textarea placeholder="Notes (optional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </section>
            </div>
            <div className="mt-4 flex justify-end gap-2 border-t border-border pt-4">
              <Button variant="secondary" onClick={() => setShowRegister(false)}>Cancel</Button>
              <Button onClick={handleRegister}>Register Supplier</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
