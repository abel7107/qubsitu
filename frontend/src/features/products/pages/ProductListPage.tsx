import { useState } from 'react'
import { Button, Card, Input, Badge } from '../../../components/ui'
import { products as initial } from '../data/demoData'
import type { Product } from '../types'

export default function ProductListPage() {
  const [items] = useState<Product[]>(initial)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState('name')
  const [page, setPage] = useState(1)
  const pageSize = 10

  let filtered = items.filter((p) => {
    const q = query.toLowerCase()
    const matches = p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q)
    const catOk = category === 'all' || p.category === category
    const stOk = status === 'all' || p.status === status
    return matches && catOk && stOk
  })
  filtered = [...filtered].sort((a, b) => {
    if (sort === 'name') return a.name.localeCompare(b.name)
    if (sort === 'code') return a.code.localeCompare(b.code)
    if (sort === 'stock') return b.currentStock - a.currentStock
    return 0
  })
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize)

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div><h1 className="text-2xl font-semibold text-text-primary">Products</h1><p className="text-text-secondary">Demo data</p></div>
        <Button>Add product</Button>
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
          <select className="h-10 rounded-md border border-border bg-surface px-3 text-sm" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <select className="h-10 rounded-md border border-border bg-surface px-3 text-sm" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="name">Sort: Name</option>
            <option value="code">Sort: Code</option>
            <option value="stock">Sort: Stock</option>
          </select>
          <Button variant="secondary" onClick={() => { setQuery(''); setCategory('all'); setStatus('all'); setSort('name'); setPage(1) }}>Clear</Button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-[900px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr>
                <th className="py-2">Product code</th><th className="py-2">Product name</th><th className="py-2">Category</th><th className="py-2">Unit</th>
                <th className="py-2">Current stock</th><th className="py-2">Minimum stock</th><th className="py-2">Average cost</th><th className="py-2">Selling price</th>
                <th className="py-2">Status</th><th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((p) => (
                <tr key={p.id} className="border-b border-border">
                  <td className="py-2">{p.code}</td><td className="py-2">{p.name}</td><td className="py-2">{p.category}</td><td className="py-2">{p.unit}</td>
                  <td className="py-2">{p.currentStock}</td><td className="py-2">{p.minimumStock}</td>
                  <td className="py-2">{p.averageCost.toFixed(2)}</td><td className="py-2">{p.sellingPrice.toFixed(2)}</td>
                  <td className="py-2"><Badge variant={p.status === 'active' ? 'success' : 'default'}>{p.status}</Badge></td>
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
