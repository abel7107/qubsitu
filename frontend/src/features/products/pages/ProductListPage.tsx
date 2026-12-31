import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Button, Card, Input, Select, Textarea } from '../../../components/ui'
import { useAuth } from '../../../contexts/authContext'
import { productService } from '../../../services/products/productService'
import { categoryService } from '../../../services/categories/categoryService'
import type {
  CreateProductInput,
  UpdateProductInput,
} from '../../../services/products/productService'
import type {
  Product,
  ProductStatus,
  ProductUnit,
} from '../types'
import type { ProductCategory } from '../../../services/categories/categoryService'

const units: ProductUnit[] = ['kg', 'qt', 'bag']
const money = (amount: number) => amount.toFixed(2)

interface ProductForm {
  code: string
  name: string
  categoryId: string
  description: string
  unit: ProductUnit
  bagWeightKg: string
  minimumStock: string
  sellingPrice: string
}

function emptyForm(categories: ProductCategory[]): ProductForm {
  const active = categories.find((c) => c.isActive)
  return {
    code: '',
    name: '',
    categoryId: active?.id ?? '',
    description: '',
    unit: 'kg',
    bagWeightKg: '',
    minimumStock: '',
    sellingPrice: '',
  }
}

export default function ProductListPage() {
  const { role } = useAuth()
  const isManager = role === 'MANAGER'
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<ProductCategory[]>([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  })
  const [query, setQuery] = useState('')
  const [categoryId, setCategoryId] = useState<string>('')
  const [status, setStatus] = useState<ProductStatus | ''>('')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [message, setMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [deactivating, setDeactivating] = useState<Product | null>(null)
  const [form, setForm] = useState<ProductForm>(emptyForm([]))
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const savingRef = useRef(false)

  useEffect(() => {
    let active = true
    void categoryService
      .list({ page: 1, limit: 100 })
      .then((result) => {
        if (active) setCategories(result.items)
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(
            error instanceof Error ? error.message : 'Unable to load categories.',
          )
        }
      })

    void productService
      .list({
        page,
        limit: 10,
        search: query,
        categoryId: categoryId || undefined,
        status: status || undefined,
      })
      .then((result) => {
        if (!active) return
        setProducts(result.products)
        setPagination(result.pagination)
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(
            error instanceof Error ? error.message : 'Unable to load products.',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page, query, categoryId, status, reloadKey])

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm(categories))
    setFormError('')
    setActionError('')
    setShowForm(true)
  }

  const openEdit = (product: Product) => {
    setEditing(product)
    setForm({
      code: product.code,
      name: product.name,
      categoryId: product.categoryId,
      description: product.description ?? '',
      unit: product.unit,
      bagWeightKg:
        product.bagWeightKg === undefined ? '' : String(product.bagWeightKg),
      minimumStock: String(product.minimumStock),
      sellingPrice: String(product.sellingPrice),
    })
    setFormError('')
    setActionError('')
    setShowForm(true)
  }

  const closeForm = () => {
    if (saving) return
    setShowForm(false)
    setEditing(null)
    setFormError('')
  }

  const saveProduct = async () => {
    if (savingRef.current) return
    const minimumStock = Number(form.minimumStock)
    const sellingPrice = Number(form.sellingPrice)
    const bagWeightKg = Number(form.bagWeightKg)

    if (!form.name.trim()) {
      setFormError('Product name is required.')
      return
    }
    if (!editing && !form.code.trim()) {
      setFormError('Product code is required.')
      return
    }
    if (!form.minimumStock.trim() || !Number.isFinite(minimumStock) || minimumStock < 0) {
      setFormError('Minimum stock must be zero or greater.')
      return
    }
    if (!form.sellingPrice.trim() || !Number.isFinite(sellingPrice) || sellingPrice < 0) {
      setFormError('Selling price must be zero or greater.')
      return
    }
    if (form.unit === 'bag' && (!form.bagWeightKg.trim() || !Number.isFinite(bagWeightKg) || bagWeightKg <= 0)) {
      setFormError('Bag products require a positive bag weight.')
      return
    }
    if (!form.categoryId) {
      setFormError('Category is required.')
      return
    }

    const productInput = {
      name: form.name.trim(),
      categoryId: form.categoryId,
      description: form.description.trim(),
      unit: form.unit,
      minimumStock,
      sellingPrice,
    }

    savingRef.current = true
    setSaving(true)
    setFormError('')
    setActionError('')
    try {
      if (editing) {
        const updateInput: UpdateProductInput = {
          ...productInput,
          bagWeightKg: form.unit === 'bag' ? bagWeightKg : null,
        }
        await productService.update(editing.id, updateInput)
        setMessage('Product updated.')
      } else {
        const createInput: CreateProductInput = {
          ...productInput,
          code: form.code.trim(),
          ...(form.unit === 'bag' && { bagWeightKg }),
        }
        await productService.create(createInput)
        setMessage('Product created.')
      }
      setShowForm(false)
      setEditing(null)
      setLoading(true)
      setReloadKey((key) => key + 1)
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Unable to save product.',
      )
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  const changeStatus = async (product: Product, nextStatus: ProductStatus) => {
    if (savingRef.current) return
    savingRef.current = true
    setSaving(true)
    setActionError('')
    try {
      await productService.updateStatus(product.id, nextStatus)
      setMessage(
        nextStatus === 'active' ? 'Product activated.' : 'Product deactivated.',
      )
      setDeactivating(null)
      setLoading(true)
      setReloadKey((key) => key + 1)
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to update product status.',
      )
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  const totalPages = Math.max(1, pagination.totalPages)
  const activeCategories = categories.filter((c) => c.isActive)

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary">Products</h1>
          <p className="text-sm text-text-secondary">Product identity and selling prices</p>
        </div>
        {isManager && <Button onClick={openCreate}>Add Product</Button>}
      </div>

      {message && (
        <p role="status" className="rounded-md bg-primary/10 px-3 py-2 text-sm text-text-primary">
          {message}
        </p>
      )}
      {actionError && (
        <p role="alert" className="rounded-md bg-error/10 px-3 py-2 text-sm text-error">
          {actionError}
        </p>
      )}
      {loadError && (
        <p role="alert" className="rounded-md bg-error/10 px-3 py-2 text-sm text-error">
          {loadError}
        </p>
      )}

      <Card className="p-4">
        <p className="text-sm text-text-secondary">Products matching filters</p>
        <p className="mt-2 text-2xl font-semibold">{pagination.total}</p>
      </Card>

      <Card className="p-4">
        <div className="mb-4 flex flex-wrap gap-2 [&>*]:flex-1 [&>*]:min-w-0">
          <Input
            placeholder="Search by product name or product code"
            value={query}
            onChange={(event) => {
              setLoading(true)
              setLoadError('')
              setQuery(event.target.value)
              setPage(1)
            }}
          />
          <Select
            value={categoryId}
            onChange={(event) => {
              setLoading(true)
              setLoadError('')
              setCategoryId(event.target.value)
              setPage(1)
            }}
          >
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
          <Select
            value={status}
            onChange={(event) => {
              setLoading(true)
              setLoadError('')
              setStatus(event.target.value as ProductStatus | '')
              setPage(1)
            }}
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
          <Button
            variant="secondary"
            onClick={() => {
              setLoading(true)
              setLoadError('')
              setQuery('')
              setCategoryId('')
              setStatus('')
              setPage(1)
            }}
          >
            Clear
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-[900px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr>
                <th className="py-2">Product code</th>
                <th className="py-2">Product name</th>
                <th className="py-2">Category</th>
                <th className="py-2">Unit</th>
                <th className="py-2">Current stock</th>
                <th className="py-2">Minimum stock</th>
                <th className="py-2">Selling price (ETB)</th>
                <th className="py-2">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td className="py-5 text-text-secondary" colSpan={9}>Loading products…</td></tr>
              ) : products.length === 0 ? (
                <tr><td className="py-5 text-text-secondary" colSpan={9}>No products found.</td></tr>
              ) : products.map((product) => (
                <tr key={product.id} className="border-b border-border">
                  <td className="py-2">{product.code}</td>
                  <td className="py-2">{product.name}</td>
                  <td className="py-2">{product.categoryName}</td>
                  <td className="py-2">
                    {product.unit}{product.unit === 'bag' && product.bagWeightKg ? ` (${product.bagWeightKg} kg)` : ''}
                  </td>
                  <td className="py-2 text-text-secondary">Unavailable</td>
                  <td className="py-2">{product.minimumStock}</td>
                  <td className="py-2">{money(product.sellingPrice)}</td>
                  <td className="py-2">
                    <Badge variant={product.status === 'active' ? 'success' : 'default'}>
                      {product.status}
                    </Badge>
                  </td>
                  <td className="py-2">
                    <div className="flex gap-1">
                      <Link
                        className="inline-flex h-8 items-center rounded-md border border-border px-3 text-xs hover:bg-background"
                        to={`/products/${encodeURIComponent(product.id)}`}
                      >
                        View
                      </Link>
                      {isManager && (
                        <>
                          <Button size="sm" variant="secondary" onClick={() => openEdit(product)}>
                            Edit
                          </Button>
                          {product.status === 'active' ? (
                            <Button size="sm" variant="ghost" onClick={() => setDeactivating(product)}>
                              Deactivate
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={saving}
                              onClick={() => void changeStatus(product, 'active')}
                            >
                              Activate
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-text-secondary">
          Current stock is unavailable until Stock Management is integrated; unavailable is not zero stock.
        </p>
        <div className="mt-4 flex items-center justify-between text-sm">
          <span>Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" disabled={page <= 1 || loading} onClick={() => { setLoading(true); setLoadError(''); setPage((value) => value - 1) }}>
              Previous
            </Button>
            <Button size="sm" variant="secondary" disabled={page >= totalPages || loading} onClick={() => { setLoading(true); setLoadError(''); setPage((value) => value + 1) }}>
              Next
            </Button>
          </div>
        </div>
      </Card>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-[800px] rounded-2xl border border-border bg-surface p-6 shadow-lg">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold text-text-primary">
                  {editing ? 'Edit Product' : 'Add New Product'}
                </h2>
                <p className="text-sm text-text-secondary">
                  Product codes are permanent and cannot be changed after registration.
                </p>
              </div>
              <button type="button" onClick={closeForm} className="text-text-secondary hover:text-text-primary" aria-label="Close">
                ✕
              </button>
            </div>
            <div className="max-h-[65vh] space-y-4 overflow-y-auto pr-1">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-sm font-medium">
                  Product name
                  <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
                </label>
                <label className="space-y-1 text-sm font-medium">
                  Product code
                  <Input
                    value={form.code}
                    readOnly={Boolean(editing)}
                    onChange={(event) => setForm({ ...form, code: event.target.value })}
                  />
                </label>
                <label className="space-y-1 text-sm font-medium">
                  Category
                  <Select
                    value={form.categoryId}
                    onChange={(event) => setForm({ ...form, categoryId: event.target.value })}
                  >
                    {activeCategories.map((item) => (
                      <option key={item.id} value={item.id}>{item.name}</option>
                    ))}
                  </Select>
                </label>
                <label className="space-y-1 text-sm font-medium">
                  Unit
                  <Select
                    value={form.unit}
                    onChange={(event) => setForm({ ...form, unit: event.target.value as ProductUnit })}
                  >
                    {units.map((item) => <option key={item} value={item}>{item}</option>)}
                  </Select>
                </label>
                {form.unit === 'bag' && (
                  <label className="space-y-1 text-sm font-medium">
                    Bag weight (kg)
                    <Input
                      type="number"
                      min="0.001"
                      step="0.001"
                      value={form.bagWeightKg}
                      onChange={(event) => setForm({ ...form, bagWeightKg: event.target.value })}
                    />
                  </label>
                )}
                <label className="space-y-1 text-sm font-medium">
                  Minimum stock
                  <Input
                    type="number"
                    min="0"
                    step="0.001"
                    value={form.minimumStock}
                    onChange={(event) => setForm({ ...form, minimumStock: event.target.value })}
                  />
                </label>
                <label className="space-y-1 text-sm font-medium">
                  Selling price (ETB)
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.sellingPrice}
                    onChange={(event) => setForm({ ...form, sellingPrice: event.target.value })}
                  />
                </label>
              </div>
              <label className="block space-y-1 text-sm font-medium">
                Description
                <Textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
              </label>
              {formError && <p role="alert" className="text-sm text-error">{formError}</p>}
            </div>
            <div className="mt-4 flex justify-end gap-2 border-t border-border pt-4">
              <Button variant="secondary" disabled={saving} onClick={closeForm}>Cancel</Button>
              <Button disabled={saving} onClick={() => void saveProduct()}>
                {saving ? 'Saving…' : editing ? 'Save Changes' : 'Create Product'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {deactivating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-lg border border-border bg-surface p-4">
            <h2 className="mb-3 text-lg font-semibold">Deactivate Product</h2>
            <p className="text-sm">Deactivate {deactivating.name}? Product history and identity will be preserved.</p>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="secondary" disabled={saving} onClick={() => setDeactivating(null)}>Cancel</Button>
              <Button disabled={saving} onClick={() => void changeStatus(deactivating, 'inactive')}>
                {saving ? 'Saving…' : 'Deactivate'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
