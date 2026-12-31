import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Button, Card, Input, Select } from '../../../components/ui'
import {
  partyService,
  type CreatePartyInput,
  type PartyListResult,
  type UpdatePartyInput,
} from '../../../services/parties/partyService'
import { memberService } from '../../../services/parties/memberService'
import type { Party, PartyStatus, PartyType } from '../types'

const pageSize = 10

function createInitialForm() {
  return {
    type: 'individual' as PartyType,
    name: '',
    phone: '',
    email: '',
    address: '',
    contactPerson: '',
  }
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback
}

export default function PartiesPage() {
  const [parties, setParties] = useState<Party[]>([])
  const [pagination, setPagination] = useState<PartyListResult['pagination']>({
    page: 1,
    limit: pageSize,
    total: 0,
    totalPages: 0,
  })
  const [page, setPage] = useState(1)
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<PartyType | 'all'>('all')
  const [statusFilter, setStatusFilter] = useState<PartyStatus | 'all'>('all')
  const [revision, setRevision] = useState(0)
  const [loading, setLoading] = useState(true)
  const [listError, setListError] = useState<string | null>(null)

  const [showForm, setShowForm] = useState(false)
  const [editingParty, setEditingParty] = useState<Party | null>(null)
  const [form, setForm] = useState(createInitialForm)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)
  const typeCheckRef = useRef(0)
  const [typeChangeAllowed, setTypeChangeAllowed] = useState(true)
  const [typeChangeError, setTypeChangeError] = useState<string | null>(null)
  const [updatingPartyId, setUpdatingPartyId] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    void partyService
      .list({
        page,
        limit: pageSize,
        search: query.trim() || undefined,
        type: typeFilter === 'all' ? undefined : typeFilter,
        status: statusFilter === 'all' ? undefined : statusFilter,
      })
      .then((result) => {
        if (!active) return
        setParties(result.parties)
        setPagination(result.pagination)
      })
      .catch((error: unknown) => {
        if (active) setListError(errorMessage(error, 'Unable to load Parties.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [page, query, revision, statusFilter, typeFilter])

  const totalPages = Math.max(1, pagination.totalPages)

  function resetForm() {
    setForm(createInitialForm())
    setFormError(null)
  }

  function openCreate() {
    typeCheckRef.current += 1
    resetForm()
    setEditingParty(null)
    setTypeChangeAllowed(true)
    setTypeChangeError(null)
    setShowForm(true)
  }

  function openEdit(party: Party) {
    const check = typeCheckRef.current + 1
    typeCheckRef.current = check
    setEditingParty(party)
    setTypeChangeAllowed(false)
    setTypeChangeError(null)
    setForm({
      type: party.type,
      name: party.name,
      phone: party.phone,
      email: party.email ?? '',
      address: party.address,
      contactPerson: party.contactPerson ?? '',
    })
    setFormError(null)
    setShowForm(true)
    void memberService
      .hasPartyMember(party.id)
      .then((hasMember) => {
        if (typeCheckRef.current === check) {
          setTypeChangeAllowed(!hasMember)
        }
      })
      .catch((error: unknown) => {
        if (typeCheckRef.current === check) {
          setTypeChangeAllowed(false)
          setTypeChangeError(
            errorMessage(error, 'Unable to verify Member relationships.'),
          )
        }
      })
  }

  function closeForm() {
    if (submittingRef.current) return
    setShowForm(false)
    setEditingParty(null)
    resetForm()
  }

  async function submitForm() {
    if (submittingRef.current) return
    submittingRef.current = true
    setSubmitting(true)
    setFormError(null)

    try {
      if (editingParty) {
        const updates: UpdatePartyInput = {
          ...(form.type !== editingParty.type && { type: form.type }),
          name: form.name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim() || null,
          address: form.address.trim(),
          ...(form.type === 'organization' && {
            contactPerson: form.contactPerson.trim() || null,
          }),
        }
        await partyService.update(editingParty.id, updates)
      } else {
        const input: CreatePartyInput = {
          type: form.type,
          name: form.name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim() || undefined,
          address: form.address.trim(),
          ...(form.type === 'organization' && {
            contactPerson: form.contactPerson.trim() || undefined,
          }),
        }
        await partyService.create(input)
      }

      setShowForm(false)
      setEditingParty(null)
      resetForm()
      setPage(1)
      setLoading(true)
      setListError(null)
      setRevision((value) => value + 1)
    } catch (error) {
      setFormError(errorMessage(error, 'Unable to save Party.'))
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  async function toggleStatus(party: Party) {
    setUpdatingPartyId(party.id)
    setListError(null)
    try {
      await partyService.updateStatus(
        party.id,
        party.status === 'active' ? 'inactive' : 'active',
      )
      setLoading(true)
      setRevision((value) => value + 1)
    } catch (error) {
      setListError(errorMessage(error, 'Unable to update Party status.'))
    } finally {
      setUpdatingPartyId(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary">Parties</h1>
          <p className="text-text-secondary">Manage individual and organization Parties</p>
        </div>
        <Button onClick={openCreate}>Register Party</Button>
      </div>

      <Card className="p-4">
        <div className="mb-4 grid gap-2 sm:grid-cols-3">
          <Input
            placeholder="Search name, phone, email, address or contact person"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setPage(1)
              setLoading(true)
              setListError(null)
            }}
          />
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
          <Select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value as PartyStatus | 'all')
              setPage(1)
              setLoading(true)
              setListError(null)
            }}
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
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
                <th className="py-2">Name</th>
                <th className="py-2">Type</th>
                <th className="py-2">Phone</th>
                <th className="py-2">Email</th>
                <th className="py-2">Address</th>
                <th className="py-2">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-text-secondary">
                    Loading Parties…
                  </td>
                </tr>
              ) : (
                <>
                  {parties.map((party) => (
                    <tr key={party.id} className="border-b border-border">
                      <td className="py-2">{party.name}</td>
                      <td className="py-2">{party.type}</td>
                      <td className="py-2">{party.phone}</td>
                      <td className="py-2">{party.email ?? '-'}</td>
                      <td className="py-2">{party.address}</td>
                      <td className="py-2">
                        <Badge variant={party.status === 'active' ? 'success' : 'default'}>
                          {party.status}
                        </Badge>
                      </td>
                      <td className="py-2">
                        <div className="flex gap-2">
                          <Link
                            className="inline-flex h-8 items-center rounded-md border border-border px-3 text-sm text-text-primary hover:bg-background"
                            to={`/parties/profile/${encodeURIComponent(party.id)}`}
                          >
                            View
                          </Link>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => openEdit(party)}
                          >
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={updatingPartyId === party.id}
                            onClick={() => void toggleStatus(party)}
                          >
                            {updatingPartyId === party.id
                              ? 'Saving…'
                              : party.status === 'active'
                                ? 'Deactivate'
                                : 'Activate'}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {parties.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-text-secondary">
                        No Parties found.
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
            Page {Math.min(page, totalPages)} of {totalPages} · {pagination.total} Parties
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

      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[720px] rounded-2xl border border-border bg-surface p-6 shadow-lg">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold text-text-primary">
                  {editingParty ? 'Edit Party' : 'Register Party'}
                </h2>
                <p className="text-sm text-text-secondary">
                  {editingParty
                    ? 'Update Party information.'
                    : 'Add an individual or organization Party.'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeForm}
                disabled={submitting}
                className="text-text-secondary hover:text-text-primary"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <div className="max-h-[65vh] space-y-3 overflow-y-auto pr-1">
              <div>
                <label className="mb-1 block text-sm font-medium text-text-primary">
                  Party type
                </label>
                <Select
                  value={form.type}
                  disabled={Boolean(editingParty) && !typeChangeAllowed}
                  onChange={(event) => {
                    const nextType = event.target.value as PartyType
                    setForm({ ...form, type: nextType, contactPerson: '' })
                  }}
                >
                  <option value="individual">Individual</option>
                  <option value="organization">Organization</option>
                </Select>
                {editingParty && typeChangeError && (
                  <p className="mt-1 text-xs text-text-secondary">
                    {typeChangeError} Party type remains read-only.
                  </p>
                )}
                {editingParty && !typeChangeError && !typeChangeAllowed && (
                  <p className="mt-1 text-xs text-text-secondary">
                    Party type is read-only while Member relationships exist or are being checked.
                  </p>
                )}
                {editingParty && typeChangeAllowed && (
                  <p className="mt-1 text-xs text-text-secondary">
                    Type changes are available because no Member relationship was found.
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-text-primary">Name</label>
                <Input
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-text-primary">Phone</label>
                <Input
                  value={form.phone}
                  onChange={(event) => setForm({ ...form, phone: event.target.value })}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-text-primary">
                  Email (optional)
                </label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(event) => setForm({ ...form, email: event.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-text-primary">
                  Address / Village
                </label>
                <Input
                  value={form.address}
                  onChange={(event) => setForm({ ...form, address: event.target.value })}
                  required
                />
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
                </div>
              )}
              {formError && <p className="text-sm text-error">{formError}</p>}
            </div>

            <div className="mt-4 flex justify-end gap-2 border-t border-border pt-4">
              <Button variant="secondary" disabled={submitting} onClick={closeForm}>
                Cancel
              </Button>
              <Button disabled={submitting} onClick={() => void submitForm()}>
                {submitting ? 'Saving…' : editingParty ? 'Save Changes' : 'Register Party'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
