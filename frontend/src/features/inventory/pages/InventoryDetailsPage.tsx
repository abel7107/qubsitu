import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Badge, Button, Card } from '../../../components/ui'
import { stockService } from '../../../services/stock/stockService'
import type { StockBalance, StockMovement } from '../../stock/types'

const money = (value: number) => value.toFixed(2)

function statusLabel(status: StockBalance['stockStatus']): string {
  if (status === 'OUT_OF_STOCK') return 'Out of Stock'
  return status === 'LOW_STOCK' ? 'Low Stock' : 'In Stock'
}

export default function InventoryDetailsPage() {
  const { productId } = useParams()
  const [result, setResult] = useState<{
    productId: string
    loadedPage: number
    balance?: StockBalance
    movements: StockMovement[]
    totalPages: number
    error?: string
  } | null>(null)
  const [page, setPage] = useState(1)

  useEffect(() => {
    let active = true
    if (!productId) return
    void Promise.all([
      stockService.getBalance(productId),
      stockService.listMovements({ page, limit: 10, productId }),
    ])
      .then(([balance, movementResult]) => {
        if (!active) return
        setResult({
          productId,
          loadedPage: page,
          balance,
          movements: movementResult.items,
          totalPages: Math.max(1, movementResult.pagination.totalPages),
        })
      })
      .catch((requestError: unknown) => {
        if (active) {
          setResult({
            productId,
            loadedPage: page,
            movements: [],
            totalPages: 1,
            error:
              requestError instanceof Error
                ? requestError.message
                : 'Unable to load inventory details.',
          })
        }
      })
    return () => {
      active = false
    }
  }, [productId, page])

  if (!productId) {
    return <p role="alert" className="text-sm text-error">Product id is missing.</p>
  }
  if (!result || result.productId !== productId) {
    return <p className="text-sm text-text-secondary">Loading inventory details…</p>
  }
  if (result.error || !result.balance) {
    return (
      <div className="space-y-4">
        <p role="alert" className="rounded-md bg-error/10 px-3 py-2 text-sm text-error">
          {result.error || 'Product not found.'}
        </p>
        <Link className="text-sm text-primary hover:underline" to="/inventory">Back to Inventory</Link>
      </div>
    )
  }

  const balance = result.balance
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link className="text-sm text-primary hover:underline" to="/inventory">Inventory</Link>
          <h1 className="mt-1 text-2xl font-semibold text-text-primary">{balance.productName}</h1>
          <p className="text-text-secondary">{balance.productCode} · {balance.category}</p>
        </div>
        <Badge variant={balance.stockStatus === 'IN_STOCK' ? 'success' : balance.stockStatus === 'LOW_STOCK' ? 'warning' : 'error'}>
          {statusLabel(balance.stockStatus)}
        </Badge>
      </div>

      <div className="flex flex-wrap gap-4 [&>*]:flex-1 [&>*]:min-w-0">
        <Card className="space-y-2 p-4">
          <h2 className="text-base font-semibold">Current balance</h2>
          <p><span className="font-medium">Quantity:</span> {balance.initialized ? balance.quantity : '0 (no stock recorded)'} {balance.unit}</p>
          <p><span className="font-medium">Minimum stock:</span> {balance.minimumStock} {balance.unit}</p>
          <p><span className="font-medium">Weighted average cost:</span> {money(balance.weightedAverageCost)} ETB / {balance.unit}</p>
          <p><span className="font-medium">Inventory value:</span> {money(balance.inventoryValue)} ETB</p>
          {!balance.initialized && (
            <p className="text-sm text-text-secondary">No Stock In entry has been recorded; this is the system balance, not an imported physical count.</p>
          )}
        </Card>
        <Card className="space-y-2 p-4">
          <h2 className="text-base font-semibold">Product status</h2>
          <p>{balance.productStatus === 'ACTIVE' ? 'Active' : 'Inactive'}</p>
          <p className="text-sm text-text-secondary">
            Stock In and Stock Out require an active Product. Historical balances and movements remain available.
          </p>
        </Card>
      </div>

      <Card className="p-4">
        <h2 className="mb-3 text-base font-semibold">Movement history</h2>
        <div className="overflow-x-auto">
          <table className="min-w-[700px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr>
                <th className="py-2">Reference</th><th className="py-2">Date</th>
                <th className="py-2">Type</th><th className="py-2">Added</th>
                <th className="py-2">Removed</th><th className="py-2">Balance after</th>
                <th className="py-2">Recorded by</th>
              </tr>
            </thead>
            <tbody>
              {result.loadedPage !== page ? (
                <tr><td className="py-5 text-text-secondary" colSpan={7}>Loading movement history…</td></tr>
              ) : result.movements.length === 0 ? (
                <tr><td className="py-5 text-text-secondary" colSpan={7}>No stock movements recorded.</td></tr>
              ) : result.movements.map((movement) => {
                const isIn = movement.type.endsWith('_IN')
                return (
                  <tr key={movement.id} className="border-b border-border">
                    <td className="py-2">{movement.reference}</td>
                    <td className="py-2">{movement.movementDate}</td>
                    <td className="py-2">{movement.type.replaceAll('_', ' ')}</td>
                    <td className="py-2">{isIn ? `${movement.quantity} ${movement.unit}` : '—'}</td>
                    <td className="py-2">{isIn ? '—' : `${movement.quantity} ${movement.unit}`}</td>
                    <td className="py-2">{movement.balanceAfter} {movement.unit}</td>
                    <td className="py-2">{movement.recordedBy.fullName}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex items-center justify-between text-sm">
          <span>Page {page} of {result.totalPages}</span>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
            <Button size="sm" variant="secondary" disabled={page >= result.totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button>
          </div>
        </div>
      </Card>
    </div>
  )
}
