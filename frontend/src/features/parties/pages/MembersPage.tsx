import { useEffect, useState } from 'react'
import { Button, Card, Input, Badge, Select } from '../../../components/ui'
import { memberService } from '../../../services/parties/memberService'
import type { MemberRecord } from '../../../services/parties/memberService'
import type { Gender, Party, PartyStatus } from '../types'

const pageSize = 10

function createInitialForm() {
  return {
    partyId: '',
    name: '',
    phone: '',
    email: '',
    address: '',
    gender: 'male' as Gender,
    membershipNumber: '',
    registrationDate: new Date().toISOString().slice(0, 10),
  }
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback
}

export default function MembersPage() {
  const [members, setMembers] = useState<MemberRecord[]>([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: pageSize,
    total: 0,
    totalPages: 0,
  })
  const [listLoading, setListLoading] = useState(true)
  const [listError, setListError] = useState<string | null>(null)
  const [revision, setRevision] = useState(0)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<PartyStatus | 'all'>('all')
  const [page, setPage] = useState(1)

  const [showRegister, setShowRegister] = useState(false)
  const [editingMember, setEditingMember] = useState<MemberRecord | null>(null)
  const [form, setForm] = useState(createInitialForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [availableParties, setAvailableParties] = useState<Party[]>([])
  const [partiesLoading, setPartiesLoading] = useState(false)
  const [partiesError, setPartiesError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [updatingMemberId, setUpdatingMemberId] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    void memberService
      .list({
        page,
        limit: pageSize,
        search: query.trim() || undefined,
        status: statusFilter === 'all' ? undefined : statusFilter,
      })
      .then((result) => {
        if (!active) return
        setMembers(result.members)
        setPagination(result.pagination)
      })
      .catch((error: unknown) => {
        if (active) setListError(errorMessage(error, 'Unable to load members.'))
      })
      .finally(() => {
        if (active) setListLoading(false)
      })

    return () => {
      active = false
    }
  }, [page, query, revision, statusFilter])

  useEffect(() => {
    if (!showRegister || editingMember) return
    let active = true
    void memberService
      .listEligibleParties()
      .then((parties) => {
        if (active) setAvailableParties(parties)
      })
      .catch((error: unknown) => {
        if (active) {
          setPartiesError(
            errorMessage(error, 'Unable to load eligible individual Parties.'),
          )
        }
      })
      .finally(() => {
        if (active) setPartiesLoading(false)
      })

    return () => {
      active = false
    }
  }, [editingMember, showRegister])

  const selectedParty = availableParties.find(
    (party) => party.id === form.partyId,
  )
  const totalPages = Math.max(1, pagination.totalPages)

  function resetForm() {
    setForm(createInitialForm())
    setErrors({})
  }

  function closeModal() {
    if (submitting) return
    resetForm()
    setEditingMember(null)
    setShowRegister(false)
  }

  function openRegistration() {
    resetForm()
    setEditingMember(null)
    setAvailableParties([])
    setPartiesLoading(true)
    setPartiesError(null)
    setShowRegister(true)
  }

  function handleEdit(member: MemberRecord) {
    setEditingMember(member)
    setForm({
      partyId: member.partyId,
      name: '',
      phone: '',
      email: '',
      address: '',
      gender: member.gender,
      membershipNumber: member.membershipNumber,
      registrationDate: member.registrationDate,
    })
    setErrors({})
    setShowRegister(true)
  }

  async function toggleStatus(member: MemberRecord) {
    setUpdatingMemberId(member.id)
    setListError(null)
    try {
      await memberService.updateStatus(
        member.id,
        member.status === 'active' ? 'inactive' : 'active',
      )
      setListLoading(true)
      setRevision((value) => value + 1)
    } catch (error) {
      setListError(errorMessage(error, 'Unable to update member status.'))
    } finally {
      setUpdatingMemberId(null)
    }
  }

  async function handleSubmit() {
    if (submitting) return
    const next: Record<string, string> = {}

    if (!editingMember && !form.partyId) {
      if (!form.name.trim()) next.name = 'Party name is required.'
      if (!form.phone.trim()) next.phone = 'Phone number is required.'
      if (!form.address.trim()) next.address = 'Address is required.'
      if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) {
        next.email = 'Enter a valid email address.'
      }
    }
    if (!form.membershipNumber.trim()) {
      next.membershipNumber = 'Membership number is required.'
    }
    if (!form.registrationDate) {
      next.registrationDate = 'Registration date is required.'
    }

    setErrors(next)
    if (Object.keys(next).length > 0) return

    setSubmitting(true)
    try {
      if (editingMember) {
        await memberService.update(editingMember.id, {
          membershipNumber: form.membershipNumber.trim(),
          gender: form.gender,
          registrationDate: form.registrationDate,
        })
      } else {
        await memberService.register({
          ...(form.partyId
            ? { partyId: form.partyId }
            : {
                party: {
                  name: form.name.trim(),
                  phone: form.phone.trim(),
                  email: form.email.trim() || undefined,
                  address: form.address.trim(),
                },
              }),
          membershipNumber: form.membershipNumber.trim(),
          gender: form.gender,
          registrationDate: form.registrationDate,
        })
      }
      setShowRegister(false)
      setEditingMember(null)
      resetForm()
      setPage(1)
      setListLoading(true)
      setRevision((value) => value + 1)
    } catch (error) {
      setErrors({
        submit: errorMessage(error, 'Unable to save member.'),
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary">Members</h1>
          <p className="text-text-secondary">Cooperative members</p>
        </div>
        <Button onClick={openRegistration}>Register member</Button>
      </div>

      <Card className="p-4">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row">
          <Input
            placeholder="Search by name, phone, membership number"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setPage(1)
              setListLoading(true)
              setListError(null)
            }}
          />
          <Select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value as PartyStatus | 'all')
              setPage(1)
              setListLoading(true)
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
                setListLoading(true)
                setListError(null)
                setRevision((value) => value + 1)
              }}
            >
              Retry
            </Button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="min-w-[720px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr>
                <th className="py-2">Membership Number</th>
                <th className="py-2">Full Name</th>
                <th className="py-2">Gender</th>
                <th className="py-2">Phone</th>
                <th className="py-2">Address</th>
                <th className="py-2">Registration Date</th>
                <th className="py-2">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {listLoading ? (
                <tr>
                  <td colSpan={8} className="py-6 text-center text-text-secondary">
                    Loading members…
                  </td>
                </tr>
              ) : (
                <>
                  {members.map((member) => (
                    <tr key={member.id} className="border-b border-border">
                      <td className="py-2">{member.membershipNumber}</td>
                      <td className="py-2">{member.party.name}</td>
                      <td className="py-2">{member.gender}</td>
                      <td className="py-2">{member.party.phone}</td>
                      <td className="py-2">{member.party.address}</td>
                      <td className="py-2">{member.registrationDate}</td>
                      <td className="py-2">
                        <Badge variant={member.status === 'active' ? 'success' : 'default'}>
                          {member.status}
                        </Badge>
                      </td>
                      <td className="py-2">
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => handleEdit(member)}
                          >
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={updatingMemberId === member.id}
                            onClick={() => void toggleStatus(member)}
                          >
                            {updatingMemberId === member.id
                              ? 'Saving…'
                              : member.status === 'active'
                                ? 'Deactivate'
                                : 'Activate'}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {members.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-6 text-center text-text-secondary">
                        No members found.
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
            Page {Math.min(page, totalPages)} of {totalPages} · {pagination.total} members
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={listLoading || page <= 1}
              onClick={() => {
                setListLoading(true)
                setPage((value) => value - 1)
              }}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={listLoading || page >= totalPages}
              onClick={() => {
                setListLoading(true)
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
                  {editingMember ? 'Edit Member' : 'Register New Member'}
                </h2>
                <p className="text-sm text-text-secondary">
                  {editingMember
                    ? 'Update membership information.'
                    : 'Register an individual as a cooperative member.'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={submitting}
                className="text-text-secondary hover:text-text-primary"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <div className="max-h-[65vh] space-y-5 overflow-y-auto pr-1">
              {!editingMember && (
                <section className="space-y-3">
                  <h3 className="text-sm font-semibold text-text-primary">
                    Party Information
                  </h3>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-primary">
                      Select existing individual Party
                    </label>
                    <Select
                      value={form.partyId}
                      disabled={partiesLoading}
                      onChange={(event) => {
                        setForm({ ...form, partyId: event.target.value })
                        setErrors({})
                      }}
                    >
                      <option value="">
                        {partiesLoading
                          ? 'Loading eligible Parties…'
                          : 'Register as a new individual Party'}
                      </option>
                      {availableParties.map((party) => (
                        <option key={party.id} value={party.id}>
                          {party.name} — {party.phone}
                        </option>
                      ))}
                    </Select>
                    {partiesError && (
                      <p className="mt-1 text-sm text-error">{partiesError}</p>
                    )}
                    {!partiesLoading && !partiesError && availableParties.length === 0 && (
                      <p className="mt-1 text-sm text-text-secondary">
                        No eligible existing individual Parties. You can register a new one below.
                      </p>
                    )}
                  </div>

                  {selectedParty ? (
                    <div className="space-y-1 rounded-lg border border-border bg-surface-secondary p-3 text-sm">
                      <p><strong>Name:</strong> {selectedParty.name}</p>
                      <p><strong>Phone:</strong> {selectedParty.phone}</p>
                      <p><strong>Address:</strong> {selectedParty.address}</p>
                    </div>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-text-primary">
                          Name
                        </label>
                        <Input
                          value={form.name}
                          onChange={(event) =>
                            setForm({ ...form, name: event.target.value })
                          }
                        />
                        {errors.name && <p className="text-sm text-error">{errors.name}</p>}
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-text-primary">
                          Phone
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
                          value={form.email}
                          onChange={(event) =>
                            setForm({ ...form, email: event.target.value })
                          }
                        />
                        {errors.email && <p className="text-sm text-error">{errors.email}</p>}
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-text-primary">
                          Address / Village
                        </label>
                        <Input
                          value={form.address}
                          onChange={(event) =>
                            setForm({ ...form, address: event.target.value })
                          }
                        />
                        {errors.address && <p className="text-sm text-error">{errors.address}</p>}
                      </div>
                    </div>
                  )}
                </section>
              )}

              {editingMember && (
                <section className="space-y-1 rounded-lg border border-border bg-surface-secondary p-3 text-sm">
                  <h3 className="mb-2 font-semibold text-text-primary">Party</h3>
                  <p><strong>Name:</strong> {editingMember.party.name}</p>
                  <p><strong>Phone:</strong> {editingMember.party.phone}</p>
                  <p><strong>Address:</strong> {editingMember.party.address}</p>
                </section>
              )}

              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-text-primary">
                  Membership Information
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-primary">
                      Membership number
                    </label>
                    <Input
                      value={form.membershipNumber}
                      onChange={(event) =>
                        setForm({ ...form, membershipNumber: event.target.value })
                      }
                    />
                    {errors.membershipNumber && (
                      <p className="text-sm text-error">{errors.membershipNumber}</p>
                    )}
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-primary">
                      Gender
                    </label>
                    <Select
                      value={form.gender}
                      onChange={(event) =>
                        setForm({ ...form, gender: event.target.value as Gender })
                      }
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </Select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-text-primary">
                      Registration date
                    </label>
                    <Input
                      type="date"
                      value={form.registrationDate}
                      onChange={(event) =>
                        setForm({ ...form, registrationDate: event.target.value })
                      }
                    />
                    {errors.registrationDate && (
                      <p className="text-sm text-error">{errors.registrationDate}</p>
                    )}
                  </div>
                </div>
              </section>
              {errors.submit && <p className="text-sm text-error">{errors.submit}</p>}
            </div>

            <div className="mt-4 flex justify-end gap-2 border-t border-border pt-4">
              <Button variant="secondary" disabled={submitting} onClick={closeModal}>
                Cancel
              </Button>
              <Button disabled={submitting} onClick={() => void handleSubmit()}>
                {submitting
                  ? 'Saving…'
                  : editingMember
                    ? 'Save Changes'
                    : 'Register Member'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
