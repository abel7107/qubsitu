import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { prisma, connectDb, disconnectDb } from '../config/db'
import { customerRepository } from '../repositories/customerRepository'
import { customerService } from '../services/customerService'
import { memberService } from '../services/memberService'

const createdPartyIds: string[] = []
let sequence = 0
const runSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`

function nextSequence(): string {
  sequence += 1
  return String(sequence).padStart(4, '0')
}

function partyInput(sequenceValue: string, type: 'INDIVIDUAL' | 'ORGANIZATION' = 'INDIVIDUAL') {
  return {
    type,
    name: `INT Customer ${runSuffix}-${sequenceValue}`,
    phone: `0788${sequenceValue}0000`,
    email: `int.customer.${runSuffix}-${sequenceValue}@test.local`,
    address: `${sequenceValue} Customer Integration Street`,
    ...(type === 'ORGANIZATION' && { contactPerson: 'Test Contact' }),
  }
}

async function createPartyDirect(data: Parameters<typeof prisma.party.create>[0]['data']) {
  const party = await prisma.party.create({ data })
  createdPartyIds.push(party.id)
  return party
}

beforeAll(async () => {
  await connectDb()
})

afterAll(async () => {
  await disconnectDb()
})

afterEach(async () => {
  vi.restoreAllMocks()
  const partyIds = createdPartyIds.filter(Boolean)
  createdPartyIds.length = 0
  if (!partyIds.length) return
  await prisma.member.deleteMany({ where: { partyId: { in: partyIds } } })
  await prisma.customer.deleteMany({ where: { partyId: { in: partyIds } } })
  await prisma.party.deleteMany({ where: { id: { in: partyIds } } })
})

describe('Customer Management integration (real PostgreSQL)', () => {
  it('registers an existing active Party without duplicating it', async () => {
    const n = nextSequence()
    const party = await createPartyDirect(partyInput(n))
    const result = await customerService.register({ partyId: party.id })

    expect(result.partyId).toBe(party.id)
    expect(result.classification).toBe('NON_MEMBER')
    expect(await prisma.party.count({ where: { id: party.id } })).toBe(1)
    expect(await prisma.customer.findUnique({ where: { partyId: party.id } })).not.toBeNull()
    const listed = await customerService.list({
      page: 1,
      limit: 5,
      search: party.name,
      status: 'ACTIVE',
      classification: 'NON_MEMBER',
    })
    expect(listed.customers.map((item) => item.id)).toContain(result.id)
    expect(listed.pagination.total).toBe(1)
  })

  it('creates a new organization Party and Customer together', async () => {
    const n = nextSequence()
    const result = await customerService.register({ party: partyInput(n, 'ORGANIZATION') })
    createdPartyIds.push(result.partyId)

    expect(result.party.type).toBe('ORGANIZATION')
    expect(result.party.contactPerson).toBe('Test Contact')
    expect(result.classification).toBe('NON_MEMBER')
    expect(
      await prisma.customer.findUnique({ where: { partyId: result.partyId } }),
    ).not.toBeNull()
  })

  it('rejects inactive Parties and duplicate relationships', async () => {
    const n = nextSequence()
    const inactiveParty = await createPartyDirect({
      ...partyInput(n),
      status: 'INACTIVE',
    })
    await expect(
      customerService.register({ partyId: inactiveParty.id }),
    ).rejects.toMatchObject({ statusCode: 400 })

    const activeParty = await createPartyDirect(partyInput(nextSequence()))
    await customerService.register({ partyId: activeParty.id })
    await expect(
      customerService.register({ partyId: activeParty.id }),
    ).rejects.toMatchObject({ statusCode: 409 })
  })

  it('uses the Member-created Customer and changes only Customer status', async () => {
    const n = nextSequence()
    const member = await memberService.register({
      party: partyInput(n),
      membershipNumber: `INT-C-${runSuffix}-${n}`,
      gender: 'OTHER',
      registrationDate: new Date('2026-06-01T00:00:00.000Z'),
    })
    createdPartyIds.push(member.partyId)

    const customer = await customerService.getById(
      (await prisma.customer.findUniqueOrThrow({ where: { partyId: member.partyId } })).id,
    )
    expect(customer.classification).toBe('MEMBER')
    const memberResults = await customerService.list({
      page: 1,
      limit: 10,
      search: member.party.name,
      classification: 'MEMBER',
    })
    expect(memberResults.customers.map((item) => item.id)).toContain(customer.id)
    await expect(
      customerService.register({ partyId: member.partyId }),
    ).rejects.toMatchObject({ statusCode: 409 })

    await customerService.updateStatus(customer.id, 'INACTIVE')
    const [dbCustomer, dbMember, dbParty] = await Promise.all([
      prisma.customer.findUniqueOrThrow({ where: { id: customer.id } }),
      prisma.member.findUniqueOrThrow({ where: { id: member.id } }),
      prisma.party.findUniqueOrThrow({ where: { id: member.partyId } }),
    ])
    expect(dbCustomer.status).toBe('INACTIVE')
    expect(dbMember.status).toBe('ACTIVE')
    expect(dbParty.status).toBe('ACTIVE')
  })

  it('rolls back a newly created Party when Customer creation fails', async () => {
    const n = nextSequence()
    const input = partyInput(n)
    const prismaConflict = Object.assign(new Error('Customer creation failed'), {
      code: 'P2002',
    })
    vi.spyOn(customerRepository, 'create').mockRejectedValue(prismaConflict)

    await expect(customerService.register({ party: input })).rejects.toMatchObject({
      statusCode: 409,
    })
    expect(
      await prisma.party.findFirst({ where: { name: input.name } }),
    ).toBeNull()
  })
})
