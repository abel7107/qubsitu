import { useParams } from 'react-router-dom'
import { Card } from '../../../components/ui'
import { parties } from '../data/demoData'

export default function PartyProfilePage() {
  const { id } = useParams()
  const party = parties.find((p) => p.id === id) ?? parties[0]
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold text-text-primary">Party Profile</h1>
      <Card className="p-4 space-y-2">
        <p><span className="font-medium">Name:</span> {party.name}</p>
        <p><span className="font-medium">Type:</span> {party.type}</p>
        <p><span className="font-medium">Phone:</span> {party.phone}</p>
        <p><span className="font-medium">Address:</span> {party.address}</p>
        <p><span className="font-medium">Relationships:</span> {party.relationships.join(', ')}</p>
      </Card>
    </div>
  )
}
