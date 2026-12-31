import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badge, Button, Card, Input, Select } from '../../../components/ui'
import { purchaseService } from '../../../services/purchases/purchaseService'
import type { Purchase } from '../types'

export default function PurchaseManagementPage() {
  const navigate = useNavigate()
  const [items, setItems] = useState<Purchase[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [search, setSearch] = useState('')
  const [sellerSource, setSellerSource] = useState('')
  const [paymentStatus, setPaymentStatus] = useState('')
  const [receivingStatus, setReceivingStatus] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    void purchaseService.list({
      page, limit: 20, search: search || undefined,
      ...(sellerSource && { sellerSource: sellerSource as 'REGISTERED_PARTY' | 'UNREGISTERED_SELLER' }),
      ...(paymentStatus && { paymentStatus: paymentStatus as Purchase['paymentStatus'] }),
      ...(receivingStatus && { receivingStatus: receivingStatus as Purchase['receivingStatus'] }),
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
    }).then((result) => {
      if (!active) return
      setItems(result.items)
      setTotalPages(Math.max(1, result.pagination.totalPages))
      setError('')
    }).catch((requestError) => {
      if (active) setError(requestError instanceof Error ? requestError.message : 'Unable to load purchases.')
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [page, search, sellerSource, paymentStatus, receivingStatus, fromDate, toDate])

  const paid = (purchase: Purchase) => purchase.payments.reduce((sum, payment) => sum + payment.amount, 0)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-semibold text-text-primary">Purchases</h1><p className="text-sm text-text-secondary">Unified purchasing lifecycle</p></div>
        <Button onClick={() => navigate('/purchases/new')}>New purchase</Button>
      </div>
      <Card className="grid gap-3 p-4 md:grid-cols-3">
        <label className="space-y-1 text-sm font-medium">Search<Input value={search} placeholder="Reference or seller" onChange={(event) => { setSearch(event.target.value); setPage(1) }} /></label>
        <label className="space-y-1 text-sm font-medium">Seller source<Select value={sellerSource} onChange={(event) => { setSellerSource(event.target.value); setPage(1) }}><option value="">All sources</option><option value="REGISTERED_PARTY">Registered</option><option value="UNREGISTERED_SELLER">Unregistered</option></Select></label>
        <label className="space-y-1 text-sm font-medium">Payment status<Select value={paymentStatus} onChange={(event) => { setPaymentStatus(event.target.value); setPage(1) }}><option value="">All statuses</option><option value="UNPAID">Unpaid</option><option value="PARTIALLY_PAID">Partially paid</option><option value="PAID">Paid</option></Select></label>
        <label className="space-y-1 text-sm font-medium">Receiving status<Select value={receivingStatus} onChange={(event) => { setReceivingStatus(event.target.value); setPage(1) }}><option value="">All statuses</option><option value="NOT_RECEIVED">Not received</option><option value="PARTIALLY_RECEIVED">Partially received</option><option value="RECEIVED">Received</option></Select></label>
        <label className="space-y-1 text-sm font-medium">From<Input type="date" value={fromDate} onChange={(event) => { setFromDate(event.target.value); setPage(1) }} /></label>
        <label className="space-y-1 text-sm font-medium">To<Input type="date" value={toDate} onChange={(event) => { setToDate(event.target.value); setPage(1) }} /></label>
      </Card>
      {error && <p role="alert" className="rounded-md bg-error/10 px-3 py-2 text-sm text-error">{error}</p>}
      <Card className="p-4">
        <div className="overflow-x-auto">
          <table className="min-w-[1000px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary"><tr><th className="py-2">Reference</th><th>Date</th><th>Seller</th><th>Total</th><th>Paid</th><th>Outstanding</th><th>Payment</th><th>Receiving</th><th>Created by</th><th>Actions</th></tr></thead>
            <tbody>
              {items.map((purchase) => {
                const totalPaid = paid(purchase)
                return <tr key={purchase.id} className="border-b border-border">
                  <td className="py-2 font-medium">{purchase.reference}</td><td>{purchase.purchaseDate.slice(0, 10)}</td><td>{purchase.sellerNameSnapshot}</td>
                  <td>{purchase.total.toFixed(2)} ETB</td><td>{totalPaid.toFixed(2)} ETB</td><td>{Math.max(0, purchase.total - totalPaid).toFixed(2)} ETB</td>
                  <td><Badge>{purchase.paymentStatus.replaceAll('_', ' ')}</Badge></td><td><Badge>{purchase.receivingStatus.replaceAll('_', ' ')}</Badge></td>
                  <td>{purchase.createdBy.fullName}</td><td><Button size="sm" variant="secondary" onClick={() => navigate(`/purchases/${purchase.id}`)}>Details</Button></td>
                </tr>
              })}
              {!loading && items.length === 0 && <tr><td colSpan={10} className="py-6 text-center text-text-secondary">No purchases found.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex items-center justify-between"><span className="text-xs text-text-secondary">Page {page} of {totalPages}</span><div className="flex gap-2"><Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button><Button size="sm" variant="secondary" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button></div></div>
      </Card>
    </div>
  )
}
