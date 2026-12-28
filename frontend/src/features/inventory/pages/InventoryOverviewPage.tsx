import { useState } from 'react'
import { Button, Card, Input, Badge } from '../../../components/ui'
import { inventory } from '../data/demoData'
import type { InventoryItem } from '../types'

function status(i: InventoryItem) {
  if (i.currentStock <= 0) return 'Out of Stock'
  if (i.currentStock <= i.minimumStock) return 'Low Stock'
  return 'In Stock'
}

export default function InventoryOverviewPage() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [stockStatus, setStockStatus] = useState('all')
  const [page, setPage] = useState(1)
  const pageSize = 10

  const filtered = inventory.filter((i) => {
    const q = query.toLowerCase()
    const matches = i.name.toLowerCase().includes(q) || i.code.toLowerCase().includes(q)
    const cat = category === 'all' || i.category === category
    const st = stockStatus === 'all' || status(i) === stockStatus
    return matches && cat && st
  })
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize)

  const totalQty = inventory.reduce((a, i) => a + i.currentStock, 0)
  const totalValue = inventory.reduce((a, i) => a + i.currentStock * i.averageCost, 0)
  const lowCount = inventory.filter((i) => status(i) !== 'In Stock').length

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div><h1 className="text-2xl font-semibold text-text-primary">Inventory</h1><p className="text-text-secondary">Demo data</p></div>
      </div>
      <div className="flex flex-wrap gap-4 [&>*]:flex-1 [&>*]:min-w-0">
        <Card className="p-4"><p className="text-sm text-text-secondary">Active products</p><p className="mt-2 text-2xl font-semibold">{inventory.length}</p></Card>
        <Card className="p-4"><p className="text-sm text-text-secondary">Total quantity</p><p className="mt-2 text-2xl font-semibold">{totalQty}</p></Card>
        <Card className="p-4"><p className="text-sm text-text-secondary">Inventory value (ETB)</p><p className="mt-2 text-2xl font-semibold">{totalValue.toFixed(2)}</p></Card>
        <Card className="p-4"><p className="text-sm text-text-secondary">Low stock</p><p className="mt-2 text-2xl font-semibold">{lowCount}</p></Card>
        <Card className="p-4"><p className="text-sm text-text-secondary">Pending adjustments</p><p className="mt-2 text-2xl font-semibold">1</p></Card>
      </div>
      <Card className="p-4">
        <div className="mb-4 flex flex-col gap-2 md:flex-row">
          <Input placeholder="Search by name or code" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1) }} />
          <select className="h-10 rounded-md border border-border bg-surface px-3 text-sm" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1) }}>
            <option value="all">All categories</option>
            <option value="Grain">Grain</option>
            <option value="Seeds">Seeds</option>
            <option value="Fertilizers">Fertilizers</option>
          </select>
          <select className="h-10 rounded-md border border-border bg-surface px-3 text-sm" value={stockStatus} onChange={(e) => { setStockStatus(e.target.value); setPage(1) }}>
            <option value="all">All statuses</option>
            <option value="In Stock">In Stock</option>
            <option value="Low Stock">Low Stock</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-[900px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr>
                <th className="py-2">Product code</th><th className="py-2">Product name</th><th className="py-2">Category</th><th className="py-2">Current stock</th>
                <th className="py-2">Unit</th><th className="py-2">Minimum stock</th><th className="py-2">Avg cost</th><th className="py-2">Inventory value</th>
                <th className="py-2">Status</th><th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((i) => (
                <tr key={i.productId} className="border-b border-border">
                  <td className="py-2">{i.code}</td><td className="py-2">{i.name}</td><td className="py-2">{i.category}</td><td className="py-2">{i.currentStock}</td>
                  <td className="py-2">{i.unit}</td><td className="py-2">{i.minimumStock}</td><td className="py-2">{i.averageCost.toFixed(2)}</td>
                  <td className="py-2">{(i.currentStock * i.averageCost).toFixed(2)}</td>
                  <td className="py-2"><Badge variant={status(i) === 'In Stock' ? 'success' : status(i) === 'Low Stock' ? 'warning' : 'error'}>{status(i)}</Badge></td>
                  <td className="py-2"><Button size="sm" variant="secondary">View</Button></td>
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
    </div>
  )
}
