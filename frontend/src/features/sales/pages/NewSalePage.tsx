import { useState } from 'react'
import { Button, Card, Input } from '../../../components/ui'

export default function NewSalePage() {
  const [customer, setCustomer] = useState('')
  const [product, setProduct] = useState('')
  const [qty, setQty] = useState('')
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold text-text-primary">New Sale</h1>
      <p className="text-text-secondary">Demo data</p>
      <Card className="p-4 space-y-3">
        <Input placeholder="Customer name" value={customer} onChange={(e) => setCustomer(e.target.value)} />
        <Input placeholder="Product code/name" value={product} onChange={(e) => setProduct(e.target.value)} />
        <Input placeholder="Quantity" value={qty} onChange={(e) => setQty(e.target.value)} />
        <Button>Create sale (demo)</Button>
      </Card>
    </div>
  )
}
