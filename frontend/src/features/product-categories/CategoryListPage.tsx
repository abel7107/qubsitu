import { useEffect, useRef, useState } from 'react'
import { Badge, Button, Card, Input, Select } from '../../../components/ui'
import { useAuth } from '../../../contexts/authContext'
import { categoryService } from '../../../services/categories/categoryService'
import type { ProductCategory } from '../../../services/categories/categoryService'

interface CategoryForm {
  name: string
  description: string
  isActive: boolean
}

function emptyForm(): CategoryForm {
  return { name: '', description: '', isActive: true }
}

export default function CategoryListPage() {
  const { role } = useAuth()
  const isManager = role === 'MANAGER'
  const [categories, setCategories] = useState<ProductCategory[]>([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  })
  const [query, setQuery] = useState('')
  const [isActive, setIsActive] = useState<boolean | ''>('')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [message, setMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<ProductCategory | null>(null)
  const [form, setForm] = useState<CategoryForm>(emptyForm())
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const savingRef = useRef(false)

  useEffect(() => {
    let active = true
    void categoryService
      .list({
        page,
        limit: 20,
        search: query || undefined,
        isActive: isActive === '' ? undefined : isActive === 'true',
      })
      .then((result) => {
        if (!active) return
        setCategories(result.items)
        setPagination(result.pagination)
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(
            error instanceof Error ? error.message : 'Unable to load categories.',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page, query, isActive, reloadKey])

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm())
    setFormError('')
    setActionError('')
    setShowForm(true)
  }

  const openEdit = (category: ProductCategory) => {
    setEditing(category)
    setForm({
      name: category.name,
      description: category.description ?? '',
      isActive: category.isActive,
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

  const saveCategory = async () => {
    if (savingRef.current) return
    if (!form.name.trim()) {
      setFormError('Category name is required.')
      return
    }

    savingRef.current = true
    setSaving(true)
    setFormError('')
    setActionError('')
    try {
      if (editing) {
        await categoryService.update(editing.id, {
          name: form.name.trim(),
          description: form.description.trim() || undefined,
          isActive: form.isActive,
        })
        setMessage('Category updated.')
      } else {
        await categoryService.create({
          name: form.name.trim(),
          description: form.description.trim() || undefined,
          isActive: form.isActive,
        })
        setMessage('Category created.')
      }
      setShowForm(false)
      setEditing(null)
      setLoading(true)
      setReloadKey((key) => key + 1)
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Unable to save category.',
      )
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  const toggleStatus = async (category: ProductCategory) => {
    if (savingRef.current) return
    savingRef.current = true
    setSaving(true)
    setActionError('')
    try {
      await categoryService.updateStatus(category.id, !category.isActive)
      setMessage(
        category.isActive
          ? 'Category deactivated.'
          : 'Category activated.',
      )
      setLoading(true)
      setReloadKey((key) => key + 1)
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to update category status.',
      )
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  const totalPages = Math.max(1, pagination.totalPages)

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary">Product Categories</h1>
          <p className="text-sm text-text-secondary">Dynamically manage product categories</p>
        </div>
        {isManager && <Button onClick={openCreate}>Add Category</Button>}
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
        <p className="text-sm text-text-secondary">Categories matching filters</p>
        <p className="mt-2 text-2xl font-semibold">{pagination.total}</p>
      </Card>

      <Card className="p-4">
        <div className="mb-4 flex flex-wrap gap-2 [&>*]:flex-1 [&>*]:min-w-0">
          <Input
            placeholder="Search by category name or description"
            value={query}
            onChange={(event) => {
              setLoading(true)
              setLoadError('')
              setQuery(event.target.value)
              setPage(1)
            }}
          />
          <Select
            value={isActive}
            onChange={(event) => {
              setLoading(true)
              setLoadError('')
              setIsActive(event.target.value)
              setPage(1)
            }}
          >
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </Select>
          <Button
            variant="secondary"
            onClick={() => {
              setLoading(true)
              setLoadError('')
              setQuery('')
              setIsActive('')
              setPage(1)
            }}
          >
            Clear
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-[700px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr>
                <th className="py-2">Name</th>
                <th className="py-2">Description</th>
                <th className="py-2">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td className="py-5 text-text-secondary" colSpan={4}>Loading categories…</td></tr>
              ) : categories.length === 0 ? (
                <tr><td className="py-5 text-text-secondary" colSpan={4}>No categories found.</td></tr>
              ) : categories.map((category) => (
                <tr key={category.id} className="border-b border-border">
                  <td className="py-2">{category.name}</td>
                  <td className="py-2">{category.description || '-'}</td>
                  <td className="py-2">
                    <Badge variant={category.isActive ? 'success' : 'default'}>
                      {category.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </td>
                  <td className="py-2">
                    <div className="flex gap-1">
                      {isManager && (
                        <Button size="sm" variant="secondary" onClick={() => openEdit(category)}>
                          Edit
                        </Button>
                      )}
                      {isManager && (
                        <Button
                          size="sm"
                          variant={category.isActive ? 'ghost' : 'secondary'}
                          onClick={() => void toggleStatus(category)}
                        >
                          {category.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
          <div className="w-full max-w-md rounded-lg border border-border bg-surface p-6 shadow-lg">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold text-text-primary">
                  {editing ? 'Edit Category' : 'Add New Category'}
                </h2>
              </div>
              <button type="button" onClick={closeForm} className="text-text-secondary hover:text-text-primary" aria-label="Close">
                ✕
              </button>
            </div>
            <div className="space-y-4">
              <label className="space-y-1 text-sm font-medium">
                Category name
                <Input
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                />
              </label>
              <label className="space-y-1 text-sm font-medium">
                Description
                <Input
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                />
              </label>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(event) =>
                    setForm({ ...form, isActive: event.target.checked })
                  }
                  className="rounded-md border-border bg-surface text-primary focus:ring-accent"
                />
                Active
              </label>
              {formError && <p role="alert" className="text-sm text-error">{formError}</p>}
            </div>
            <div className="mt-4 flex justify-end gap-2 border-t border-border pt-4">
              <Button variant="secondary" disabled={saving} onClick={closeForm}>Cancel</Button>
              <Button disabled={saving} onClick={() => void saveCategory()}>
                {saving ? 'Saving…' : editing ? 'Save Changes' : 'Create Category'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
