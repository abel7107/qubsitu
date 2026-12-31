import { useEffect, useRef, useState } from 'react'
import { Button, Card, Input, Badge, Select } from '../../../components/ui'
import { supplierService } from '../../../services/parties/supplierService'
import type {
  SupplierRecord,
} from '../../../services/parties/supplierService'
import type { Party, PartyStatus, PartyType } from '../types'

const pageSize = 10

function createInitialForm() {
  return {
    partyId: '',
    type: 'individual' as PartyType,
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
  }
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback
}

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: pageSize,
    total: 0,
    totalPages: 0,
  })
  const [page, setPage] = useState(1)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<PartyStatus | 'all'>('all')
  const [typeFilter, setTypeFilter] = useState<PartyType | 'all'>('all')
  const [revision, setRevision] = useState(0)
  const [loading, setLoading] = useState(true)
  const [listError, setListError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const [showRegister, setShowRegister] = useState(false)
  const [form, setForm] = useState(createInitialForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [availableParties, setAvailableParties] = useState<Party[]>([])
  const [partiesLoading, setPartiesLoading] = useState(false)
  const [partiesError, setPartiesError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)
  const [updatingSupplierId, setUpdatingSupplierId] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    void supplierService
      .list({
        page,
        limit: pageSize,
        search: query.trim() || undefined,
        status: statusFilter === 'all' ? undefined : statusFilter,
        type: typeFilter === 'all' ? undefined : typeFilter,
      })
      .then((result) => {
        if (!active) return
        setSuppliers(result.suppliers)
        setPagination(result.pagination)
      })
      .catch((error: unknown) => {
        if (active) {
          setListError(errorMessage(error, 'Unable to load Suppliers.'))
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page, query, revision, statusFilter, typeFilter])

  useEffect(() => {
    if (!showRegister) return
    let active = true
    void supplierService
      .listEligibleParties()
      .then((parties) => {
        if (active) setAvailableParties(parties)
      })
      .catch((error: unknown) => {
        if (active) {
          setPartiesError(
            errorMessage(error, 'Unable to load eligible active Parties.'),
          )
        }
      })
      .finally(() => {
        if (active) setPartiesLoading(false)
      })
    return () => {
      active = false
    }
  }, [showRegister])

  const selectedParty = availableParties.find(
    (party) => party.id === form.partyId,
  )
  const totalPages = Math.max(1, pagination.totalPages)

  function resetForm() {
    setForm(createInitialForm())
    setErrors({})
  }

  function openRegistration() {
    resetForm()
    setAvailableParties([])
    setPartiesLoading(true)
    setPartiesError(null)
    setShowRegister(true)
  }

  function closeRegistration() {
    if (submittingRef.current) return
    setShowRegister(false)
    resetForm()
  }

  async function handleRegister() {
    if (submittingRef.current) return
    const next: Record<string, string> = {}
    if (!form.partyId) {
      if (!form.name.trim()) next.name = 'Name is required.'
      if (!form.phone.trim()) next.phone = 'Phone is required.'
      if (!form.address.trim()) next.address = 'Address is required.'
      if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) {
        next.email = 'Enter a valid email address.'
      }
    }
    setErrors(next)
    if (Object.keys(next).length > 0) return

    submittingRef.current = true
    setSubmitting(true)
    setSuccessMessage(null)
    try {
      if (form.partyId) {
        await supplierService.create({ partyId: form.partyId })
      } else {
        await supplierService.create({
          party: {
            type: form.type,
            name: form.name.trim(),
            phone: form.phone.trim(),
            email: form.email.trim() || undefined,
            address: form.address.trim(),
            contactPerson:
              form.type === 'organization'
                ? form.contactPerson.trim() || undefined
                : undefined,
          },
        })
      }
      setShowRegister(false)
      resetForm()
      setPage(1)
      setLoading(true)
      setListError(null)
      setSuccessMessage('Supplier registered successfully.')
      setRevision((value) => value + 1)
    } catch (error) {
      setErrors({
        submit: errorMessage(error, 'Unable to register Supplier.'),
      })
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  async function toggleStatus(supplier: SupplierRecord) {
    const nextStatus = supplier.status === 'active' ? 'inactive' : 'active'
    const verb = nextStatus === 'inactive' ? 'deactivate' : 'activate'
    if (
      !window.confirm(
        `Are you sure you want to ${verb} ${supplier.party.name}'s Supplier relationship?`,
      )
    ) {
      return
    }

    setUpdatingSupplierId(supplier.id)
    setListError(null)
    setSuccessMessage(null)
    try {
      await supplierService.updateStatus(supplier.id, nextStatus)
      setLoading(true)
      setSuccessMessage(`Supplier ${nextStatus === 'active' ? 'activated' : 'deactivated'} successfully.`)
      setRevision((value) => value + 1)
    } catch (error) {
      setListError(
        errorMessage(error, 'Unable to update Supplier status.'),
      )
    } finally {
      setUpdatingSupplierId(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary">Suppliers</h1>
          <p className="text-text-secondary">Manage cooperative Suppliers</p>
        </div>
        <Button onClick={openRegistration}>Register supplier</Button>
      </div>

      <Card className="p-4">
        {successMessage && (
          <p className="mb-3 text-sm text-success" role="status">
            {successMessage}
          </p>
        )}
        <div className="mb-4 grid gap-2 sm:grid-cols-3">
          <Input
            placeholder="Search by name or phone"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setPage(1)
              setLoading(true)
              setListError(null)
            }}
          />
          <Select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value as PartyStatus | 'all')
              setPage(1)
              setLoading(true)
              setListError(null)
            }}
          >
            <option value="all">All Supplier statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
          <Select
            value={typeFilter}
            onChange={(event) => {
              setTypeFilter(event.target.value as PartyType | 'all')
              setPage(1)
              setLoading(true)
              setListError(null)
            }}
          >
            <option value="all">All Party types</option>
            <option value="individual">Individual</option>
            <option value="organization">Organization</option>
          </Select>
        </div>

        {listError && (
          <div className="mb-3 flex items-center justify-between gap-3 text-sm text-error">
            <p>{listError}</p>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setLoading(true)
                setListError(null)
                setRevision((value) => value + 1)
              }}
            >
              Retry
            </Button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="min-w-[760px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr>
                <th className="py-2">Supplier Name</th>
                <th className="py-2">Party Type</th>
                <th className="py-2">Contact Person</th>
                <th className="py-2">Phone</th>
                <th className="py-2">Address</th>
                <th className="py-2">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-text-secondary">
                    Loading Suppliers…
                  </td>
                </tr>
              ) : (
                <>
                  {suppliers.map((supplier) => (
                    <tr key={supplier.id} className="border-b border-border">
                      <td className="py-2">{supplier.party.name}</td>
                      <td className="py-2">{supplier.party.type}</td>
                      <td className="py-2">{supplier.party.contactPerson ?? '-'}</td>
                      <td className="py-2">{supplier.party.phone}</td>
                      <td className="py-2">{supplier.party.address}</td>
                      <td className="py-2">
                        <Badge
                          variant={supplier.status === 'active' ? 'success' : 'default'}
                        >
                          {supplier.status}
                        </Badge>
                      </td>
                      <td className="py-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={updatingSupplierId === supplier.id}
                          onClick={() => void toggleStatus(supplier)}
                        >
                          {updatingSupplierId === supplier.id
                            ? 'Saving…'
                            : supplier.status === 'active'
                              ? 'Deactivate'
                              : 'Activate'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {suppliers.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-text-secondary">
                        No Suppliers found.
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex items-center justify-between text-sm">
          <span>
            Page {Math.min(page, totalPages)} of {totalPages} · {pagination.total} Suppliers
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={loading || page <= 1}
              onClick={() => {
                setLoading(true)
                setPage((value) => value - 1)
              }}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={loading || page >= totalPages}
              onClick={() => {
                setLoading(true)
                setPage((value) => value + 1)
              }}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>

      {showRegister && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[720px] rounded-2xl border border-border bg-surface p-6 shadow-lg">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold text-text-primary">
                  Register Supplier
                </h2>
                <p className="text-sm text-text-secondary">
                  Reuse an existing Party or create one with the Supplier relationship.
                </p>
              </div>
              <button
                type="button"
                onClick={closeRegistration}
                disabled={submitting}
                className="text-text-secondary hover:text-text-primary"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <div className="max-h-[65vh] space-y-5 overflow-y-auto pr-1">
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-text-primary">
                  Existing Party
                </h3>
                <Select
                  value={form.partyId}
                  disabled={partiesLoading}
                  onChange={(event) =>
                    setForm({ ...form, partyId: event.target.value })
                  }
                >
                  <option value="">
                    {partiesLoading
                      ? 'Loading eligible Parties…'
                      : 'Register as new Party'}
                  </option>
                  {availableParties.map((party) => (
                    <option key={party.id} value={party.id}>
                      {party.name} — {party.phone} — {party.type}
                    </option>
                  ))}
                </Select>
                {partiesError && <p className="text-sm text-error">{partiesError}</p>}
                {availableParties.length === 0 && !partiesLoading && !partiesError && (
                  <p className="text-sm text-text-secondary">
                    No eligible active Parties are available. You can register a new Party below.
                  </p>
                )}
                {selectedParty && (
                  <div className="space-y-1 rounded-lg border border-border bg-surface-secondary p-3 text-sm">
                    <p><strong>Name:</strong> {selectedParty.name}</p>
                    <p><strong>Phone:</strong> {selectedParty.phone}</p>
                    <p><strong>Type:</strong> {selectedParty.type}</p>
                    <p><strong>Address:</strong> {selectedParty.address}</p>
                    {selectedParty.contactPerson && (
                      <p><strong>Contact person:</strong> {selectedParty.contactPerson}</p>
                    )}
                  </div>
                )}
              </section>

              {!selectedParty && (
                <section className="space-y-3">
                  <h3 className="text-sm font-semibold text-text-primary">
                    New Party Information
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-text-primary">
                        Party type
                      </label>
                      <Select
                        value={form.type}
                        onChange={(event) => {
                          const type = event.target.value as PartyType
                          setForm({ ...form, type, contactPerson: '' })
                        }}
                      >
                        <option value="individual">Individual</option>
                        <option value="organization">Organization</option>
                      </Select>
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-text-primary">
                        {form.type === 'individual' ? 'Full name' : 'Organization name'}
                      </label>
                      <Input
                        value={form.name}
                        onChange={(event) =>
                          setForm({ ...form, name: event.target.value })
                        }
                      />
                      {errors.name && <p className="text-sm text-error">{errors.name}</p>}
                    </div>
                    {form.type === 'organization' && (
                      <div>
                        <label className="mb-1 block text-sm font-medium text-text-primary">
                          Contact person
                        </label>
                        <Input
                          value={form.contactPerson}
                          onChange={(event) =>
                            setForm({ ...form, contactPerson: event.target.value })
                          }
                        />
                        {errors.contactPerson && (
                          <p className="text-sm text-error">{errors.contactPerson}</p>
                        )}
                      </div>
                    )}
                    <div>
                      <label className="mb-1 block text-sm font-medium text-text-primary">
                        Phone number
                      </label>
                      <Input
                        value={form.phone}
                        onChange={(event) =>
                          setForm({ ...form, phone: event.target.value })
                        }
                      />
                      {errors.phone && <p className="text-sm text-error">{errors.phone}</p>}
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-text-primary">
                        Email (optional)
                      </label>
                      <Input
                        type="email"
                        value={form.email}
                        onChange={(event) =>
                          setForm({ ...form, email: event.target.value })
                        }
                      />
                      {errors.email && <p className="text-sm text-error">{errors.email}</p>}
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-sm font-medium text-text-primary">
                        Address
                      </label>
                      <Input
                        value={form.address}
                        onChange={(event) =>
                          setForm({ ...form, address: event.target.value })
                        }
                      />
                      {errors.address && (
                        <p className="text-sm text-error">{errors.address}</p>
                      )}
                    </div>
                  </div>
                </section>
              )}
              {errors.submit && <p className="text-sm text-error">{errors.submit}</p>}
            </div>

            <div className="mt-4 flex justify-end gap-2 border-t border-border pt-4">
              <Button
                variant="secondary"
                disabled={submitting}
                onClick={closeRegistration}
              >
                Cancel
              </Button>
              <Button
                disabled={submitting}
                onClick={() => void handleRegister()}
              >
                {submitting ? 'Saving…' : 'Register Supplier'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
