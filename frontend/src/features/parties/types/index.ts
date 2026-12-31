
export type PartyType = 'individual' | 'organization'
export type PartyStatus = 'active' | 'inactive'
export type Gender = 'male' | 'female' | 'other'

export interface Party {
  id: string
  type: PartyType
  name: string
  phone: string
  email?: string
  address: string
  contactPerson?: string
  status: PartyStatus
}

export interface Member {
  id: string
  partyId: string
  membershipNumber: string
  gender: Gender
  registrationDate: string
  status: PartyStatus
}

export interface Customer {
  id: string
  partyId: string
  status: PartyStatus
}

export interface Supplier {
  id: string
  partyId: string
  status: PartyStatus
}
