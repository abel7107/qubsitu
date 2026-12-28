import { useState } from 'react'
import { Badge, Button, Card, Input, Select } from '../../components/ui'
import { initialEmployees } from './data/demoData'
import type { Employee, EmployeeRole, EmployeeStatus } from './types'

const roles: EmployeeRole[] = ['Manager', 'Store Manager', 'Buyer', 'Seller', 'Cashier']

export default function EmployeeManagementPage() {
  const [items, setItems] = useState(initialEmployees)
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const pageSize = 10

  const [showAdd, setShowAdd] = useState(false)
  const [editing, setEditing] = useState<Employee | null>(null)
  const [viewing, setViewing] = useState<Employee | null>(null)
  const [deactivating, setDeactivating] = useState<Employee | null>(null)

  const emptyForm = () => ({ fullName: '', email: '', phone: '', address: '', employeeId: '', role: 'Seller' as EmployeeRole, status: 'active' as EmployeeStatus })
  const [form, setForm] = useState(emptyForm())
  const [errors, setErrors] = useState<Record<string, string>>({})

  const filtered = items.filter((e) => {
    const q = query.toLowerCase()
    const matches = e.fullName.toLowerCase().includes(q) || e.email.toLowerCase().includes(q) || e.phone.includes(q)
    const roleOk = roleFilter === 'all' || e.role === roleFilter
    const statusOk = statusFilter === 'all' || e.status === statusFilter
    return matches && roleOk && statusOk
  })
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize)

  const handleCreate = () => {
    const next: Record<string, string> = {}
    if (!form.fullName.trim()) next.fullName = 'Full name is required.'
    if (!form.email.trim()) next.email = 'Email is required.'
    else if (items.some((e) => e.email.toLowerCase() === form.email.trim().toLowerCase())) next.email = 'Email already exists.'
    if (!form.phone.trim()) next.phone = 'Phone is required.'
    setErrors(next)
    if (Object.keys(next).length) return
    const emp: Employee = {
      id: `e${Date.now()}`, employeeId: form.employeeId || `EMP-${items.length + 1}`, fullName: form.fullName.trim(),
      email: form.email.trim(), phone: form.phone.trim(), address: form.address, role: form.role, status: form.status,
      createdDate: new Date().toISOString().slice(0, 10),
    }
    setItems((prev) => [emp, ...prev])
    setShowAdd(false)
    setForm(emptyForm())
  }

  const handleEdit = () => {
    if (!editing) return
    const next: Record<string, string> = {}
    if (!form.fullName.trim()) next.fullName = 'Full name is required.'
    if (!form.email.trim()) next.email = 'Email is required.'
    setErrors(next)
    if (Object.keys(next).length) return
    setItems((prev) => prev.map((e) => e.id === editing.id ? {
      ...e, fullName: form.fullName.trim(), email: form.email.trim(), phone: form.phone.trim(),
      address: form.address, role: form.role, status: form.status,
    } : e))
    setEditing(null)
  }

  const updateStatus = (e: Employee, next: EmployeeStatus) => {
    setItems((prev) => prev.map((x) => (x.id === e.id ? { ...x, status: next } : x)))
    setDeactivating(null)
  }

  const formFields = (
    <div className="flex flex-wrap gap-3 [&>*]:flex-1 [&>*]:min-w-0">
      <div><Input placeholder="Full name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />{errors.fullName && <p className="text-sm text-error">{errors.fullName}</p>}</div>
      <div><Input placeholder="Employee ID (optional)" value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} /></div>
      <div><Input placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />{errors.email && <p className="text-sm text-error">{errors.email}</p>}</div>
      <div><Input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />{errors.phone && <p className="text-sm text-error">{errors.phone}</p>}</div>
      <div><Input placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
      <div><Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as EmployeeRole })}>{roles.map((r) => <option key={r}>{r}</option>)}</Select></div>
      <div><Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as EmployeeStatus })}><option value="active">Active</option><option value="inactive">Inactive</option></Select></div>
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div><h1 className="text-2xl font-semibold text-text-primary">Employee Management</h1><p className="text-text-secondary">Manage employee records, accounts, roles, and system access.</p></div>
        <Button onClick={() => { setForm(emptyForm()); setErrors({}); setShowAdd(true) }}>Add Employee</Button>
      </div>

      <div className="flex flex-wrap gap-4 [&>*]:flex-1 [&>*]:min-w-0">
        <Card className="p-4"><p className="text-sm text-text-secondary">Total Employees</p><p className="mt-2 text-2xl font-semibold">{items.length}</p></Card>
        <Card className="p-4"><p className="text-sm text-text-secondary">Active Employees</p><p className="mt-2 text-2xl font-semibold">{items.filter((e) => e.status === 'active').length}</p></Card>
        <Card className="p-4"><p className="text-sm text-text-secondary">Inactive Employees</p><p className="mt-2 text-2xl font-semibold">{items.filter((e) => e.status === 'inactive').length}</p></Card>
        <Card className="p-4"><p className="text-sm text-text-secondary">Managers</p><p className="mt-2 text-2xl font-semibold">{items.filter((e) => e.role === 'Manager').length}</p></Card>
      </div>

      <Card className="p-4">
        <div className="mb-4 flex flex-wrap gap-2 [&>*]:flex-1 [&>*]:min-w-0">
          <Input placeholder="Search by name, email, or phone" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1) }} />
          <Select value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1) }}><option value="all">All roles</option>{roles.map((r) => <option key={r}>{r}</option>)}</Select>
          <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}><option value="all">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></Select>
          <Button variant="secondary" onClick={() => { setQuery(''); setRoleFilter('all'); setStatusFilter('all'); setPage(1) }}>Clear</Button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-[900px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr><th className="py-2">Name</th><th className="py-2">Employee ID</th><th className="py-2">Email</th><th className="py-2">Phone</th><th className="py-2">Role</th><th className="py-2">Status</th><th className="py-2">Created</th><th className="py-2">Actions</th></tr>
            </thead>
            <tbody>
              {paged.map((e) => (
                <tr key={e.id} className="border-b border-border">
                  <td className="py-2">{e.fullName}</td><td className="py-2">{e.employeeId}</td><td className="py-2">{e.email}</td><td className="py-2">{e.phone}</td>
                  <td className="py-2">{e.role}</td><td className="py-2"><Badge variant={e.status === 'active' ? 'success' : 'default'}>{e.status}</Badge></td><td className="py-2">{e.createdDate}</td>
                  <td className="py-2"><div className="flex gap-1">
                    <Button size="sm" variant="secondary" onClick={() => setViewing(e)}>View</Button>
                    <Button size="sm" variant="secondary" onClick={() => { setEditing(e); setForm({ fullName: e.fullName, email: e.email, phone: e.phone, address: e.address, employeeId: e.employeeId, role: e.role, status: e.status }); setErrors({}) }}>Edit</Button>
                    {e.status === 'active' ? <Button size="sm" variant="ghost" onClick={() => setDeactivating(e)}>Deactivate</Button> : <Button size="sm" variant="secondary" onClick={() => updateStatus(e, 'active')}>Activate</Button>}
                  </div></td>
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

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-[760px] rounded-2xl border border-border bg-surface p-6 shadow-lg">
            <div className="mb-4 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="8.5" cy="7" r="4" /><line x1="20" y1="8" x2="20" y2="14" /><line x1="23" y1="11" x2="17" y2="11" /></svg>
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-text-primary">Add New Employee</h2>
                  <p className="text-sm text-text-secondary">Register an employee and configure their system access.</p>
                </div>
              </div>
              <button type="button" onClick={() => setShowAdd(false)} className="text-text-secondary hover:text-text-primary" aria-label="Close">✕</button>
            </div>
            <div className="max-h-[65vh] space-y-5 overflow-y-auto pr-1">
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-text-primary">Personal Information</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div><label className="mb-1 block text-sm font-medium text-text-primary">Full name</label><Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />{errors.fullName && <p className="text-sm text-error">{errors.fullName}</p>}</div>
                  <div><label className="mb-1 block text-sm font-medium text-text-primary">Phone</label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />{errors.phone && <p className="text-sm text-error">{errors.phone}</p>}</div>
                  <div><label className="mb-1 block text-sm font-medium text-text-primary">Email</label><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />{errors.email && <p className="text-sm text-error">{errors.email}</p>}</div>
                  <div><label className="mb-1 block text-sm font-medium text-text-primary">Address</label><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
                </div>
              </section>
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-text-primary">Employment Information</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div><label className="mb-1 block text-sm font-medium text-text-primary">Employee ID</label><Input value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} /></div>
                  <div><label className="mb-1 block text-sm font-medium text-text-primary">Assigned Role</label><Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as EmployeeRole })}>{roles.map((r) => <option key={r}>{r}</option>)}</Select></div>
                  <div><label className="mb-1 block text-sm font-medium text-text-primary">Employment Status</label><Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as EmployeeStatus })}><option value="active">Active</option><option value="inactive">Inactive</option></Select></div>
                </div>
              </section>
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-text-primary">Account Information</h3>
                <p className="text-sm text-text-secondary">Login identity and password reset are handled by the authentication backend.</p>
              </section>
            </div>
            <div className="mt-4 flex justify-end gap-2 border-t border-border pt-4">
              <Button variant="secondary" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button onClick={handleCreate}>Create Employee</Button>
            </div>
          </div>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-2xl rounded-lg border border-border bg-surface p-4">
            <h2 className="mb-3 text-lg font-semibold">Edit Employee</h2>
            <div className="max-h-[70vh] overflow-y-auto">{formFields}</div>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
              <Button onClick={handleEdit}>Save Changes</Button>
            </div>
          </div>
        </div>
      )}

      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-lg border border-border bg-surface p-4">
            <h2 className="mb-3 text-lg font-semibold">Employee Details</h2>
            <div className="space-y-1 text-sm">
              <p><span className="font-medium">Name:</span> {viewing.fullName}</p>
              <p><span className="font-medium">Employee ID:</span> {viewing.employeeId}</p>
              <p><span className="font-medium">Email:</span> {viewing.email}</p>
              <p><span className="font-medium">Phone:</span> {viewing.phone}</p>
              <p><span className="font-medium">Address:</span> {viewing.address || '-'}</p>
              <p><span className="font-medium">Role:</span> {viewing.role}</p>
              <p><span className="font-medium">Status:</span> {viewing.status}</p>
              <p><span className="font-medium">Created:</span> {viewing.createdDate}</p>
            </div>
            <div className="mt-4 flex justify-end"><Button variant="secondary" onClick={() => setViewing(null)}>Close</Button></div>
          </div>
        </div>
      )}

      {deactivating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-lg border border-border bg-surface p-4">
            <h2 className="mb-3 text-lg font-semibold">Deactivate Employee</h2>
            <p className="text-sm">Deactivate {deactivating.fullName}? Historical records remain.</p>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setDeactivating(null)}>Cancel</Button>
              <Button onClick={() => updateStatus(deactivating, 'inactive')}>Deactivate</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
