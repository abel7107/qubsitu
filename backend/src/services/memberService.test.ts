import { beforeEach, describe, expect, it, vi } from 'vitest'
import { memberRepository } from '../repositories/memberRepository'
import { memberService } from './memberService'

vi.mock('../repositories/memberRepository', () => ({
  memberRepository: {
    transaction: vi.fn(),
    findPartyById: vi.fn(),
    findByPartyId: vi.fn(),
    findByMembershipNumber: vi.fn(),
    createParty: vi.fn(),
    createMember: vi.fn(),
    createCustomer: vi.fn(),
    findMany: vi.fn(),
    findById: vi.fn(),
    update: vi.fn(),
  },
}))

type MockFn = ReturnType<typeof vi.fn>
const mockTransaction = memberRepository.transaction as unknown as MockFn
const mockFindPartyById = memberRepository.findPartyById as unknown as MockFn
const mockFindByPartyId = memberRepository.findByPartyId as unknown as MockFn
const mockFindByMembershipNumber = memberRepository.findByMembershipNumber as unknown as MockFn
const mockCreateParty = memberRepository.createParty as unknown as MockFn
const mockCreateMember = memberRepository.createMember as unknown as MockFn
const mockCreateCustomer = memberRepository.createCustomer as unknown as MockFn
const mockFindMany = memberRepository.findMany as unknown as MockFn
const mockFindById = memberRepository.findById as unknown as MockFn
const mockUpdate = memberRepository.update as unknown as MockFn

const tx = {}
const party = {
  id: 'party_1',
  type: 'INDIVIDUAL' as const,
  name: 'Alex Member',
  phone: '0700000000',
  email: null,
  address: '1 Main St',
  contactPerson: null,
  status: 'ACTIVE' as const,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
}
const member = {
  id: 'member_1',
  partyId: 'party_1',
  membershipNumber: 'M-100',
  gender: 'FEMALE' as const,
  registrationDate: new Date('2026-04-15T00:00:00.000Z'),
  status: 'ACTIVE' as const,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  party,
}
const input = {
  partyId: 'party_1',
  membershipNumber: ' M-100 ',
  gender: 'FEMALE' as const,
  registrationDate: new Date('2026-04-15T00:00:00.000Z'),
}

beforeEach(() => {
  vi.clearAllMocks()
  mockTransaction.mockImplementation((work: (transaction: typeof tx) => Promise<unknown>) =>
    work(tx),
  )
  mockFindPartyById.mockResolvedValue(party)
  mockFindByPartyId.mockResolvedValue(null)
  mockFindByMembershipNumber.mockResolvedValue(null)
  mockCreateMember.mockResolvedValue(member)
  mockCreateCustomer.mockResolvedValue({ id: 'customer_1', partyId: party.id })
})

describe('memberService.register', () => {
  it('registers an existing active individual Party and creates its Customer in one transaction', async () => {
    await expect(memberService.register(input)).resolves.toEqual(member)

    expect(mockTransaction).toHaveBeenCalledTimes(1)
    expect(mockCreateMember).toHaveBeenCalledWith(
      expect.objectContaining({
        party: { connect: { id: party.id } },
        membershipNumber: 'M-100',
      }),
      tx,
    )
    expect(mockCreateCustomer).toHaveBeenCalledWith(
      { party: { connect: { id: party.id } } },
      tx,
    )
  })

  it('creates a new individual Party, Member, and Customer within one transaction', async () => {
    const newParty = {
      ...party,
      id: 'party_new',
      name: 'New Member',
    }
    mockCreateParty.mockResolvedValue(newParty)
    mockCreateMember.mockResolvedValue({ ...member, partyId: newParty.id, party: newParty })

    const result = await memberService.register({
      membershipNumber: 'M-200',
      gender: 'MALE',
      registrationDate: new Date('2026-04-15T00:00:00.000Z'),
      party: {
        type: 'INDIVIDUAL',
        name: 'New Member',
        phone: '0700000001',
        address: '2 Main St',
      },
    })

    expect(result.party.id).toBe(newParty.id)
    expect(mockCreateParty).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'INDIVIDUAL', name: 'New Member' }),
      tx,
    )
    expect(mockCreateMember).toHaveBeenCalledWith(
      expect.objectContaining({ party: { connect: { id: newParty.id } } }),
      tx,
    )
    expect(mockCreateCustomer).toHaveBeenCalledWith(
      { party: { connect: { id: newParty.id } } },
      tx,
    )
  })

  it('rejects organization registration', async () => {
    await expect(
      memberService.register({
        membershipNumber: 'M-100',
        gender: 'FEMALE',
        registrationDate: input.registrationDate,
        party: {
          type: 'ORGANIZATION',
          name: 'Co-op',
          phone: '0700000000',
          address: '1 Main St',
        },
      }),
    ).rejects.toMatchObject({ statusCode: 400 })
    expect(mockTransaction).not.toHaveBeenCalled()
  })

  it('rejects missing, inactive, and non-individual existing Parties', async () => {
    mockFindPartyById.mockResolvedValue(null)
    await expect(memberService.register(input)).rejects.toMatchObject({ statusCode: 404 })

    mockFindPartyById.mockResolvedValue({ ...party, status: 'INACTIVE' })
    await expect(memberService.register(input)).rejects.toMatchObject({ statusCode: 400 })

    mockFindPartyById.mockResolvedValue({ ...party, type: 'ORGANIZATION' })
    await expect(memberService.register(input)).rejects.toMatchObject({ statusCode: 400 })
  })

  it('rejects an existing Member relationship and reserved membership numbers', async () => {
    mockFindByPartyId.mockResolvedValue(member)
    await expect(memberService.register(input)).rejects.toMatchObject({ statusCode: 409 })

    mockFindByPartyId.mockResolvedValue(null)
    mockFindByMembershipNumber.mockResolvedValue({ ...member, status: 'INACTIVE' })
    await expect(memberService.register(input)).rejects.toMatchObject({ statusCode: 409 })
  })

  it('propagates Customer creation failure from the transaction', async () => {
    mockCreateCustomer.mockRejectedValue(new Error('Customer creation failed'))

    await expect(memberService.register(input)).rejects.toThrow('Customer creation failed')
    expect(mockCreateMember).toHaveBeenCalled()
    expect(mockCreateCustomer).toHaveBeenCalled()
    expect(mockTransaction).toHaveBeenCalledTimes(1)
  })
})

describe('memberService listing and status', () => {
  it('passes search, status, and pagination to the repository', async () => {
    mockFindMany.mockResolvedValue({ items: [member], total: 21 })
    const result = await memberService.list({
      page: 2,
      limit: 10,
      search: 'M-100',
      status: 'ACTIVE',
    })

    expect(mockFindMany).toHaveBeenCalledWith({
      page: 2,
      limit: 10,
      search: 'M-100',
      status: 'ACTIVE',
    })
    expect(result.pagination).toEqual({ page: 2, limit: 10, total: 21, totalPages: 3 })
  })

  it('changes only Member status', async () => {
    mockUpdate.mockResolvedValue({ ...member, status: 'INACTIVE' })
    await memberService.updateStatus('member_1', 'INACTIVE')

    expect(mockUpdate).toHaveBeenCalledWith('member_1', { status: 'INACTIVE' })
    expect(mockCreateCustomer).not.toHaveBeenCalled()
  })

  it('returns 404 for an unknown Member', async () => {
    mockFindById.mockResolvedValue(null)
    await expect(memberService.getById('missing')).rejects.toMatchObject({ statusCode: 404 })
  })
})
