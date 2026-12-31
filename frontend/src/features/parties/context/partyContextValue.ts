
import { createContext } from 'react'

import type {
  Party,
  Member,
  Customer,
  Supplier,
} from '../types'

export interface PartyContextValue {
  parties: Party[]
  members: Member[]
  customers: Customer[]
  suppliers: Supplier[]

  addParty: (party: Omit<Party, 'id'>) => Party
  updateParty: (
    id: string,
    updates: Partial<Omit<Party, 'id'>>,
  ) => void

  addMember: (member: Omit<Member, 'id'>) => Member
  updateMember: (
    id: string,
    updates: Partial<Omit<Member, 'id' | 'partyId'>>,
  ) => void

  addCustomer: (customer: Omit<Customer, 'id'>) => Customer
  updateCustomer: (
    id: string,
    updates: Partial<Omit<Customer, 'id' | 'partyId'>>,
  ) => void

  addSupplier: (supplier: Omit<Supplier, 'id'>) => Supplier
  updateSupplier: (
    id: string,
    updates: Partial<Omit<Supplier, 'id' | 'partyId'>>,
  ) => void
}

export const PartyContext = createContext<PartyContextValue | undefined>(
  undefined,
)
