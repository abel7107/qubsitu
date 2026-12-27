import type { Party, Member, Farmer, Customer, Supplier } from '../types'

export const parties: Party[] = [
  { id: 'p1', type: 'individual', name: 'Abebe Kebede', phone: '0911000001', address: 'Adama', relationships: ['member', 'farmer', 'customer'] },
  { id: 'p2', type: 'individual', name: 'Tigist Mekonnen', phone: '0911000002', address: 'Bishoftu', relationships: ['customer'] },
  { id: 'p3', type: 'organization', name: 'Green Supply Co.', phone: '0911000003', address: 'Addis Ababa', relationships: ['supplier'] },
]

export const members: Member[] = [
  { id: 'm1', partyId: 'p1', membershipNumber: 'MEM-0001', fullName: 'Abebe Kebede', gender: 'male', phone: '0911000001', address: 'Adama', registrationDate: '2025-01-10', status: 'active' },
]

export const farmers: Farmer[] = [
  { id: 'f1', partyId: 'p1', name: 'Abebe Kebede', phone: '0911000001', address: 'Adama', memberId: 'm1', status: 'active' },
]

export const customers: Customer[] = [
  { id: 'c1', partyId: 'p1', name: 'Abebe Kebede', type: 'member', phone: '0911000001', address: 'Adama', status: 'active', outstandingBalance: 12500 },
  { id: 'c2', partyId: 'p2', name: 'Tigist Mekonnen', type: 'non-member', phone: '0911000002', address: 'Bishoftu', status: 'active', outstandingBalance: 0 },
]

export const suppliers: Supplier[] = [
  { id: 's1', partyId: 'p3', name: 'Green Supply Co.', supplierType: 'organization', contactPerson: 'Dawit Alemu', phone: '0911000003', address: 'Addis Ababa', status: 'active', outstandingBalance: 48000 },
]
