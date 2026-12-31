// Member Management integration tests against a real PostgreSQL database (qubsitu_test).
// These tests exercise memberService with the real Prisma client and real transactions.
// No repositories, transactions, or database operations are mocked.

import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { prisma } from '../config/db'
import { connectDb, disconnectDb } from '../config/db'
import { memberService } from '../services/memberService'

type PartyStatus = 'ACTIVE' | 'INACTIVE'
type PartyType = 'INDIVIDUAL' | 'ORGANIZATION'

// Every record created by these tests is reachable from a tracked Party, so cleaning
// up by tracked partyId (members and customers first, then parties) removes only
// test-created records and never touches pre-existing data.
const createdPartyIds: string[] = []
let sequence = 0
// Per-run suffix makes test data unique across repeated runs (sequence resets each run).
const runSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`

function nextSequence(): string {
  sequence += 1
  return String(sequence).padStart(4, '0')
}

function partyInput(n: string, overrides: Partial<{ type: PartyType; status: PartyStatus }> = {}) {
  return {
    type: (overrides.type ?? 'INDIVIDUAL') as PartyType,
    name: `INT Member ${runSuffix}-${n}`,
    phone: `0700${n}0000`,
    email: `int.member.${n}@test.local`,
    address: `${n} Integration Test Street`,
    status: (overrides.status ?? 'ACTIVE') as PartyStatus,
  }
}

async function createPartyDirect(data: Parameters<typeof prisma.party.create>[0]['data']) {
  const party = await prisma.party.create({ data })
  createdPartyIds.push(party.id)
  return party
}

async function createCustomerDirect(partyId: string) {
  return prisma.customer.create({
    data: { party: { connect: { id: partyId } } },
  })
}

function registrationDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`)
}

function isoDateOnly(date: Date | null): string | null {
  return date ? date.toISOString().slice(0, 10) : null
}

beforeAll(async () => {
  await connectDb()
})

afterAll(async () => {
  await disconnectDb()
})

afterEach(async () => {
  const partyIds = createdPartyIds.filter(Boolean)
  createdPartyIds.length = 0
  if (!partyIds.length) return
  // Dependency-safe order: members and customers reference parties (Restrict),
  // so delete them before the parties.
  await prisma.member.deleteMany({ where: { partyId: { in: partyIds } } }).catch(() => {})
  await prisma.customer
    .deleteMany({ where: { partyId: { in: partyIds } } })
    .catch(() => {})
  await prisma.party.deleteMany({ where: { id: { in: partyIds } } }).catch(() => {})
})

describe('Member Management integration (real PostgreSQL)', () => {
  describe('A. Successful Member registration', () => {
    it('registers an active individual Party as a Member and creates its Customer', async () => {
      const n = nextSequence()
      const party = await createPartyDirect(partyInput(n))
      const membershipNumber = `M-A-${n}`

      const member = await memberService.register({
        partyId: party.id,
        membershipNumber,
        gender: 'FEMALE',
        registrationDate: registrationDate('2026-04-15'),
      })

      expect(member.partyId).toBe(party.id)
      expect(member.membershipNumber).toBe(membershipNumber)
      expect(member.gender).toBe('FEMALE')
      expect(isoDateOnly(member.registrationDate)).toBe('2026-04-15')
      expect(member.status).toBe('ACTIVE')

      // Fresh database queries
      const dbMember = await prisma.member.findUnique({
        where: { membershipNumber },
        include: { party: true },
      })
      expect(dbMember).not.toBeNull()
      expect(dbMember!.partyId).toBe(party.id)
      expect(dbMember!.party.type).toBe('INDIVIDUAL')
      expect(dbMember!.membershipNumber).toBe(membershipNumber)
      expect(dbMember!.gender).toBe('FEMALE')
      expect(isoDateOnly(dbMember!.registrationDate)).toBe('2026-04-15')
      expect(dbMember!.status).toBe('ACTIVE')

      const dbCustomer = await prisma.customer.findUnique({ where: { partyId: party.id } })
      expect(dbCustomer).not.toBeNull()
      expect(dbCustomer!.partyId).toBe(party.id)
      expect(dbCustomer!.status).toBe('ACTIVE')
    })
  })

  describe('B. Existing Party registration', () => {
    it('reuses an existing eligible Party instead of duplicating it', async () => {
      const n = nextSequence()
      const party = await createPartyDirect(partyInput(n))
      const membershipNumber = `M-B-${n}`

      const partiesBefore = await prisma.party.count({ where: { id: party.id } })
      expect(partiesBefore).toBe(1)

      const member = await memberService.register({
        partyId: party.id,
        membershipNumber,
        gender: 'MALE',
        registrationDate: registrationDate('2026-05-01'),
      })

      expect(member.partyId).toBe(party.id)
      expect(member.membershipNumber).toBe(membershipNumber)
      expect(member.status).toBe('ACTIVE')

      // The same Party is referenced; no duplicate Party row was created.
      const partiesAfter = await prisma.party.count({ where: { id: party.id } })
      expect(partiesAfter).toBe(1)
      const duplicateParties = await prisma.party.count({
        where: { name: party.name, phone: party.phone },
      })
      expect(duplicateParties).toBe(1)

      const dbCustomer = await prisma.customer.findUnique({ where: { partyId: party.id } })
      expect(dbCustomer).not.toBeNull()
      expect(dbCustomer!.status).toBe('ACTIVE')
    })
  })

  describe('C. New Party + Member + Customer transaction', () => {
    it('creates a new individual Party, Member, and Customer in one transaction', async () => {
      const n = nextSequence()

      const member = await memberService.register({
        membershipNumber: `M-C-${n}`,
        gender: 'OTHER',
        registrationDate: registrationDate('2026-06-01'),
        party: partyInput(n),
      })

      expect(member.party).not.toBeNull()
      expect(member.party.type).toBe('INDIVIDUAL')
      expect(member.partyId).toBe(member.party.id)
      expect(member.membershipNumber).toBe(`M-C-${n}`)
      expect(member.gender).toBe('OTHER')
      expect(isoDateOnly(member.registrationDate)).toBe('2026-06-01')
      expect(member.status).toBe('ACTIVE')

      const dbParty = await prisma.party.findUnique({ where: { id: member.partyId } })
      expect(dbParty).not.toBeNull()
      expect(dbParty!.type).toBe('INDIVIDUAL')

      const dbCustomer = await prisma.customer.findUnique({ where: { partyId: member.partyId } })
      expect(dbCustomer).not.toBeNull()
      expect(dbCustomer!.partyId).toBe(member.partyId)
      expect(dbCustomer!.status).toBe('ACTIVE')

      createdPartyIds.push(member.partyId)
    })
  })

  describe('D. Transaction rollback', () => {
    it('rolls back the Member when Customer creation fails within a real Prisma transaction', async () => {
      const n = nextSequence()
      const party = await createPartyDirect(partyInput(n))
      // Pre-create a Customer for the party so the registration's Customer creation
      // violates the Party-Customer relation uniqueness (real database failure).
      await createCustomerDirect(party.id)
      const membershipNumber = `M-D-${n}`

      // The real database error (a Prisma constraint error) propagates from the
      // transaction; the transaction itself rolls back.
      await expect(
        memberService.register({
          partyId: party.id,
          membershipNumber,
          gender: 'MALE',
          registrationDate: registrationDate('2026-07-01'),
        }),
      ).rejects.toMatchObject({ code: expect.any(String) })

      // Fresh database queries: nothing from the failed registration attempt persists.
      const dbMember = await prisma.member.findUnique({ where: { partyId: party.id } })
      expect(dbMember).toBeNull() // no Member record remains

      const customerCount = await prisma.customer.count({ where: { partyId: party.id } })
      expect(customerCount).toBe(1) // only the pre-existing fixture; no new Customer from tx

      const dbParty = await prisma.party.findUnique({ where: { id: party.id } })
      expect(dbParty).not.toBeNull() // party is the test fixture, not created in the tx
    })
  })

  describe('E. Duplicate membership number', () => {
    it('rejects a duplicate membership number, including permanently reserved deactivated ones', async () => {
      const n = nextSequence()

      const member1 = await memberService.register({
        partyId: (await createPartyDirect(partyInput(n))).id,
        membershipNumber: `M-E-${n}`,
        gender: 'MALE',
        registrationDate: registrationDate('2026-08-01'),
      })

      // Deactivate the Member: its membership number must remain permanently reserved.
      await memberService.updateStatus(member1.id, 'INACTIVE')
      const deactivated = await prisma.member.findUnique({ where: { id: member1.id } })
      expect(deactivated!.status).toBe('INACTIVE')

      // Attempt to register a different Party with the same membership number.
      const otherParty = await createPartyDirect(partyInput(String(Number(n) + 1000)))
      await expect(
        memberService.register({
          partyId: otherParty.id,
          membershipNumber: `M-E-${n}`,
          gender: 'FEMALE',
          registrationDate: registrationDate('2026-08-02'),
        }),
      ).rejects.toMatchObject({ statusCode: 409 })

      // No partial records for the rejected registration.
      const dbMember = await prisma.member.findUnique({ where: { partyId: otherParty.id } })
      expect(dbMember).toBeNull()
      const dbCustomer = await prisma.customer.findUnique({ where: { partyId: otherParty.id } })
      expect(dbCustomer).toBeNull()
    })
  })

  describe('F. Party eligibility', () => {
    it('rejects a nonexistent Party', async () => {
      await expect(
        memberService.register({
          partyId: '000000000000000000000000',
          membershipNumber: `M-F1-${nextSequence()}`,
          gender: 'MALE',
          registrationDate: registrationDate('2026-09-01'),
        }),
      ).rejects.toMatchObject({ statusCode: 404 })
    })

    it('rejects an inactive Party', async () => {
      const n = nextSequence()
      const party = await createPartyDirect(partyInput(n, { status: 'INACTIVE' }))
      await expect(
        memberService.register({
          partyId: party.id,
          membershipNumber: `M-F2-${n}`,
          gender: 'MALE',
          registrationDate: registrationDate('2026-09-01'),
        }),
      ).rejects.toMatchObject({ statusCode: 400 })
    })

    it('rejects an Organization Party', async () => {
      const n = nextSequence()
      const party = await createPartyDirect(partyInput(n, { type: 'ORGANIZATION' }))
      await expect(
        memberService.register({
          partyId: party.id,
          membershipNumber: `M-F3-${n}`,
          gender: 'MALE',
          registrationDate: registrationDate('2026-09-01'),
        }),
      ).rejects.toMatchObject({ statusCode: 400 })
    })

    it('rejects a Party already registered as a Member', async () => {
      const n = nextSequence()
      const party = await createPartyDirect(partyInput(n))
      await memberService.register({
        partyId: party.id,
        membershipNumber: `M-F4-${n}`,
        gender: 'MALE',
        registrationDate: registrationDate('2026-09-01'),
      })

      await expect(
        memberService.register({
          partyId: party.id,
          membershipNumber: `M-F4b-${n}`,
          gender: 'FEMALE',
          registrationDate: registrationDate('2026-09-02'),
        }),
      ).rejects.toMatchObject({ statusCode: 409 })
    })
  })

  describe('G. Independent status management', () => {
    it('deactivating a Member leaves its Customer active; reactivating does not change the Customer', async () => {
      const n = nextSequence()
      const member = await memberService.register({
        partyId: (await createPartyDirect(partyInput(n))).id,
        membershipNumber: `M-G-${n}`,
        gender: 'MALE',
        registrationDate: registrationDate('2026-09-01'),
      })

      const customer = await prisma.customer.findUnique({ where: { partyId: member.partyId } })
      expect(customer).not.toBeNull()
      expect(customer!.status).toBe('ACTIVE')

      await memberService.updateStatus(member.id, 'INACTIVE')
      const afterDeactivate = await prisma.customer.findUnique({ where: { partyId: member.partyId } })
      expect(afterDeactivate!.status).toBe('ACTIVE') // Customer unchanged

      await memberService.updateStatus(member.id, 'ACTIVE')
      const afterReactivate = await prisma.customer.findUnique({ where: { partyId: member.partyId } })
      expect(afterReactivate!.status).toBe('ACTIVE') // Customer still unchanged
    })
  })

  describe('H. Database relationship constraints', () => {
    it('prevents a Party from having multiple Member relationships', async () => {
      const n = nextSequence()
      const party = await createPartyDirect(partyInput(n))
      await memberService.register({
        partyId: party.id,
        membershipNumber: `M-H1-${n}`,
        gender: 'MALE',
        registrationDate: registrationDate('2026-10-01'),
      })

      await expect(
        memberService.register({
          partyId: party.id,
          membershipNumber: `M-H1b-${n}`,
          gender: 'FEMALE',
          registrationDate: registrationDate('2026-10-02'),
        }),
      ).rejects.toMatchObject({ statusCode: 409 })
    })

    it('prevents a Party from having multiple Customer relationships', async () => {
      const n = nextSequence()
      const party = await createPartyDirect(partyInput(n))
      await memberService.register({
        partyId: party.id,
        membershipNumber: `M-H2-${n}`,
        gender: 'MALE',
        registrationDate: registrationDate('2026-10-01'),
      })

      // partyId is unique on Customer, so a second Customer for the same Party is rejected.
      await expect(
        prisma.customer.create({
          data: { party: { connect: { id: party.id } } },
        }),
      ).rejects.toMatchObject({ code: 'P2014' })
    })

    it('enforces unique membership numbers', async () => {
      const n = nextSequence()
      const party1 = await createPartyDirect(partyInput(n))
      await memberService.register({
        partyId: party1.id,
        membershipNumber: `M-H3-${n}`,
        gender: 'MALE',
        registrationDate: registrationDate('2026-10-01'),
      })

      const party2 = await createPartyDirect(partyInput(String(Number(n) + 2000)))
      await expect(
        memberService.register({
          partyId: party2.id,
          membershipNumber: `M-H3-${n}`,
          gender: 'FEMALE',
          registrationDate: registrationDate('2026-10-02'),
        }),
      ).rejects.toMatchObject({ statusCode: 409 })
    })

    it('restricts Party deletion while related records exist', async () => {
      const n = nextSequence()
      const party = await createPartyDirect(partyInput(n))
      await memberService.register({
        partyId: party.id,
        membershipNumber: `M-H4-${n}`,
        gender: 'MALE',
        registrationDate: registrationDate('2026-10-01'),
      })

      await expect(prisma.party.delete({ where: { id: party.id } })).rejects.toMatchObject({
        code: 'P2003',
      })

      // Party still exists because deletion is restricted.
      const dbParty = await prisma.party.findUnique({ where: { id: party.id } })
      expect(dbParty).not.toBeNull()
    })
  })
})
