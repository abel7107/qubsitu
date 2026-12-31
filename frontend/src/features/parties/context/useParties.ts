
import { useContext } from 'react'
import { PartyContext } from './partyContextValue'

export function useParties() {
  const context = useContext(PartyContext)

  if (!context) {
    throw new Error('useParties must be used inside PartyProvider.')
  }

  return context
}
