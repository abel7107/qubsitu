import { useState } from 'react'
import { Button, Card, Input, Select, Textarea, Badge } from '../../../components/ui'
import { products as initial } from '../data/demoData'
import type { Product, ProductCategory, ProductUnit } from '../types'

const categories: ProductCategory[] = ['Grain', 'Seeds', 'Fertilizers']
const units: ProductUnit[] = ['kg', 'qt', 'bag', 'unit']

const money = (n: number) => n.toFixed(2)

export default function ProductListPage() {
  const [items, setItems] = useState<Product[]>(initial)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState('name')
  const [page, setPage] = useState(1)
  const [role, setRole] = useState('Manager')
  const [showAdd, setShowAdd] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [viewing, setViewing] = useState<Product | null>(null)
  const [deactivating, setDeactivating] = useState<Product | null>(null)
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

  const emptyForm = () => ({
    name: '', code: '', category: 'Grain' as ProductCategory, description: '',
    unit: 'kg' as ProductUnit, bagWeightKg: '', minimumStock: '', sellingPrice: '',
  })
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const handleCreate = () => {
    const next: Record<string, string> = {}
    if (!form.name.trim()) next.name = 'Product name is required.'
    if (!form.code.trim()) next.code = 'Product code is required.'
    else if (items.some((p) => p.code.toLowerCase() === form.code.trim().toLowerCase())) next.code = 'Product code already exists.'
    if (!form.category) next.category = 'Category is required.'
    if (!form.unit) next.unit = 'Unit is required.'
    if (Number(form.bagWeightKg) < 0) next.bagWeightKg = 'Bag weight cannot be negative.'
    if (Number(form.minimumStock) < 0) next.minimumStock = 'Minimum stock cannot be negative.'
    if (Number(form.sellingPrice) < 0) next.sellingPrice = 'Selling price cannot be negative.'
    setErrors(next)
    if (Object.keys(next).length) return
    const product: Product = {
      id: `p${Date.now()}`, code: form.code.trim(), name: form.name.trim(), category: form.category,
      description: form.description, unit: form.unit, bagWeightKg: form.bagWeightKg ? Number(form.bagWeightKg) : undefined,
      minimumStock: Number(form.minimumStock), currentStock: 0, averageCost: 0,
      sellingPrice: Number(form.sellingPrice),
      priceHistory: [{ price: Number(form.sellingPrice), effectiveDate: new Date().toISOString().slice(0, 10) }],
      status: 'active',
    }
    setItems((prev) => [product, ...prev])
    setShowAdd(false)
    setForm(emptyForm())
  }

  const handleEdit = () => {
    if (!editing) return
    const next: Record<string, string> = {}
    if (!form.name.trim()) next.name = 'Product name is required.'
    if (!form.unit) next.unit = 'Unit is required.'
    if (Number(form.bagWeightKg) < 0) next.bagWeightKg = 'Bag weight cannot be negative.'
    if (Number(form.minimumStock) < 0) next.minimumStock = 'Minimum stock cannot be negative.'
    setErrors(next)
    if (Object.keys(next).length) return
    setItems((prev) => prev.map((p) => {
      if (p.id !== editing.id) return p
      const updated: Product = {
        ...p,
        name: form.name.trim(), category: form.category, description: form.description,
        unit: form.unit, bagWeightKg: form.bagWeightKg ? Number(form.bagWeightKg) : undefined,
        minimumStock: Number(form.minimumStock),
        sellingPrice: role === 'Manager' ? Number(form.sellingPrice) : p.sellingPrice,
      }
      if (role === 'Manager' && Number(form.sellingPrice) !== p.sellingPrice) {
        updated.priceHistory = [...p.priceHistory, { price: Number(form.sellingPrice), effectiveDate: new Date().toISOString().slice(0, 10) }]
      }
      return updated
    }))
    setEditing(null)
  }

  const updateStatus = (p: Product, next: 'active' | 'inactive') => {
    setItems((prev) => prev.map((x) => (x.id === p.id ? { ...x, status: next } : x)))
    setDeactivating(null)
  }


  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary">Products</h1>
                  </div>
        <div className="flex items-center gap-2">
          <select className="h-10 rounded-md border border-border bg-surface px-3 text-sm" value={role} onChange={(e) => setRole(e.target.value)}>
            <option>Manager</option><option>Store Manager</option><option>Buyer</option><option>Seller</option><option>Cashier</option>
          </select>
          <Button onClick={() => { setForm(emptyForm()); setErrors({}); setShowAdd(true) }}>Add Product</Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 [&>*]:flex-1 [&>*]:min-w-0">
        <Card className="p-4"><p className="text-sm text-text-secondary">Total Products</p><p className="mt-2 text-2xl font-semibold">{items.length}</p></Card>
        <Card className="p-4"><p className="text-sm text-text-secondary">Active Products</p><p className="mt-2 text-2xl font-semibold">{items.filter((p) => p.status === 'active').length}</p></Card>
        <Card className="p-4"><p className="text-sm text-text-secondary">Low Stock Products</p><p className="mt-2 text-2xl font-semibold">{items.filter((p) => p.currentStock <= p.minimumStock).length}</p></Card>
        <Card className="p-4"><p className="text-sm text-text-secondary">Inactive Products</p><p className="mt-2 text-2xl font-semibold">{items.filter((p) => p.status === 'inactive').length}</p></Card>
      </div>

      <Card className="p-4">
        <div className="mb-4 flex flex-wrap gap-2 [&>*]:flex-1 [&>*]:min-w-0">
          <Input className="md:col-span-2" placeholder="Search by product name or product code" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1) }} />
          <Select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1) }}><option value="all">All categories</option>{categories.map((c) => <option key={c}>{c}</option>)}</Select>
          <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}><option value="all">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></Select>
          <Button variant="secondary" onClick={() => { setQuery(''); setCategory('all'); setStatus('all'); setSort('name'); setPage(1) }}>Clear</Button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-[900px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr>
                <th className="py-2">Product code</th><th className="py-2">Product name</th><th className="py-2">Category</th><th className="py-2">Unit</th>
                <th className="py-2">Current stock</th><th className="py-2">Minimum stock</th><th className="py-2">Selling price</th><th className="py-2">Status</th><th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((p) => (
                <tr key={p.id} className="border-b border-border">
                  <td className="py-2">{p.code}</td><td className="py-2">{p.name}</td><td className="py-2">{p.category}</td><td className="py-2">{p.unit}</td>
                  <td className="py-2">{p.currentStock}</td><td className="py-2">{p.minimumStock}</td><td className="py-2">{money(p.sellingPrice)}</td>
                  <td className="py-2"><Badge variant={p.status === 'active' ? 'success' : 'default'}>{p.status}</Badge></td>
                  <td className="py-2"><div className="flex gap-1">
                    <Button size="sm" variant="secondary" onClick={() => setViewing(p)}>View</Button>
                    <Button size="sm" variant="secondary" onClick={() => { setEditing(p); setForm({ name: p.name, code: p.code, category: p.category, description: p.description ?? '', unit: p.unit, bagWeightKg: p.bagWeightKg ? String(p.bagWeightKg) : '', minimumStock: String(p.minimumStock), sellingPrice: String(p.sellingPrice) }); setErrors({}) }}>Edit</Button>
                    {p.status === 'active' ? <Button size="sm" variant="ghost" onClick={() => setDeactivating(p)}>Deactivate</Button> : <Button size="sm" variant="secondary" onClick={() => updateStatus(p, 'active')}>Activate</Button>}
                  </div></td>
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

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-[800px] rounded-2xl border border-border bg-surface p-6 shadow-lg">
            <div className="mb-4 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-text-primary">Add New Product</h2>
                  <p className="text-sm text-text-secondary">Register a new product in your cooperative inventory.</p>
                </div>
              </div>
              <button type="button" onClick={() => setShowAdd(false)} className="text-text-secondary hover:text-text-primary" aria-label="Close">✕</button>
            </div>
            <div className="max-h-[65vh] space-y-5 overflow-y-auto pr-1">
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-text-primary">Product Information</h3>
                <div className="flex flex-wrap gap-3 [&>*]:flex-1 [&>*]:min-w-0">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-primary">Product Name</label>
                    <Input placeholder="Product name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                    {errors.name && <p className="text-sm text-error">{errors.name}</p>}
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-primary">Product Code / SKU</label>
                    <Input placeholder="Product code / SKU" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
                    {errors.code && <p className="text-sm text-error">{errors.code}</p>}
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-primary">Category</label>
                    <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ProductCategory })}>{categories.map((c) => <option key={c}>{c}</option>)}</Select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-primary">Unit</label>
                    <Select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value as ProductUnit })}>{units.map((u) => <option key={u}>{u}</option>)}</Select>
                  </div>
                </div>
              </section>
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-text-primary">Inventory Settings</h3>
                <div className="flex flex-wrap gap-3 [&>*]:flex-1 [&>*]:min-w-0">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-primary">Bag Weight (kg)</label>
                    <Input type="number" step="0.01" placeholder="Bag weight (kg)" value={form.bagWeightKg} onChange={(e) => setForm({ ...form, bagWeightKg: e.target.value })} />
                    {errors.bagWeightKg && <p className="text-sm text-error">{errors.bagWeightKg}</p>}
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-primary">Minimum Stock</label>
                    <Input type="number" step="0.01" placeholder="Minimum stock" value={form.minimumStock} onChange={(e) => setForm({ ...form, minimumStock: e.target.value })} />
                    {errors.minimumStock && <p className="text-sm text-error">{errors.minimumStock}</p>}
                  </div>
                </div>
              </section>
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-text-primary">Pricing Information</h3>
                <div>
                  <label className="mb-1 block text-sm font-medium text-text-primary">Selling Price (ETB)</label>
                  <Input type="number" step="0.01" placeholder="Selling price (ETB)" value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })} />
                  {errors.sellingPrice && <p className="text-sm text-error">{errors.sellingPrice}</p>}
                </div>
              </section>
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-text-primary">Description</h3>
                <Textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </section>
            </div>
            <div className="mt-4 flex justify-end gap-2 border-t border-border pt-4">
              <Button variant="secondary" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button onClick={handleCreate}>Create Product</Button>
            </div>
          </div>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-[800px] rounded-2xl border border-border bg-surface p-6 shadow-lg">
            <div className="mb-4 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-text-primary">Edit Product</h2>
                  <p className="text-sm text-text-secondary">Update product information. Demo data</p>
                </div>
              </div>
              <button type="button" onClick={() => setEditing(null)} className="text-text-secondary hover:text-text-primary" aria-label="Close">✕</button>
            </div>
            <div className="max-h-[65vh] space-y-5 overflow-y-auto pr-1">
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-text-primary">Product Information</h3>
                <div className="flex flex-wrap gap-3 [&>*]:flex-1 [&>*]:min-w-0">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-primary">Product Name</label>
                    <Input placeholder="Product name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                    {errors.name && <p className="text-sm text-error">{errors.name}</p>}
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-primary">Product Code / SKU (read-only)</label>
                    <Input placeholder="Product code / SKU" value={form.code} readOnly />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-primary">Category</label>
                    <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ProductCategory })}>{categories.map((c) => <option key={c}>{c}</option>)}</Select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-primary">Unit</label>
                    <Select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value as ProductUnit })}>{units.map((u) => <option key={u}>{u}</option>)}</Select>
                  </div>
                </div>
              </section>
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-text-primary">Inventory Settings</h3>
                <div className="flex flex-wrap gap-3 [&>*]:flex-1 [&>*]:min-w-0">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-primary">Bag Weight (kg)</label>
                    <Input type="number" step="0.01" placeholder="Bag weight (kg)" value={form.bagWeightKg} onChange={(e) => setForm({ ...form, bagWeightKg: e.target.value })} />
                    {errors.bagWeightKg && <p className="text-sm text-error">{errors.bagWeightKg}</p>}
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-primary">Minimum Stock</label>
                    <Input type="number" step="0.01" placeholder="Minimum stock" value={form.minimumStock} onChange={(e) => setForm({ ...form, minimumStock: e.target.value })} />
                    {errors.minimumStock && <p className="text-sm text-error">{errors.minimumStock}</p>}
                  </div>
                </div>
              </section>
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-text-primary">Pricing Information</h3>
                <div>
                  <label className="mb-1 block text-sm font-medium text-text-primary">Selling Price (ETB) {role !== 'Manager' && <span className="text-xs text-text-secondary">(Manager only)</span>}</label>
                  <Input type="number" step="0.01" placeholder="Selling price (ETB)" value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })} disabled={role !== 'Manager'} />
                  {errors.sellingPrice && <p className="text-sm text-error">{errors.sellingPrice}</p>}
                </div>
              </section>
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-text-primary">Description</h3>
                <Textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </section>
            </div>
            <div className="mt-4 flex justify-end gap-2 border-t border-border pt-4">
              <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
              <Button onClick={handleEdit}>Save Changes</Button>
            </div>
          </div>
        </div>
      )}

      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-[800px] rounded-2xl border border-border bg-surface p-6 shadow-lg">
            <div className="mb-4 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-text-primary">{viewing.name}</h2>
                  <p className="text-sm text-text-secondary">{viewing.code}</p>
                  <div className="mt-1 flex gap-2">
                    <Badge variant="default">{viewing.category}</Badge>
                    <Badge variant={viewing.status === 'active' ? 'success' : 'default'}>{viewing.status}</Badge>
                  </div>
                </div>
              </div>
              <button type="button" onClick={() => setViewing(null)} className="text-text-secondary hover:text-text-primary" aria-label="Close">✕</button>
            </div>
            <div className="max-h-[65vh] space-y-5 overflow-y-auto pr-1">
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-text-primary">Product Information</h3>
                <div className="flex flex-wrap gap-2 [&>*]:flex-1 [&>*]:min-w-0">
                  <p><span className="font-medium">Name:</span> {viewing.name}</p>
                  <p><span className="font-medium">Code:</span> {viewing.code}</p>
                  <p><span className="font-medium">Category:</span> {viewing.category}</p>
                  <p><span className="font-medium">Status:</span> {viewing.status}</p>
                </div>
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-text-primary">Measurement & Units</h3>
                <div className="flex flex-wrap gap-2 [&>*]:flex-1 [&>*]:min-w-0">
                  <p><span className="font-medium">Base unit:</span> {viewing.unit}</p>
                  <p><span className="font-medium">Bag weight:</span> {viewing.bagWeightKg ? `${viewing.bagWeightKg} kg` : '-'}</p>
                </div>
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-text-primary">Inventory Summary</h3>
                <div className="flex flex-wrap gap-2 [&>*]:flex-1 [&>*]:min-w-0">
                  <p><span className="font-medium">Current stock:</span> {viewing.currentStock}</p>
                  <p><span className="font-medium">Minimum stock:</span> {viewing.minimumStock}</p>
                  <p><span className="font-medium">Stock status:</span> {viewing.currentStock <= 0 ? 'Out of Stock' : viewing.currentStock <= viewing.minimumStock ? 'Low Stock' : 'In Stock'}</p>
                  <p><span className="font-medium">Weighted Average Cost:</span> {money(viewing.averageCost)} ETB</p>
                </div>
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-text-primary">Pricing Information</h3>
                <div className="flex flex-wrap gap-2 [&>*]:flex-1 [&>*]:min-w-0">
                  <p><span className="font-medium">Selling price:</span> {money(viewing.sellingPrice)} ETB</p>
                  <p><span className="font-medium">Currency:</span> ETB</p>
                </div>
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-text-primary">Selling Price History</h3>
                <div className="overflow-x-auto">
                  <table className="min-w-[360px] w-full text-sm">
                    <thead className="border-b border-border text-left text-text-secondary">
                      <tr><th className="py-2">Effective date</th><th className="py-2">Price (ETB)</th></tr>
                    </thead>
                    <tbody>
                      {viewing.priceHistory.map((h, i) => (
                        <tr key={i} className="border-b border-border"><td className="py-2">{h.effectiveDate}</td><td className="py-2">{money(h.price)}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-text-primary">Description</h3>
                <p className="text-sm text-text-secondary">{viewing.description || 'No description provided.'}</p>
              </section>
            </div>
            <div className="mt-4 flex justify-end gap-2 border-t border-border pt-4">
              <Button variant="secondary" onClick={() => setViewing(null)}>Close</Button>
              {role === 'Manager' && <Button onClick={() => { setViewing(null); setEditing(viewing); setForm({ name: viewing.name, code: viewing.code, category: viewing.category, description: viewing.description ?? '', unit: viewing.unit, bagWeightKg: viewing.bagWeightKg ? String(viewing.bagWeightKg) : '', minimumStock: String(viewing.minimumStock), sellingPrice: String(viewing.sellingPrice) }); setErrors({}) }}>Edit Product</Button>}
            </div>
          </div>
        </div>
      )}

      {deactivating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-lg border border-border bg-surface p-4">
            <h2 className="mb-3 text-lg font-semibold">Deactivate Product</h2>
            <p className="text-sm">Do you want to deactivate {deactivating.name}? Existing records remain.</p>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setDeactivating(null)}>Cancel</Button>
              <Button onClick={() => updateStatus(deactivating, 'inactive')}>Deactivate</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
