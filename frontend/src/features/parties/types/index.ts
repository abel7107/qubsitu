export type PartyType = 'individual' | 'organization'
export type PartyStatus = 'active' | 'inactive'

export interface Party {
  id: string
  type: PartyType
  name: string
  phone: string
  address: string
  relationships: Array<'member' | 'farmer' | 'customer' | 'supplier'>
}

export interface Member {
  id: string
  partyId: string
  membershipNumber: string
  fullName: string
  gender: 'male' | 'female' | 'other'
  phone: string
  address: string
  registrationDate: string
  status: PartyStatus
}

export interface Farmer {
  id: string
  partyId: string
  name: string
  phone: string
  address: string
  memberId?: string
  status: PartyStatus
}

export interface Customer {
  id: string
  partyId: string
  name: string
  type: 'member' | 'non-member'
  phone: string
  address: string
  status: PartyStatus
  outstandingBalance: number
}

export interface Supplier {
  id: string
  partyId: string
  name: string
  supplierType: 'individual' | 'organization'
  contactPerson?: string
  phone: string
  address: string
  status: PartyStatus
  outstandingBalance: number
}
