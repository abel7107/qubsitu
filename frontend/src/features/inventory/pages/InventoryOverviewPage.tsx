import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Button, Card, Input, Select } from '../../../components/ui'
import { stockService } from '../../../services/stock/stockService'
import type { StockBalance } from '../../stock/types'
import type { InventoryStockStatus } from '../../stock/types'

const money = (value: number) => value.toFixed(2)
const stockStatuses: InventoryStockStatus[] = [
  'IN_STOCK',
  'LOW_STOCK',
  'OUT_OF_STOCK',
]

function statusLabel(status: InventoryStockStatus): string {
  return status.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function statusVariant(status: InventoryStockStatus): 'success' | 'warning' | 'error' {
  if (status === 'IN_STOCK') return 'success'
  return status === 'LOW_STOCK' ? 'warning' : 'error'
}

export default function InventoryOverviewPage() {
  const [items, setItems] = useState<StockBalance[]>([])
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [stockStatus, setStockStatus] = useState<InventoryStockStatus | ''>('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    void stockService
      .listBalances({
        page,
        limit: 10,
        search: query,
        category: category || undefined,
        stockStatus: stockStatus || undefined,
      })
      .then((result) => {
        if (!active) return
        setItems(result.items)
        setTotal(result.pagination.total)
        setTotalPages(Math.max(1, result.pagination.totalPages))
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : 'Unable to load inventory balances.',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page, query, category, stockStatus])

  const updateFilter = (callback: () => void) => {
    setLoading(true)
    setError('')
    setPage(1)
    callback()
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-text-primary">Inventory</h1>
        <p className="text-text-secondary">Current balances and weighted average cost from Stock Management</p>
      </div>
      {error && <p role="alert" className="rounded-md bg-error/10 px-3 py-2 text-sm text-error">{error}</p>}

      <Card className="p-4">
        <p className="text-sm text-text-secondary">Products matching filters</p>
        <p className="mt-1 text-2xl font-semibold">{total}</p>
      </Card>

      <Card className="p-4">
        <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            placeholder="Search by name or code"
            value={query}
            onChange={(event) => updateFilter(() => setQuery(event.target.value))}
          />
          <Select
            value={category}
            onChange={(event) => updateFilter(() => setCategory(event.target.value))}
          >
            <option value="">All categories</option>
            <option value="GRAIN">Grain</option>
            <option value="SEEDS">Seeds</option>
            <option value="FERTILIZERS">Fertilizers</option>
          </Select>
          <Select
            value={stockStatus}
            onChange={(event) => updateFilter(() => setStockStatus(event.target.value as InventoryStockStatus | ''))}
          >
            <option value="">All stock statuses</option>
            {stockStatuses.map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}
          </Select>
          <Button
            variant="secondary"
            onClick={() => updateFilter(() => {
              setQuery('')
              setCategory('')
              setStockStatus('')
            })}
          >
            Clear filters
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-[900px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr>
                <th className="py-2">Product code</th><th className="py-2">Product name</th>
                <th className="py-2">Category</th><th className="py-2">Current stock</th>
                <th className="py-2">Unit</th><th className="py-2">Minimum stock</th>
                <th className="py-2">WAC (ETB)</th><th className="py-2">Inventory value (ETB)</th>
                <th className="py-2">Status</th><th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td className="py-5 text-text-secondary" colSpan={10}>Loading inventory…</td></tr>
              ) : items.length === 0 ? (
                <tr><td className="py-5 text-text-secondary" colSpan={10}>No inventory balances found.</td></tr>
              ) : items.map((item) => (
                <tr key={item.productId} className="border-b border-border">
                  <td className="py-2">{item.productCode}</td>
                  <td className="py-2">{item.productName}</td>
                  <td className="py-2">{item.category}</td>
                  <td className="py-2">
                    {item.initialized ? item.quantity : '0 (no stock recorded)'}
                  </td>
                  <td className="py-2">{item.unit}</td>
                  <td className="py-2">{item.minimumStock}</td>
                  <td className="py-2">{money(item.weightedAverageCost)}</td>
                  <td className="py-2">{money(item.inventoryValue)}</td>
                  <td className="py-2">
                    <Badge variant={statusVariant(item.stockStatus)}>{statusLabel(item.stockStatus)}</Badge>
                  </td>
                  <td className="py-2">
                    <Link
                      className="inline-flex h-8 items-center rounded-md border border-border px-3 text-xs hover:bg-background"
                      to={`/inventory/${encodeURIComponent(item.productId)}`}
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-text-secondary">
          “0 (no stock recorded)” is the system balance before any Stock In entry, not an imported physical count.
        </p>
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
