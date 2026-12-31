import { useEffect, useRef, useState } from 'react'
import { Badge, Button, Card, Input } from '../../../components/ui'
import { useAuth } from '../../../contexts/authContext'
import { stockService } from '../../../services/stock/stockService'
import { ProductPicker } from '../components/ProductPicker'
import type { Product } from '../../products/types'
import type { StockMovement } from '../types'

const money = (value: number) => value.toFixed(2)
const requestKey = () => crypto.randomUUID()

export default function StockInPage() {
  const { role } = useAuth()
  const canRecord = role === 'MANAGER' || role === 'STORE_MANAGER'
  const [product, setProduct] = useState<Product | null>(null)
  const [quantity, setQuantity] = useState('')
  const [unitCost, setUnitCost] = useState('')
  const [source, setSource] = useState('')
  const [sourceReference, setSourceReference] = useState('')
  const [key, setKey] = useState(requestKey)
  const [confirming, setConfirming] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [movements, setMovements] = useState<StockMovement[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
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
      .listMovements({ page, limit: 10, type: 'STOCK_IN' })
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
              : 'Unable to load Stock In history.',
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

  const openForm = () => {
    setProduct(null)
    setQuantity('')
    setUnitCost('')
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
    setQuantity('')
    setUnitCost('')
    setSource('')
    setSourceReference('')
    setKey(requestKey())
    setFormError('')
  }

  const submit = async () => {
    const parsedQuantity = Number(quantity)
    const parsedUnitCost = Number(unitCost)
    if (!product) {
      setFormError('Select an active Product.')
      return
    }
    if (!quantity.trim() || !Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
      setFormError('Quantity must be greater than zero.')
      return
    }
    if (!unitCost.trim() || !Number.isFinite(parsedUnitCost) || parsedUnitCost < 0) {
      setFormError('Unit cost must be zero or greater.')
      return
    }
    if (!source.trim()) {
      setFormError('Source is required.')
      return
    }

    setFormError('')
    setConfirming(true)
  }

  const confirmSubmit = async () => {
    if (savingRef.current || !product) return
    const parsedQuantity = Number(quantity)
    const parsedUnitCost = Number(unitCost)
    savingRef.current = true
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const result = await stockService.stockIn({
        productId: product.id,
        quantity: parsedQuantity,
        unitCost: parsedUnitCost,
        source: source.trim(),
        sourceReference: sourceReference.trim() || undefined,
        idempotencyKey: key,
      })
      setMessage(
        `Stock received. New balance: ${result.balance.quantity} ${result.balance.unit}; WAC ${money(result.balance.weightedAverageCost)} ETB.`,
      )
      setQuantity('')
      setUnitCost('')
      setSource('')
      setSourceReference('')
      setPage(1)
      setLoading(true)
      setReloadKey((value) => value + 1)
      setKey(requestKey())
      setConfirming(false)
      setShowForm(false)
    } catch (requestError) {
      setFormError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to record Stock In.',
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
          <h1 className="text-2xl font-semibold text-text-primary">Stock In</h1>
          <p className="text-sm text-text-secondary">Record an incoming quantity and actual unit cost.</p>
        </div>
        {canRecord && <Button onClick={openForm}>Add Stock In</Button>}
      </div>

      {message && <p role="status" className="rounded-md bg-primary/10 px-3 py-2 text-sm">{message}</p>}
      {error && <p role="alert" className="rounded-md bg-error/10 px-3 py-2 text-sm text-error">{error}</p>}

      {canRecord && showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="stock-in-form-title"
        >
          <div className="w-full max-w-[800px] rounded-2xl border border-border bg-surface p-6 shadow-lg">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 id="stock-in-form-title" className="text-lg font-semibold text-text-primary">Add Stock In</h2>
                <p className="text-sm text-text-secondary">Enter the incoming quantity and actual unit cost.</p>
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
                    setKey(requestKey())
                  }}
                />
                <label className="space-y-1 text-sm font-medium">
                  Quantity ({product?.unit ?? 'Product unit'})
                  <Input
                    type="number"
                    min="0.001"
                    step="0.001"
                    value={quantity}
                    disabled={saving}
                    onChange={(event) => {
                      setQuantity(event.target.value)
                      setKey(requestKey())
                    }}
                  />
                </label>
                <label className="space-y-1 text-sm font-medium">
                  Actual unit cost (ETB / {product?.unit ?? 'unit'})
                  <Input
                    type="number"
                    min="0"
                    step="0.000001"
                    value={unitCost}
                    disabled={saving}
                    onChange={(event) => {
                      setUnitCost(event.target.value)
                      setKey(requestKey())
                    }}
                  />
                </label>
                <label className="space-y-1 text-sm font-medium">
                  Source
                  <Input
                    placeholder="Opening stock, donation, delivery…"
                    value={source}
                    disabled={saving}
                    onChange={(event) => {
                      setSource(event.target.value)
                      setKey(requestKey())
                    }}
                  />
                </label>
                <label className="space-y-1 text-sm font-medium">
                  Source reference (optional)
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
              {formError && <p role="alert" className="text-sm text-error">{formError}</p>}
            </div>
            <div className="mt-4 flex justify-end gap-2 border-t border-border pt-4">
              <Button variant="secondary" disabled={saving} onClick={closeForm}>Cancel</Button>
              <Button disabled={saving} onClick={() => void submit()}>Review Stock In</Button>
            </div>
          </div>
        </div>
      )}

      {confirming && product && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md space-y-3 rounded-lg border border-border bg-surface p-4">
            <h2 className="text-lg font-semibold">Confirm Stock In</h2>
            <p className="text-sm">Add {quantity} {product.unit} of {product.name} at {money(Number(unitCost))} ETB per {product.unit}?</p>
            <p className="text-xs text-text-secondary">The receipt will update quantity and WAC in one transaction.</p>
            {formError && <p role="alert" className="text-sm text-error">{formError}</p>}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" disabled={saving} onClick={() => setConfirming(false)}>Cancel</Button>
              <Button disabled={saving} onClick={() => void confirmSubmit()}>
                {saving ? 'Recording…' : 'Confirm Receipt'}
              </Button>
            </div>
          </div>
        </div>
      )}

      <Card className="p-4">
        <h2 className="mb-3 text-base font-semibold">Stock In History</h2>
        <div className="overflow-x-auto">
          <table className="min-w-[900px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr>
                <th className="py-2">Reference</th><th className="py-2">Date</th>
                <th className="py-2">Product</th><th className="py-2">Source</th>
                <th className="py-2">Source ref</th><th className="py-2">Quantity</th>
                <th className="py-2">Unit cost</th><th className="py-2">Total cost</th>
                <th className="py-2">Recorded by</th><th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td className="py-5 text-text-secondary" colSpan={10}>Loading Stock In history…</td></tr>
              ) : movements.length === 0 ? (
                <tr><td className="py-5 text-text-secondary" colSpan={10}>No Stock In records found.</td></tr>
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
                  <td className="py-2"><Badge variant="success">Posted</Badge></td>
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
