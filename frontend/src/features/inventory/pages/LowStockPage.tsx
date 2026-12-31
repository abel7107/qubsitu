import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, Input } from '../../../components/ui'
import { stockService } from '../../../services/stock/stockService'
import type { StockBalance } from '../../stock/types'

export default function LowStockPage() {
  const [items, setItems] = useState<StockBalance[]>([])
  const [query, setQuery] = useState('')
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
        stockStatus: 'LOW_STOCK',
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
              : 'Unable to load low-stock products.',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page, query])

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-text-primary">Low Stock</h1>
        <p className="text-text-secondary">Backend balances at or below Product minimum stock</p>
      </div>
      {error && <p role="alert" className="rounded-md bg-error/10 px-3 py-2 text-sm text-error">{error}</p>}
      <Card className="p-4">
        <div className="mb-3 flex flex-wrap gap-2">
          <Input
            placeholder="Search by Product name or code"
            value={query}
            onChange={(event) => {
              setLoading(true)
              setError('')
              setQuery(event.target.value)
              setPage(1)
            }}
          />
          <span className="self-center text-sm text-text-secondary">
            {total} product{total === 1 ? '' : 's'}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-[700px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr>
                <th className="py-2">Product</th><th className="py-2">Code</th>
                <th className="py-2">Current</th><th className="py-2">Minimum</th>
                <th className="py-2">Unit</th><th className="py-2">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td className="py-5 text-text-secondary" colSpan={7}>Loading low-stock products…</td></tr>
              ) : items.length === 0 ? (
                <tr><td className="py-5 text-text-secondary" colSpan={7}>No low-stock products found.</td></tr>
              ) : items.map((item) => (
                <tr key={item.productId} className="border-b border-border">
                  <td className="py-2">{item.productName}</td>
                  <td className="py-2">{item.productCode}</td>
                  <td className="py-2">{item.initialized ? item.quantity : '0 (no stock recorded)'}</td>
                  <td className="py-2">{item.minimumStock}</td>
                  <td className="py-2">{item.unit}</td>
                  <td className="py-2">{item.stockStatus === 'OUT_OF_STOCK' ? 'Out of Stock' : 'Low Stock'}</td>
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
          A Product with no Stock In entry has a system balance of zero; it is not an imported physical count.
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
