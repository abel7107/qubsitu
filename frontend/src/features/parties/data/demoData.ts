
import type { Party, Member, Customer, Supplier } from '../types'

export const parties: Party[] = [
  {
    id: 'p1',
    type: 'individual',
    name: 'Abebe Kebede',
    phone: '0911000001',
    address: 'Adama',
    status: 'active',
  },
  {
    id: 'p2',
    type: 'individual',
    name: 'Tigist Mekonnen',
    phone: '0911000002',
    address: 'Bishoftu',
    status: 'active',
  },
  {
    id: 'p3',
    type: 'organization',
    name: 'Green Supply Co.',
    phone: '0911000003',
    address: 'Addis Ababa',
    contactPerson: 'Dawit Alemu',
    status: 'active',
  },
]

export const members: Member[] = [
  {
    id: 'm1',
    partyId: 'p1',
    membershipNumber: 'MEM-0001',
    gender: 'male',
    registrationDate: '2025-01-10',
    status: 'active',
  },
]

export const customers: Customer[] = [
  { id: 'c1', partyId: 'p1', status: 'active' },
  { id: 'c2', partyId: 'p2', status: 'active' },
]

export const suppliers: Supplier[] = [
  { id: 's1', partyId: 'p3', status: 'active' },
]
