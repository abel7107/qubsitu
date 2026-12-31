import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ClipboardList } from 'lucide-react'
import { Badge, Button, Card, Input, Select } from '../../../components/ui'
import { stockService } from '../../../services/stock/stockService'
import { ProductPicker } from '../components/ProductPicker'
import type { Product } from '../../products/types'
import type { StockMovement, StockMovementKind } from '../types'

const money = (value: number) => value.toFixed(2)
const movementTypes: StockMovementKind[] = [
  'STOCK_IN',
  'STOCK_OUT',
  'ADJUSTMENT_IN',
  'ADJUSTMENT_OUT',
]

function movementLabel(type: StockMovementKind): string {
  return type.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase())
}

export default function StockMovementsPage() {
  const [movements, setMovements] = useState<StockMovement[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [query, setQuery] = useState('')
  const [product, setProduct] = useState<Product | null>(null)
  const [type, setType] = useState<StockMovementKind | ''>('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [detail, setDetail] = useState<StockMovement | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  useEffect(() => {
    let active = true
    void stockService
      .listMovements({
        page,
        limit: 10,
        search: query,
        productId: product?.id,
        type: type || undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      })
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
              : 'Unable to load Stock Movements.',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page, query, product, type, fromDate, toDate])

  const updateFilter = (callback: () => void) => {
    setLoading(true)
    setError('')
    setPage(1)
    callback()
  }

  const openDetail = async (movement: StockMovement) => {
    setDetailLoading(true)
    setDetail(null)
    try {
      setDetail(await stockService.getMovement(movement.id))
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to load movement details.',
      )
    } finally {
      setDetailLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary">Stock Movements</h1>
          <p className="text-text-secondary">Posted inventory movement history</p>
        </div>
        <Link
          to="/inventory/adjustments"
          className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-medium text-text-primary hover:bg-background"
        >
          <ClipboardList className="h-4 w-4" />
          Stock adjustments &amp; approvals
        </Link>
      </div>
      {error && <p role="alert" className="rounded-md bg-error/10 px-3 py-2 text-sm text-error">{error}</p>}

      <Card className="space-y-3 p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <label className="space-y-1 text-sm font-medium">
            Search
            <Input
              placeholder="Reference, Product or source"
              value={query}
              onChange={(event) => updateFilter(() => setQuery(event.target.value))}
            />
          </label>
          <ProductPicker
            activeOnly={false}
            selected={product}
            onSelect={(next) => updateFilter(() => setProduct(next))}
          />
          <label className="space-y-1 text-sm font-medium">
            Movement type
            <Select
              value={type}
              onChange={(event) => updateFilter(() => setType(event.target.value as StockMovementKind | ''))}
            >
              <option value="">All movement types</option>
              {movementTypes.map((item) => <option key={item} value={item}>{movementLabel(item)}</option>)}
            </Select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1 text-sm font-medium">
              From
              <Input type="date" value={fromDate} onChange={(event) => updateFilter(() => setFromDate(event.target.value))} />
            </label>
            <label className="space-y-1 text-sm font-medium">
              To
              <Input type="date" value={toDate} onChange={(event) => updateFilter(() => setToDate(event.target.value))} />
            </label>
          </div>
        </div>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => updateFilter(() => {
            setQuery('')
            setProduct(null)
            setType('')
            setFromDate('')
            setToDate('')
          })}
        >
          Clear filters
        </Button>
      </Card>

      <Card className="p-4">
        <div className="overflow-x-auto">
          <table className="min-w-[900px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr>
                <th className="py-2">Reference</th><th className="py-2">Date</th>
                <th className="py-2">Product</th><th className="py-2">Type</th>
                <th className="py-2">Qty in</th><th className="py-2">Qty out</th>
                <th className="py-2">Balance after</th><th className="py-2">Unit</th>
                <th className="py-2">Unit cost</th><th className="py-2">Total cost</th>
                <th className="py-2">Recorded by</th><th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td className="py-5 text-text-secondary" colSpan={12}>Loading movements…</td></tr>
              ) : movements.length === 0 ? (
                <tr><td className="py-5 text-text-secondary" colSpan={12}>No movements found.</td></tr>
              ) : movements.map((movement) => {
                const isIn = movement.type.endsWith('_IN')
                return (
                  <tr key={movement.id} className="border-b border-border">
                    <td className="py-2">{movement.reference}</td>
                    <td className="py-2">{movement.movementDate}</td>
                    <td className="py-2">{movement.productName} ({movement.productCode})</td>
                    <td className="py-2">
                      <Badge variant={isIn ? 'success' : 'warning'}>{movementLabel(movement.type)}</Badge>
                    </td>
                    <td className="py-2">{isIn ? movement.quantity : '—'}</td>
                    <td className="py-2">{isIn ? '—' : movement.quantity}</td>
                    <td className="py-2">{movement.balanceAfter}</td>
                    <td className="py-2">{movement.unit}</td>
                    <td className="py-2">{money(movement.unitCost)}</td>
                    <td className="py-2">{money(movement.totalCost)}</td>
                    <td className="py-2">{movement.recordedBy.fullName}</td>
                    <td className="py-2">
                      <Button size="sm" variant="secondary" onClick={() => void openDetail(movement)}>Details</Button>
                    </td>
                  </tr>
                )
              })}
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

      {(detailLoading || detail) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg space-y-3 rounded-lg border border-border bg-surface p-4">
            {detailLoading ? (
              <p className="text-sm text-text-secondary">Loading movement details…</p>
            ) : detail ? (
              <>
                <h2 className="text-lg font-semibold">Movement {detail.reference}</h2>
                <p><span className="font-medium">Product:</span> {detail.productName} ({detail.productCode})</p>
                <p><span className="font-medium">Type:</span> {movementLabel(detail.type)}</p>
                <p><span className="font-medium">Quantity:</span> {detail.quantity} {detail.unit}</p>
                <p><span className="font-medium">Balance after:</span> {detail.balanceAfter} {detail.unit}</p>
                <p><span className="font-medium">Cost:</span> {money(detail.unitCost)} × {detail.quantity} = {money(detail.totalCost)} ETB</p>
                <p><span className="font-medium">Source:</span> {detail.source || '—'}</p>
                <p><span className="font-medium">Source reference:</span> {detail.sourceReference || '—'}</p>
                <p><span className="font-medium">Reason:</span> {detail.reason || '—'}</p>
                <p><span className="font-medium">Recorded by:</span> {detail.recordedBy.fullName}</p>
              </>
            ) : null}
            <div className="flex justify-end">
              <Button variant="secondary" onClick={() => { setDetail(null); setDetailLoading(false) }}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
