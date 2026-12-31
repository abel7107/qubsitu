import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Badge, Button, Card } from '../../../components/ui'
import { partyService } from '../../../services/parties/partyService'
import type { Party } from '../types'

interface PartyLoadResult {
  id: string
  party?: Party
  error?: string
  notFound?: boolean
}

export default function PartyProfilePage() {
  const { id } = useParams()
  const [result, setResult] = useState<PartyLoadResult | null>(null)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    if (!id) return
    let active = true
    void partyService
      .getById(id)
      .then((party) => {
        if (active) setResult({ id, party })
      })
      .catch((error: unknown) => {
        if (!active) return
        if (
          error instanceof Error &&
          'status' in error &&
          typeof error.status === 'number' &&
          error.status === 404
        ) {
          setResult({ id, notFound: true })
        } else {
          setResult({
            id,
            error: error instanceof Error ? error.message : 'Unable to load Party.',
          })
        }
      })
    return () => {
      active = false
    }
  }, [id, retry])

  const currentResult = id && result?.id === id ? result : null
  const party = currentResult?.party

  if (!id || currentResult?.notFound) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold text-text-primary">Party Profile</h1>
        <Card className="p-4">
          <p className="text-text-secondary">Party not found.</p>
        </Card>
      </div>
    )
  }

  if (currentResult?.error) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold text-text-primary">Party Profile</h1>
        <Card className="space-y-3 p-4">
          <p className="text-error">{currentResult.error}</p>
          <Button
            variant="secondary"
            onClick={() => {
              setResult(null)
              setRetry((value) => value + 1)
            }}
          >
            Retry
          </Button>
        </Card>
      </div>
    )
  }

  if (!party) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold text-text-primary">Party Profile</h1>
        <Card className="p-4">
          <p className="text-text-secondary">Loading Party…</p>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-text-primary">Party Profile</h1>
        <Link
          className="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm text-text-primary hover:bg-background"
          to="/parties"
        >
          Back to Parties
        </Link>
      </div>

      <Card className="space-y-3 p-4">
        <h2 className="text-lg font-semibold text-text-primary">Party Information</h2>
        <p><span className="font-medium">Name:</span> {party.name}</p>
        <p><span className="font-medium">Type:</span> {party.type}</p>
        <p><span className="font-medium">Phone:</span> {party.phone}</p>
        <p><span className="font-medium">Email:</span> {party.email ?? '-'}</p>
        <p><span className="font-medium">Address:</span> {party.address}</p>
        {party.type === 'organization' && (
          <p>
            <span className="font-medium">Contact person:</span>{' '}
            {party.contactPerson ?? '-'}
          </p>
        )}
        <p>
          <span className="font-medium">Status:</span>{' '}
          <Badge variant={party.status === 'active' ? 'success' : 'default'}>
            {party.status}
          </Badge>
        </p>
      </Card>

      <Card className="space-y-3 p-4">
        <h2 className="text-lg font-semibold text-text-primary">Relationships</h2>
        <p className="text-sm text-text-secondary">
          Relationship details are not included in the Party detail response.
          Member, Customer and Supplier records can be listed separately, but the
          backend does not provide a Party-specific relationship lookup.
        </p>
      </Card>
    </div>
  )
}
