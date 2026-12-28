import { useState } from 'react'
import { Button, Card, Input, Badge } from '../../../components/ui'
import { sales as initial } from '../data/demoData'
import type { Sale } from '../types'

export default function SalesListPage() {
  const [items] = useState<Sale[]>(initial)
  const [role, setRole] = useState('Seller')
  const [returnSale, setReturnSale] = useState<Sale | null>(null)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [payment, setPayment] = useState('all')
  const [page, setPage] = useState(1)
  const pageSize = 10

  const filtered = items.filter((s) => {
    const q = query.toLowerCase()
    const matches = s.reference.toLowerCase().includes(q) || s.customerName.toLowerCase().includes(q)
    const st = status === 'all' || s.saleStatus === status
    const pm = payment === 'all' || s.paymentStatus === payment
    return matches && st && pm
  })
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize)
  const paid = (s: Sale) => s.payments.reduce((a, p) => a + p.amount, 0)

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div><h1 className="text-2xl font-semibold text-text-primary">Sales</h1><p className="text-text-secondary">Demo data</p></div>
        <div className="flex items-center gap-2"><select className="h-10 rounded-md border border-border bg-surface px-3 text-sm" value={role} onChange={(e) => setRole(e.target.value)}><option>Seller</option><option>Manager</option><option>Cashier</option></select><Button>New sale</Button></div>
      </div>
      <Card className="p-4">
        <div className="mb-4 flex flex-col gap-2 md:flex-row">
          <Input placeholder="Search by reference or customer" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1) }} />
          <select className="h-10 rounded-md border border-border bg-surface px-3 text-sm" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}>
            <option value="all">All sale statuses</option>
            <option value="Draft">Draft</option>
            <option value="Pending Approval">Pending Approval</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <select className="h-10 rounded-md border border-border bg-surface px-3 text-sm" value={payment} onChange={(e) => { setPayment(e.target.value); setPage(1) }}>
            <option value="all">All payment statuses</option>
            <option value="Unpaid">Unpaid</option>
            <option value="Partially Paid">Partially Paid</option>
            <option value="Paid">Paid</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-[1000px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr>
                <th className="py-2">Reference</th><th className="py-2">Date</th><th className="py-2">Customer</th><th className="py-2">Type</th>
                <th className="py-2">Items</th><th className="py-2">Total (ETB)</th><th className="py-2">Paid (ETB)</th><th className="py-2">Outstanding (ETB)</th>
                <th className="py-2">Sale status</th><th className="py-2">Payment status</th><th className="py-2">Created by</th><th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((s) => (
                <tr key={s.id} className="border-b border-border">
                  <td className="py-2">{s.reference}</td><td className="py-2">{s.date}</td><td className="py-2">{s.customerName}</td><td className="py-2">{s.customerType}</td>
                  <td className="py-2">{s.items.length}</td><td className="py-2">{s.total.toFixed(2)}</td><td className="py-2">{paid(s).toFixed(2)}</td>
                  <td className="py-2">{(s.total - paid(s)).toFixed(2)}</td>
                  <td className="py-2"><Badge variant={s.saleStatus === 'Completed' ? 'success' : 'default'}>{s.saleStatus}</Badge></td>
                  <td className="py-2"><Badge variant={s.paymentStatus === 'Paid' ? 'success' : s.paymentStatus === 'Partially Paid' ? 'warning' : 'error'}>{s.paymentStatus}</Badge></td>
                  <td className="py-2">{s.createdBy}</td>
                  <td className="py-2"><div className="flex gap-1"><Button size="sm" variant="secondary">View</Button>{s.saleStatus !== 'Cancelled' && <Button size="sm" variant="ghost" onClick={() => setReturnSale(s)}>Return</Button>}</div></td>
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

      {returnSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-lg border border-border bg-surface p-4">
            <h2 className="mb-3 text-lg font-semibold">Return</h2>
            <div className="space-y-2 text-sm">
              <p><span className="font-medium">Original sale:</span> {returnSale.reference}</p>
              <p><span className="font-medium">Customer:</span> {returnSale.customerName} ({returnSale.customerType})</p>
              <p><span className="font-medium">Items:</span> {returnSale.items.map((i) => `${i.productName} (${i.productCode})`).join(', ')}</p>
              <p><span className="font-medium">Previously returned:</span> 0</p>
            </div>
            <div className="mt-3 space-y-2">
              <Input placeholder="Return reason" />
              <Input placeholder="Additional notes" />
              <div className="flex gap-2">
                <select className="h-10 flex-1 rounded-md border border-border bg-surface px-3 text-sm"><option>Usable</option><option>Damaged but Repairable</option><option>Unusable</option></select>
                <Button>Submit return request</Button>
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              {role !== 'Seller' && <><Button onClick={() => setReturnSale(null)}>Approve</Button><Button variant="secondary" onClick={() => setReturnSale(null)}>Reject</Button></>}
              <Button variant="secondary" onClick={() => setReturnSale(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
