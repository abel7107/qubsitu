import { useState } from 'react'
import { Badge, Button, Card, Input, Select, Textarea, Checkbox } from '../../components/ui'
import { initialExpenses } from './data/demoData'
import type { Expense, ExpenseStatus, PaymentMethod } from './types'

const categories = ['Transportation', 'Salaries', 'Warehouse Rent', 'Loading and Unloading', 'Electricity and Water', 'Office Expenses', 'Maintenance', 'Other']
const paymentMethods = ['Cash', 'Bank Transfer', 'Mobile Money']

const money = (n: number) => n.toFixed(2)

export default function ExpenseRecordsPage() {
  const [expenses, setExpenses] = useState(initialExpenses)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const pageSize = 8

  const [role, setRole] = useState<'Manager' | 'Owner' | 'Employee'>('Manager')
  const [showCreate, setShowCreate] = useState(false)
  const [showDetail, setShowDetail] = useState<Expense | null>(null)
  const [reversalExpense, setReversalExpense] = useState<Expense | null>(null)
  const [confirm, setConfirm] = useState<{ expense: Expense; action: 'approve' | 'reject' | 'cancel'; reason?: string } | null>(null)

  const [form, setForm] = useState({ title: '', category: categories[0], amount: '', date: new Date().toISOString().slice(0, 10), paymentMethod: 'Cash' as PaymentMethod, description: '', receipt: false })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const filtered = expenses.filter((e) => {
    const q = query.toLowerCase()
    const matches = e.title.toLowerCase().includes(q)
    const cat = category === 'all' || e.category === category
    const st = status === 'all' || e.status === status
    return matches && cat && st
  })
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize)

  const totals = (s?: ExpenseStatus) => expenses.filter((e) => !s || e.status === s).reduce((a, e) => a + e.amount, 0)

  const handleCreate = () => {
    const nextErrors: Record<string, string> = {}
    if (!form.title.trim()) nextErrors.title = 'Title is required.'
    if (!form.amount || Number(form.amount) <= 0) nextErrors.amount = 'Amount must be greater than zero.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    const newExpense: Expense = {
      id: `e${Date.now()}`, title: form.title.trim(), category: form.category, amount: Number(form.amount),
      date: form.date, paymentMethod: form.paymentMethod, description: form.description,
      createdBy: role, createdDate: form.date, status: 'Pending', approvals: [],
      receipt: form.receipt ? 'Receipt attached' : undefined,
    }
    setExpenses((prev) => [newExpense, ...prev])
    setShowCreate(false)
    setForm({ title: '', category: categories[0], amount: '', date: new Date().toISOString().slice(0, 10), paymentMethod: 'Cash' as PaymentMethod, description: '', receipt: false })
  }

  const canApprove = (e: Expense) => (role === 'Manager' ? e.createdBy !== 'Manager' : role === 'Owner' ? e.createdBy === 'Manager' : false)
  const canCancel = (e: Expense) => ['Pending'].includes(e.status) && (role === 'Manager' || role === 'Owner')

  const updateStatus = (expense: Expense, next: ExpenseStatus, reason?: string) => {
    setExpenses((prev) => prev.map((e) => e.id === expense.id ? { ...e, status: next, approvals: [...e.approvals, { status: next, by: role, date: new Date().toISOString().slice(0, 10), note: reason }] } : e))
    setShowDetail(null)
    setConfirm(null)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div><h1 className="text-2xl font-semibold text-text-primary">Expense Records</h1><p className="text-text-secondary">Demo data</p></div>
        <div className="flex items-center gap-2">
          <select className="h-10 rounded-md border border-border bg-surface px-3 text-sm" value={role} onChange={(e) => setRole(e.target.value as typeof role)} aria-label="Role">
            <option>Manager</option><option>Owner</option><option>Employee</option>
          </select>
          <Button onClick={() => setShowCreate(true)}>Add Expense</Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 [&>*]:flex-1 [&>*]:min-w-0">
        <Card className="p-4"><p className="text-sm text-text-secondary">Total Expenses (approved only)</p><p className="mt-2 text-2xl font-semibold">{money(totals('Approved'))}</p></Card>
        <Card className="p-4"><p className="text-sm text-text-secondary">Pending Expenses</p><p className="mt-2 text-2xl font-semibold">{expenses.filter((e) => e.status === 'Pending').length}</p></Card>
        <Card className="p-4"><p className="text-sm text-text-secondary">Approved Expenses</p><p className="mt-2 text-2xl font-semibold">{expenses.filter((e) => e.status === 'Approved').length}</p></Card>
        <Card className="p-4"><p className="text-sm text-text-secondary">Rejected Expenses</p><p className="mt-2 text-2xl font-semibold">{expenses.filter((e) => e.status === 'Rejected').length}</p></Card>
      </div>

      <Card className="p-4">
        <div className="mb-4 flex flex-col gap-2 md:flex-row">
          <Input placeholder="Search by title" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1) }} />
          <Select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1) }}>
            <option value="all">All categories</option>
            {categories.map((c) => <option key={c}>{c}</option>)}
          </Select>
          <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}>
            <option value="all">All statuses</option>
            {['Pending', 'Approved', 'Rejected', 'Cancelled'].map((s) => <option key={s}>{s}</option>)}
          </Select>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-[900px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr><th className="py-2">Title</th><th className="py-2">Category</th><th className="py-2">Amount</th><th className="py-2">Date</th><th className="py-2">Payment method</th><th className="py-2">Created by</th><th className="py-2">Approval status</th><th className="py-2">Actions</th></tr>
            </thead>
            <tbody>
              {paged.map((e) => (
                <tr key={e.id} className="border-b border-border">
                  <td className="py-2">{e.title}</td><td className="py-2">{e.category}</td><td className="py-2">{money(e.amount)}</td><td className="py-2">{e.date}</td>
                  <td className="py-2">{e.paymentMethod}</td><td className="py-2">{e.createdBy}</td>
                  <td className="py-2"><Badge variant={e.status === 'Approved' ? 'success' : e.status === 'Rejected' ? 'error' : 'warning'}>{e.status}</Badge></td>
                  <td className="py-2"><Button size="sm" variant="secondary" onClick={() => setShowDetail(e)}>Details</Button></td>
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

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-lg border border-border bg-surface p-4">
            <h2 className="mb-3 text-lg font-semibold">New Expense</h2>
            <div className="space-y-3">
              <Input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              {errors.title && <p className="text-sm text-error">{errors.title}</p>}
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{categories.map((c) => <option key={c}>{c}</option>)}</Select>
              <Input type="number" step="0.01" placeholder="Amount (ETB)" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
              {errors.amount && <p className="text-sm text-error">{errors.amount}</p>}
              <div className="flex gap-2">
                <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="flex-1" />
                <Select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value as PaymentMethod })}>{paymentMethods.map((p) => <option key={p}>{p}</option>)}</Select>
              </div>
              <Textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              <div className="flex items-center gap-2">
                <Checkbox id="receipt" checked={form.receipt} onChange={(e) => setForm({ ...form, receipt: e.target.checked })} />
                <label htmlFor="receipt" className="text-sm">Receipt attached</label>
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setShowCreate(false)}>Cancel</Button>
              <Button onClick={handleCreate}>Submit Expense</Button>
            </div>
          </div>
        </div>
      )}

      {showDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-lg border border-border bg-surface p-4">
            <h2 className="mb-3 text-lg font-semibold">Expense Details</h2>
            <div className="space-y-1 text-sm">
              <p><span className="font-medium">Title:</span> {showDetail.title}</p>
              <p><span className="font-medium">Category:</span> {showDetail.category}</p>
              <p><span className="font-medium">Amount:</span> {money(showDetail.amount)} ETB</p>
              <p><span className="font-medium">Payment:</span> {showDetail.paymentMethod}</p>
              <p><span className="font-medium">Date:</span> {showDetail.date}</p>
              <p><span className="font-medium">Created by:</span> {showDetail.createdBy}</p>
              <p><span className="font-medium">Status:</span> {showDetail.status}</p>
              <p><span className="font-medium">Description:</span> {showDetail.description || '-'}</p>
              <p><span className="font-medium">Receipt:</span> {showDetail.receipt || 'None'}</p>
            </div>
            {showDetail.rejectionReason && <p className="mt-2 text-sm text-error">Rejection reason: {showDetail.rejectionReason}</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              {canApprove(showDetail) && <>
                <Button onClick={() => setConfirm({ expense: showDetail, action: 'approve' })}>Approve</Button>
                <Button variant="secondary" onClick={() => setConfirm({ expense: showDetail, action: 'reject' })}>Reject</Button>
              </>}
              {canCancel(showDetail) && <Button variant="secondary" onClick={() => setConfirm({ expense: showDetail, action: 'cancel' })}>Cancel</Button>}
              {showDetail.status !== 'Cancelled' && <Button variant="secondary" onClick={() => setReversalExpense(showDetail)}>Request Reversal</Button>}
            </div>
            <div className="mt-4 flex justify-end"><Button variant="secondary" onClick={() => setShowDetail(null)}>Close</Button></div>
          </div>
        </div>
      )}


      {reversalExpense && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-lg border border-border bg-surface p-4">
            <h2 className="mb-3 text-lg font-semibold">Request Reversal</h2>
            <div className="space-y-2 text-sm">
              <p><span className="font-medium">Original expense:</span> {reversalExpense.title} ({reversalExpense.category})</p>
              <p><span className="font-medium">Amount:</span> {money(reversalExpense.amount)} ETB</p>
              <p><span className="font-medium">Payment method:</span> {reversalExpense.paymentMethod}</p>
              <p><span className="font-medium">Date:</span> {reversalExpense.date}</p>
              <p><span className="font-medium">Previously reversed:</span> No</p>
            </div>
            <div className="mt-3 space-y-2">
              <Input placeholder="Reason for reversal" />
              <Input placeholder="Additional explanation" />
              <Button>Submit reversal request</Button>
            </div>
            <div className="mt-4 flex gap-2">
              <Button variant="secondary" onClick={() => setReversalExpense(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}

      {confirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-lg border border-border bg-surface p-4">
            <h2 className="mb-3 text-lg font-semibold">Confirm {confirm.action}</h2>
            <p className="mb-3 text-sm">Reason:</p>
            <Textarea onChange={(e) => setConfirm({ ...confirm, reason: e.target.value })} />
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirm(null)}>Back</Button>
              <Button onClick={() => updateStatus(confirm.expense, confirm.action === 'approve' ? 'Approved' : confirm.action === 'reject' ? 'Rejected' : 'Cancelled', confirm.reason)}>Confirm</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
