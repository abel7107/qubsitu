import { useEffect, useRef, useState } from 'react'
import { Badge, Button, Card, Input } from '../../../components/ui'
import { useAuth } from '../../../contexts/authContext'
import { stockService } from '../../../services/stock/stockService'
import { ProductPicker } from '../components/ProductPicker'
import type { Product } from '../../products/types'
import type { StockBalance, StockMovement } from '../types'

const money = (value: number) => value.toFixed(2)
const requestKey = () => crypto.randomUUID()

export default function StockOutPage() {
  const { role } = useAuth()
  const canRecord = role === 'MANAGER' || role === 'STORE_MANAGER'
  const [product, setProduct] = useState<Product | null>(null)
  const [balanceResult, setBalanceResult] = useState<{
    productId: string
    balance?: StockBalance
    error?: string
  } | null>(null)
  const [balanceReloadKey, setBalanceReloadKey] = useState(0)
  const [quantity, setQuantity] = useState('')
  const [source, setSource] = useState('')
  const [sourceReference, setSourceReference] = useState('')
  const [key, setKey] = useState(requestKey)
  const [confirming, setConfirming] = useState(false)
  const [movements, setMovements] = useState<StockMovement[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const savingRef = useRef(false)
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [message, setMessage] = useState('')
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    let active = true
    void stockService
      .listMovements({ page, limit: 10, type: 'STOCK_OUT' })
      .then((result) => {
        if (!active) return
        setMovements(result.items)
        setTotalPages(Math.max(1, result.pagination.totalPages))
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : 'Unable to load Stock Out history.',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page, reloadKey])

  useEffect(() => {
    let active = true
    if (!product) return
    void stockService
      .getBalance(product.id)
      .then((balance) => {
        if (active) setBalanceResult({ productId: product.id, balance })
      })
      .catch((requestError: unknown) => {
        if (active) {
          setBalanceResult({
            productId: product.id,
            error:
              requestError instanceof Error
                ? requestError.message
                : 'Unable to load the stock balance.',
          })
        }
      })
    return () => {
      active = false
    }
  }, [product, balanceReloadKey])

  const balance =
    product && balanceResult?.productId === product.id
      ? balanceResult.balance
      : undefined
  const balanceError =
    product && balanceResult?.productId === product.id
      ? balanceResult.error
      : undefined
  const balanceLoading = Boolean(product) && !balance && !balanceError

  const openForm = () => {
    setProduct(null)
    setBalanceResult(null)
    setQuantity('')
    setSource('')
    setSourceReference('')
    setKey(requestKey())
    setConfirming(false)
    setFormError('')
    setMessage('')
    setShowForm(true)
  }

  const closeForm = () => {
    if (savingRef.current) return
    setShowForm(false)
    setConfirming(false)
    setProduct(null)
    setBalanceResult(null)
    setQuantity('')
    setSource('')
    setSourceReference('')
    setKey(requestKey())
    setFormError('')
  }

  const submit = () => {
    const parsedQuantity = Number(quantity)
    if (!product) {
      setFormError('Select an active Product.')
      return
    }
    if (!balance) {
      setFormError('Wait for the current balance to load.')
      return
    }
    if (!quantity.trim() || !Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
      setFormError('Quantity must be greater than zero.')
      return
    }
    if (parsedQuantity > balance.quantity) {
      setFormError('Quantity cannot exceed available stock.')
      return
    }
    if (!source.trim()) {
      setFormError('Reason/source is required.')
      return
    }
    setFormError('')
    setConfirming(true)
  }

  const confirmSubmit = async () => {
    if (savingRef.current || !product) return
    savingRef.current = true
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const result = await stockService.stockOut({
        productId: product.id,
        quantity: Number(quantity),
        source: source.trim(),
        sourceReference: sourceReference.trim() || undefined,
        idempotencyKey: key,
      })
      setMessage(
        `Stock issued. Balance: ${result.balance.quantity} ${result.balance.unit}; cost ${money(result.movement.totalCost)} ETB at WAC.`,
      )
      setQuantity('')
      setSource('')
      setSourceReference('')
      setKey(requestKey())
      setConfirming(false)
      setPage(1)
      setLoading(true)
      setReloadKey((value) => value + 1)
      setBalanceReloadKey((value) => value + 1)
      setShowForm(false)
    } catch (requestError) {
      setFormError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to record Stock Out.',
      )
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary">Stock Out</h1>
          <p className="text-sm text-text-secondary">Issue stock at the current weighted average cost.</p>
        </div>
        {canRecord && <Button onClick={openForm}>Add Stock Out</Button>}
      </div>
      {message && <p role="status" className="rounded-md bg-primary/10 px-3 py-2 text-sm">{message}</p>}
      {error && <p role="alert" className="rounded-md bg-error/10 px-3 py-2 text-sm text-error">{error}</p>}

      {canRecord && showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="stock-out-form-title"
        >
          <div className="w-full max-w-[800px] rounded-2xl border border-border bg-surface p-6 shadow-lg">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 id="stock-out-form-title" className="text-lg font-semibold text-text-primary">Add Stock Out</h2>
                <p className="text-sm text-text-secondary">Issue stock at the current weighted average cost.</p>
              </div>
              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="text-text-secondary hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            <div className="max-h-[65vh] space-y-4 overflow-y-auto pr-1">
              <div className="grid gap-3 sm:grid-cols-2">
                <ProductPicker
                  selected={product}
                  onSelect={(next) => {
                    setProduct(next)
                    setBalanceResult(null)
                    setKey(requestKey())
                    setFormError('')
                  }}
                />
                <div className="rounded-md bg-background p-3 text-sm">
                  <p className="font-medium">Available balance</p>
                  {!product ? (
                    <p className="text-text-secondary">Select a Product.</p>
                  ) : balanceLoading ? (
                    <p className="text-text-secondary">Loading balance…</p>
                  ) : balanceError ? (
                    <p role="alert" className="text-error">{balanceError}</p>
                  ) : balance ? (
                    <>
                      <p>{balance.quantity} {balance.unit}</p>
                      <p className="text-text-secondary">WAC: {money(balance.weightedAverageCost)} ETB / {balance.unit}</p>
                    </>
                  ) : null}
                </div>
                <label className="space-y-1 text-sm font-medium">
                  Quantity ({product?.unit ?? 'Product unit'})
                  <Input
                    type="number"
                    min="0.001"
                    step="0.001"
                    max={balance?.quantity}
                    value={quantity}
                    disabled={saving}
                    onChange={(event) => {
                      setQuantity(event.target.value)
                      setKey(requestKey())
                    }}
                  />
                </label>
                <label className="space-y-1 text-sm font-medium">
                  Reason / source
                  <Input
                    value={source}
                    disabled={saving}
                    onChange={(event) => {
                      setSource(event.target.value)
                      setKey(requestKey())
                    }}
                  />
                </label>
                <label className="space-y-1 text-sm font-medium">
                  Reference (optional)
                  <Input
                    value={sourceReference}
                    disabled={saving}
                    onChange={(event) => {
                      setSourceReference(event.target.value)
                      setKey(requestKey())
                    }}
                  />
                </label>
              </div>
              {formError && !confirming && <p role="alert" className="text-sm text-error">{formError}</p>}
            </div>
            <div className="mt-4 flex justify-end gap-2 border-t border-border pt-4">
              <Button variant="secondary" disabled={saving} onClick={closeForm}>Cancel</Button>
              <Button disabled={saving || balanceLoading} onClick={submit}>Review Stock Out</Button>
            </div>
          </div>
        </div>
      )}

      {confirming && product && balance && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md space-y-3 rounded-lg border border-border bg-surface p-4">
            <h2 className="text-lg font-semibold">Confirm Stock Out</h2>
            <p className="text-sm">Issue {quantity} {balance.unit} of {product.name} from {balance.quantity} {balance.unit} available?</p>
            <p className="text-xs text-text-secondary">The current WAC will be recorded as the issue cost. The request will be rejected if stock changes before posting.</p>
            {formError && <p role="alert" className="text-sm text-error">{formError}</p>}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" disabled={saving} onClick={() => setConfirming(false)}>Cancel</Button>
              <Button disabled={saving} onClick={() => void confirmSubmit()}>
                {saving ? 'Recording…' : 'Confirm Issue'}
              </Button>
            </div>
          </div>
        </div>
      )}

      <Card className="p-4">
        <h2 className="mb-3 text-base font-semibold">Stock Out History</h2>
        <div className="overflow-x-auto">
          <table className="min-w-[900px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr>
                <th className="py-2">Reference</th><th className="py-2">Date</th>
                <th className="py-2">Product</th><th className="py-2">Source / reason</th>
                <th className="py-2">Reference</th><th className="py-2">Quantity</th>
                <th className="py-2">WAC</th><th className="py-2">Total cost</th>
                <th className="py-2">Recorded by</th><th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td className="py-5 text-text-secondary" colSpan={10}>Loading Stock Out history…</td></tr>
              ) : movements.length === 0 ? (
                <tr><td className="py-5 text-text-secondary" colSpan={10}>No Stock Out records found.</td></tr>
              ) : movements.map((movement) => (
                <tr key={movement.id} className="border-b border-border">
                  <td className="py-2">{movement.reference}</td>
                  <td className="py-2">{movement.movementDate}</td>
                  <td className="py-2">{movement.productName} ({movement.productCode})</td>
                  <td className="py-2">{movement.source || '—'}</td>
                  <td className="py-2">{movement.sourceReference || '—'}</td>
                  <td className="py-2">{movement.quantity} {movement.unit}</td>
                  <td className="py-2">{money(movement.unitCost)}</td>
                  <td className="py-2">{money(movement.totalCost)}</td>
                  <td className="py-2">{movement.recordedBy.fullName}</td>
                  <td className="py-2"><Badge variant="warning">Posted</Badge></td>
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
    </div>
  )
}
