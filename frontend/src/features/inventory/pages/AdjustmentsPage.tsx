import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button, Card, Input, Select } from '../../../components/ui'
import { useAuth } from '../../../contexts/authContext'
import { ProductPicker } from '../../../features/stock/components/ProductPicker'
import { stockService } from '../../../services/stock/stockService'
import type { Product } from '../../products/types'
import type { StockAdjustment, StockAdjustmentDirection, StockAdjustmentState } from '../../stock/types'

type Confirmation = { adjustment: StockAdjustment; action: 'approve' | 'reject' } | null

export default function AdjustmentsPage() {
  const { role } = useAuth()
  const isManager = role === 'MANAGER'
  const isStoreManager = role === 'STORE_MANAGER'
  const canRequest = isStoreManager

  const [adjustments, setAdjustments] = useState<StockAdjustment[]>([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [status, setStatus] = useState<StockAdjustmentState | ''>('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const savingRef = useRef(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [product, setProduct] = useState<Product | null>(null)
  const [direction, setDirection] = useState<StockAdjustmentDirection>('DECREASE')
  const [quantity, setQuantity] = useState('')
  const [reason, setReason] = useState('')
  const [confirmation, setConfirmation] = useState<Confirmation>(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    void stockService
      .listAdjustments({ page, limit: 10, status: status || undefined })
      .then((result) => {
        if (!active) return
        setAdjustments(result.items)
        setTotal(result.pagination.total)
        setTotalPages(Math.max(1, result.pagination.totalPages))
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : 'Unable to load adjustments.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page, status, reloadKey])

  const submitRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!product || !quantity || Number(quantity) <= 0 || !reason.trim()) {
      setError('Select a Product, enter a quantity greater than zero, and provide a reason.')
      return
    }
    if (savingRef.current) return
    savingRef.current = true
    setSaving(true)
    setLoading(true)
    setError('')
    setNotice('')
    try {
      await stockService.createAdjustment({
        productId: product.id,
        direction,
        quantity: Number(quantity),
        reason: reason.trim(),
        idempotencyKey: crypto.randomUUID(),
      })
      setProduct(null)
      setQuantity('')
      setReason('')
      setNotice('Adjustment request recorded. Stock will change only after Manager approval.')
      setPage(1)
      setReloadKey((value) => value + 1)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to record adjustment request.')
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  const confirmDecision = async () => {
    if (!confirmation || savingRef.current) return
    if (confirmation.action === 'reject' && !rejectionReason.trim()) {
      setError('Enter a reason for rejecting this adjustment.')
      return
    }
    savingRef.current = true
    setSaving(true)
    setLoading(true)
    setError('')
    setNotice('')
    try {
      if (confirmation.action === 'approve') {
        await stockService.approveAdjustment(confirmation.adjustment.id)
        setNotice('Adjustment approved and stock updated.')
      } else {
        await stockService.rejectAdjustment(confirmation.adjustment.id, rejectionReason.trim())
        setNotice('Adjustment rejected. Stock was not changed.')
      }
      setConfirmation(null)
      setRejectionReason('')
      setReloadKey((value) => value + 1)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to process adjustment.')
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  const statusOptions = [
    { value: '', label: 'All statuses' },
    { value: 'PENDING', label: 'Pending' },
    { value: 'APPROVED', label: 'Approved' },
    { value: 'REJECTED', label: 'Rejected' },
  ]

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-text-primary">Stock Adjustments</h1>
        <p className="text-text-secondary">Requests are auditable; pending requests do not change stock.</p>
      </div>
      {error && <p role="alert" className="rounded-md bg-error/10 px-3 py-2 text-sm text-error">{error}</p>}
      {notice && <p role="status" className="rounded-md bg-success/10 px-3 py-2 text-sm text-success">{notice}</p>}

      {canRequest && (
        <Card className="p-4">
          <h2 className="mb-3 text-base font-semibold">Record adjustment request</h2>
          <form className="grid gap-3 md:grid-cols-2" onSubmit={(event) => void submitRequest(event)}>
            <ProductPicker
              selected={product}
              onSelect={setProduct}
              activeOnly={false}
            />
            <Select
              aria-label="Adjustment direction"
              value={direction}
              onChange={(event) => setDirection(event.target.value as StockAdjustmentDirection)}
              disabled={saving}
            >
              <option value="DECREASE">Decrease stock</option>
              <option value="INCREASE">Increase stock</option>
            </Select>
            <Input
              aria-label="Quantity"
              type="number"
              min="0.000001"
              step="any"
              placeholder="Quantity"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              disabled={saving}
            />
            <Input
              aria-label="Adjustment reason"
              placeholder="Reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              disabled={saving}
            />
            <div className="md:col-span-2">
              <Button type="submit" disabled={saving}>
                {saving ? 'Submitting…' : 'Submit for approval'}
              </Button>
            </div>
          </form>
          <p className="mt-2 text-xs text-text-secondary">
            Positive adjustments use the current weighted average cost and require a positive stock balance.
          </p>
        </Card>
      )}

      <Card className="p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Adjustment history</h2>
            <p className="text-sm text-text-secondary">{total} request{total === 1 ? '' : 's'}</p>
          </div>
          <Select
            aria-label="Filter by status"
            value={status}
            onChange={(event) => {
              setLoading(true)
              setError('')
              setPage(1)
              setStatus(event.target.value as StockAdjustmentState | '')
            }}
          >
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </Select>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-[900px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr>
                <th className="py-2">Reference</th><th className="py-2">Product</th>
                <th className="py-2">Direction</th><th className="py-2">Quantity</th>
                <th className="py-2">Reason</th><th className="py-2">Status</th>
                <th className="py-2">Requested by</th><th className="py-2">Decision</th>
                {isManager && <th className="py-2">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td className="py-5 text-text-secondary" colSpan={isManager ? 9 : 8}>Loading adjustment history…</td></tr>
              ) : adjustments.length === 0 ? (
                <tr><td className="py-5 text-text-secondary" colSpan={isManager ? 9 : 8}>No adjustment requests found.</td></tr>
              ) : adjustments.map((adjustment) => (
                <tr key={adjustment.id} className="border-b border-border">
                  <td className="py-2">{adjustment.reference}</td>
                  <td className="py-2">{adjustment.productName} <span className="text-text-secondary">({adjustment.productCode})</span></td>
                  <td className="py-2">{adjustment.direction === 'INCREASE' ? 'Increase' : 'Decrease'}</td>
                  <td className="py-2">{adjustment.quantity} {adjustment.unit}</td>
                  <td className="py-2">{adjustment.reason}</td>
                  <td className="py-2">{adjustment.status}</td>
                  <td className="py-2">{adjustment.requestedBy.fullName}</td>
                  <td className="py-2">
                    {adjustment.decidedBy ? `${adjustment.decidedBy.fullName}${adjustment.rejectionReason ? ` — ${adjustment.rejectionReason}` : ''}` : '—'}
                  </td>
                  {isManager && (
                    <td className="py-2">
                      {adjustment.status === 'PENDING' ? (
                        <div className="flex gap-2">
                          <Button size="sm" disabled={saving} onClick={() => { setError(''); setConfirmation({ adjustment, action: 'approve' }) }}>Approve</Button>
                          <Button size="sm" variant="secondary" disabled={saving} onClick={() => { setError(''); setRejectionReason(''); setConfirmation({ adjustment, action: 'reject' }) }}>Reject</Button>
                        </div>
                      ) : '—'}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex items-center justify-between text-sm">
          <span>Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" disabled={page <= 1 || loading} onClick={() => { setLoading(true); setError(''); setPage((value) => value - 1) }}>Previous</Button>
            <Button size="sm" variant="secondary" disabled={page >= totalPages || loading} onClick={() => { setLoading(true); setError(''); setPage((value) => value + 1) }}>Next</Button>
          </div>
        </div>
      </Card>

      {confirmation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-labelledby="adjustment-confirm-title">
          <Card className="w-full max-w-md space-y-4 p-5">
            <h2 id="adjustment-confirm-title" className="text-lg font-semibold">
              {confirmation.action === 'approve' ? 'Approve adjustment?' : 'Reject adjustment?'}
            </h2>
            <p className="text-sm text-text-secondary">
              {confirmation.adjustment.direction === 'INCREASE' ? 'Increase' : 'Decrease'} {confirmation.adjustment.quantity} {confirmation.adjustment.unit} of {confirmation.adjustment.productName}.
              {confirmation.action === 'approve' ? ' Approval updates the stock balance.' : ' Rejection leaves the stock balance unchanged.'}
            </p>
            {confirmation.action === 'reject' && (
              <Input
                aria-label="Rejection reason"
                placeholder="Reason for rejection"
                value={rejectionReason}
                onChange={(event) => setRejectionReason(event.target.value)}
                disabled={saving}
              />
            )}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" disabled={saving} onClick={() => setConfirmation(null)}>Cancel</Button>
              <Button variant={confirmation.action === 'reject' ? 'danger' : 'primary'} disabled={saving} onClick={() => void confirmDecision()}>
                {saving ? 'Processing…' : confirmation.action === 'approve' ? 'Confirm approval' : 'Confirm rejection'}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
