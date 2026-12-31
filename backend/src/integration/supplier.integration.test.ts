import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { prisma, connectDb, disconnectDb } from '../config/db'
import { supplierRepository } from '../repositories/supplierRepository'
import { supplierService } from '../services/supplierService'

const createdPartyIds: string[] = []
let sequence = 0
const runSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`

function nextSequence(): string {
  sequence += 1
  return String(sequence).padStart(4, '0')
}

function partyInput(
  n: string,
  type: 'INDIVIDUAL' | 'ORGANIZATION' = 'INDIVIDUAL',
) {
  return {
    type,
    name: `INT Supplier ${runSuffix}-${n}`,
    phone: `0789${n}0000`,
    email: `int.supplier.${runSuffix}-${n}@test.local`,
    address: `${n} Supplier Integration Street`,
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
  await prisma.supplier.deleteMany({ where: { partyId: { in: partyIds } } })
  await prisma.member.deleteMany({ where: { partyId: { in: partyIds } } })
  await prisma.customer.deleteMany({ where: { partyId: { in: partyIds } } })
  await prisma.party.deleteMany({ where: { id: { in: partyIds } } })
})

describe('Supplier Management integration (real PostgreSQL)', () => {
  it('registers an existing active individual Party without changing its identity', async () => {
    const n = nextSequence()
    const party = await createPartyDirect(partyInput(n))
    const result = await supplierService.register({ partyId: party.id })

    expect(result.partyId).toBe(party.id)
    expect(result.party.name).toBe(party.name)
    expect(result.party.type).toBe('INDIVIDUAL')
    expect(result.status).toBe('ACTIVE')
    expect(await prisma.party.count({ where: { id: party.id } })).toBe(1)
  })

  it('creates a new organization Party and Supplier in one transaction', async () => {
    const result = await supplierService.register({
      party: partyInput(nextSequence(), 'ORGANIZATION'),
    })
    createdPartyIds.push(result.partyId)

    expect(result.party.type).toBe('ORGANIZATION')
    expect(result.party.contactPerson).toBe('Test Contact')
    expect(await prisma.supplier.findUnique({ where: { partyId: result.partyId } })).not.toBeNull()
  })

  it('rejects inactive Parties and duplicate Supplier relationships', async () => {
    const inactiveParty = await createPartyDirect({
      ...partyInput(nextSequence()),
      status: 'INACTIVE',
    })
    await expect(
      supplierService.register({ partyId: inactiveParty.id }),
    ).rejects.toMatchObject({ statusCode: 400 })

    const activeParty = await createPartyDirect(partyInput(nextSequence()))
    await supplierService.register({ partyId: activeParty.id })
    await expect(
      supplierService.register({ partyId: activeParty.id }),
    ).rejects.toMatchObject({ statusCode: 409 })
  })

  it('protects against concurrent duplicate registration', async () => {
    const party = await createPartyDirect(partyInput(nextSequence()))
    const results = await Promise.allSettled([
      supplierService.register({ partyId: party.id }),
      supplierService.register({ partyId: party.id }),
    ])
    const registered = results.filter((result) => result.status === 'fulfilled')
    const rejected = results.filter((result) => result.status === 'rejected')

    expect(registered).toHaveLength(1)
    expect(rejected).toHaveLength(1)
    if (rejected[0].status === 'rejected') {
      expect(rejected[0].reason).toMatchObject({ statusCode: 409 })
    }
    expect(await prisma.supplier.count({ where: { partyId: party.id } })).toBe(1)
  })

  it('lists by search, Supplier status and Party type with pagination', async () => {
    const org = await createPartyDirect(
      partyInput(nextSequence(), 'ORGANIZATION'),
    )
    const registered = await supplierService.register({ partyId: org.id })
    await supplierService.updateStatus(registered.id, 'INACTIVE')

    const result = await supplierService.list({
      page: 1,
      limit: 5,
      search: org.name,
      type: 'ORGANIZATION',
      status: 'INACTIVE',
    })
    expect(result.suppliers.map((supplier) => supplier.id)).toContain(registered.id)
    expect(result.pagination.total).toBe(1)
    expect(result.pagination.page).toBe(1)
  })

  it('returns details and changes Supplier status without changing Party status', async () => {
    const party = await createPartyDirect(partyInput(nextSequence()))
    const supplier = await supplierService.register({ partyId: party.id })
    await expect(supplierService.getById(supplier.id)).resolves.toMatchObject({
      party: { id: party.id },
    })

    await supplierService.update(supplier.id, { status: 'INACTIVE' })
    const [dbSupplier, dbParty] = await Promise.all([
      prisma.supplier.findUniqueOrThrow({ where: { id: supplier.id } }),
      prisma.party.findUniqueOrThrow({ where: { id: party.id } }),
    ])
    expect(dbSupplier.status).toBe('INACTIVE')
    expect(dbParty.status).toBe('ACTIVE')
  })

  it('rolls back a newly created Party when Supplier creation fails', async () => {
    const input = partyInput(nextSequence())
    const prismaConflict = Object.assign(new Error('Supplier creation failed'), {
      code: 'P2002',
    })
    vi.spyOn(supplierRepository, 'create').mockRejectedValue(prismaConflict)

    await expect(supplierService.register({ party: input })).rejects.toMatchObject({
      statusCode: 409,
    })
    expect(await prisma.party.findFirst({ where: { name: input.name } })).toBeNull()
  })
})
