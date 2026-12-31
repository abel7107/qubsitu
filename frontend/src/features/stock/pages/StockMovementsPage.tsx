import { useEffect, useState } from 'react'
import { Badge, Button, Card, Input, Select } from '../../../components/ui'
import { stockService } from '../../../services/stock/stockService'
import { ProductPicker } from '../components/ProductPicker'
import type { Product } from '../../products/types'
import type { StockMovement, StockMovementKind } from '../types'

const money = (value: number) => value.toFixed(2)
type MovementFilter = '' | Extract<StockMovementKind, 'STOCK_IN' | 'STOCK_OUT'>
const movementTypes: Exclude<MovementFilter, ''>[] = [
  'STOCK_IN',
  'STOCK_OUT',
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
  const [type, setType] = useState<MovementFilter>('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [detail, setDetail] = useState<StockMovement | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  useEffect(() => {
    let active = true
    const filters = {
      search: query,
      productId: product?.id,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
    }

    const loadMovements = async () => {
      try {
        if (type) {
          const result = await stockService.listMovements({
            ...filters,
            page,
            limit: 10,
            type,
          })
          if (!active) return
          setMovements(result.items)
          setTotalPages(Math.max(1, result.pagination.totalPages))
          return
        }

        const [stockIn, stockOut] = await Promise.all([
          stockService.listMovements({ ...filters, page: 1, limit: 1, type: 'STOCK_IN' }),
          stockService.listMovements({ ...filters, page: 1, limit: 1, type: 'STOCK_OUT' }),
        ])
        if (!active) return

        const total = stockIn.pagination.total + stockOut.pagination.total
        const totalPages = Math.max(1, Math.ceil(total / 10))
        setTotalPages(totalPages)
        if (total === 0) {
          setMovements([])
          return
        }

        const requiredCount = Math.min(page * 10, total)
        const stockMovements: StockMovement[] = []
        let scanPage = 1
        let scanTotalPages = 1
        while (stockMovements.length < requiredCount && scanPage <= scanTotalPages) {
          const result = await stockService.listMovements({
            ...filters,
            page: scanPage,
            limit: 100,
          })
          if (!active) return
          scanTotalPages = result.pagination.totalPages
          stockMovements.push(
            ...result.items.filter(
              (movement) => movement.type === 'STOCK_IN' || movement.type === 'STOCK_OUT',
            ),
          )
          scanPage += 1
        }
        setMovements(stockMovements.slice((page - 1) * 10, page * 10))
      } catch (requestError: unknown) {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : 'Unable to load Stock Movements.',
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    void loadMovements()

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
          <p className="text-sm text-text-secondary">Combined Stock In and Stock Out history</p>
        </div>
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
              onChange={(event) => updateFilter(() => setType(event.target.value as MovementFilter))}
            >
              <option value="">All</option>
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
          <table className="w-full min-w-[1540px] table-fixed text-sm">
            <colgroup>
              <col className="w-[220px]" />
              <col className="w-[120px]" />
              <col className="w-[160px]" />
              <col className="w-[130px]" />
              <col className="w-[110px]" />
              <col className="w-[110px]" />
              <col className="w-[120px]" />
              <col className="w-[80px]" />
              <col className="w-[110px]" />
              <col className="w-[130px]" />
              <col className="w-[150px]" />
              <col className="w-[100px]" />
            </colgroup>
            <thead className="border-b border-border bg-background text-left text-text-secondary">
              <tr>
                <th className="whitespace-nowrap px-3 py-3">Reference</th>
                <th className="whitespace-nowrap px-3 py-3">Date</th>
                <th className="px-3 py-3">Product</th>
                <th className="whitespace-nowrap px-3 py-3">Movement Type</th>
                <th className="whitespace-nowrap px-3 py-3 text-right">Quantity In</th>
                <th className="whitespace-nowrap px-3 py-3 text-right">Quantity Out</th>
                <th className="whitespace-nowrap px-3 py-3 text-right">Balance After</th>
                <th className="whitespace-nowrap px-3 py-3">Unit</th>
                <th className="whitespace-nowrap px-3 py-3 text-right">Unit Cost</th>
                <th className="whitespace-nowrap px-3 py-3 text-right">Total Cost</th>
                <th className="px-3 py-3">Recorded By</th>
                <th className="px-3 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td className="px-3 py-5 text-text-secondary" colSpan={12}>Loading movements…</td></tr>
              ) : movements.length === 0 ? (
                <tr><td className="px-3 py-5 text-text-secondary" colSpan={12}>No movements found.</td></tr>
              ) : movements.map((movement) => {
                const isIn = movement.type === 'STOCK_IN'
                return (
                  <tr key={movement.id} className="border-b border-border align-middle">
                    <td className="break-words px-3 py-3">{movement.reference}</td>
                    <td className="whitespace-nowrap px-3 py-3">{movement.movementDate}</td>
                    <td className="break-words px-3 py-3">{movement.productName} ({movement.productCode})</td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <Badge variant={isIn ? 'success' : 'warning'}>{movementLabel(movement.type)}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">{isIn ? movement.quantity : '—'}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">{isIn ? '—' : movement.quantity}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">{movement.balanceAfter}</td>
                    <td className="whitespace-nowrap px-3 py-3">{movement.unit}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">{money(movement.unitCost)}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">{money(movement.totalCost)}</td>
                    <td className="break-words px-3 py-3">{movement.recordedBy.fullName}</td>
                    <td className="px-3 py-3 text-center">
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
