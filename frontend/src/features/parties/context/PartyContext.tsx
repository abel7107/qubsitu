
import {
  useState,
  type ReactNode,
} from 'react'

import {
  parties as initialParties,
  members as initialMembers,
  customers as initialCustomers,
  suppliers as initialSuppliers,
} from '../data/demoData'

import type {
  Party,
  Member,
  Customer,
  Supplier,
} from '../types'

import { PartyContext } from './partyContextValue'

export function PartyProvider({ children }: { children: ReactNode }) {
  const [parties, setParties] = useState<Party[]>(initialParties)
  const [members, setMembers] = useState<Member[]>(initialMembers)
  const [customers, setCustomers] = useState<Customer[]>(initialCustomers)
  const [suppliers, setSuppliers] = useState<Supplier[]>(initialSuppliers)

  // PARTY OPERATIONS

  function addParty(data: Omit<Party, 'id'>): Party {
    const party: Party = {
      ...data,
      id: crypto.randomUUID(),
    }

    setParties((current) => [...current, party])

    return party
  }

  function updateParty(
    id: string,
    updates: Partial<Omit<Party, 'id'>>,
  ): void {
    if (!parties.some((party) => party.id === id)) {
      throw new Error('Party does not exist.')
    }

    setParties((current) =>
      current.map((party) =>
        party.id === id ? { ...party, ...updates } : party,
      ),
    )
  }

  // MEMBER OPERATIONS

  function addMember(data: Omit<Member, 'id'>): Member {
    if (!parties.some((party) => party.id === data.partyId)) {
      throw new Error('Selected Party does not exist.')
    }

    if (members.some((member) => member.partyId === data.partyId)) {
      throw new Error('This Party is already registered as a member.')
    }

    if (
      members.some(
        (member) =>
          member.membershipNumber.toLowerCase() ===
          data.membershipNumber.trim().toLowerCase(),
      )
    ) {
      throw new Error('Membership number already exists.')
    }

    const member: Member = {
      ...data,
      membershipNumber: data.membershipNumber.trim(),
      id: crypto.randomUUID(),
    }

    setMembers((current) => [...current, member])

    return member
  }

  function updateMember(
    id: string,
    updates: Partial<Omit<Member, 'id' | 'partyId'>>,
  ): void {
    const existingMember = members.find((member) => member.id === id)

    if (!existingMember) {
      throw new Error('Member does not exist.')
    }

    if (
      updates.membershipNumber !== undefined &&
      members.some(
        (member) =>
          member.id !== id &&
          member.membershipNumber.toLowerCase() ===
            updates.membershipNumber!.trim().toLowerCase(),
      )
    ) {
      throw new Error('Membership number already exists.')
    }

    setMembers((current) =>
      current.map((member) =>
        member.id === id
          ? {
              ...member,
              ...updates,
              ...(updates.membershipNumber !== undefined
                ? { membershipNumber: updates.membershipNumber.trim() }
                : {}),
            }
          : member,
      ),
    )
  }

  // CUSTOMER OPERATIONS

  function addCustomer(data: Omit<Customer, 'id'>): Customer {
    if (!parties.some((party) => party.id === data.partyId)) {
      throw new Error('Selected Party does not exist.')
    }

    if (customers.some((customer) => customer.partyId === data.partyId)) {
      throw new Error('This Party is already registered as a customer.')
    }

    const customer: Customer = {
      ...data,
      id: crypto.randomUUID(),
    }

    setCustomers((current) => [...current, customer])

    return customer
  }

  function updateCustomer(
    id: string,
    updates: Partial<Omit<Customer, 'id' | 'partyId'>>,
  ): void {
    if (!customers.some((customer) => customer.id === id)) {
      throw new Error('Customer does not exist.')
    }

    setCustomers((current) =>
      current.map((customer) =>
        customer.id === id
          ? { ...customer, ...updates }
          : customer,
      ),
    )
  }

  // SUPPLIER OPERATIONS

  function addSupplier(data: Omit<Supplier, 'id'>): Supplier {
    if (!parties.some((party) => party.id === data.partyId)) {
      throw new Error('Selected Party does not exist.')
    }

    if (suppliers.some((supplier) => supplier.partyId === data.partyId)) {
      throw new Error('This Party is already registered as a supplier.')
    }

    const supplier: Supplier = {
      ...data,
      id: crypto.randomUUID(),
    }

    setSuppliers((current) => [...current, supplier])

    return supplier
  }

  function updateSupplier(
    id: string,
    updates: Partial<Omit<Supplier, 'id' | 'partyId'>>,
  ): void {
    if (!suppliers.some((supplier) => supplier.id === id)) {
      throw new Error('Supplier does not exist.')
    }

    setSuppliers((current) =>
      current.map((supplier) =>
        supplier.id === id
          ? { ...supplier, ...updates }
          : supplier,
      ),
    )
  }

  return (
    <PartyContext.Provider
      value={{
        parties,
        members,
        customers,
        suppliers,

        addParty,
        updateParty,

        addMember,
        updateMember,

        addCustomer,
        updateCustomer,

        addSupplier,
        updateSupplier,
      }}
    >
      {children}
    </PartyContext.Provider>
  )
}
