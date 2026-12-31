import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Input, Select, Textarea } from '../../../components/ui'
import { partyService } from '../../../services/parties/partyService'
import { purchaseService, type CreatePurchaseInput } from '../../../services/purchases/purchaseService'
import { ProductPicker } from '../../stock/components/ProductPicker'
import type { Party } from '../../parties/types'
import type { Product } from '../../products/types'

interface DraftItem {
  product: Product | null
  quantity: string
  unitCost: string
}

export default function PurchaseForm() {
  const navigate = useNavigate()
  const [sellerSource, setSellerSource] = useState<'REGISTERED_PARTY' | 'UNREGISTERED_SELLER'>('UNREGISTERED_SELLER')
  const [partySearch, setPartySearch] = useState('')
  const [parties, setParties] = useState<Party[]>([])
  const [partyId, setPartyId] = useState('')
  const [sellerName, setSellerName] = useState('')
  const [sellerPhone, setSellerPhone] = useState('')
  const [sellerAddress, setSellerAddress] = useState('')
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().slice(0, 10))
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('')
  const [notes, setNotes] = useState('')
  const [items, setItems] = useState<DraftItem[]>([{ product: null, quantity: '', unitCost: '' }])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (sellerSource !== 'REGISTERED_PARTY') return
    const timer = window.setTimeout(() => {
      void partyService.list({ page: 1, limit: 100, search: partySearch || undefined, status: 'active' })
        .then((result) => setParties(result.parties))
        .catch(() => setParties([]))
    }, 200)
    return () => window.clearTimeout(timer)
  }, [partySearch, sellerSource])

  const subtotal = items.reduce((sum, item) => {
    const quantity = Number(item.quantity)
    const cost = Number(item.unitCost)
    return sum + (Number.isFinite(quantity) && Number.isFinite(cost) ? quantity * cost : 0)
  }, 0)

  const submit = async () => {
    setError('')
    if (sellerSource === 'REGISTERED_PARTY' && !partyId) {
      setError('Select a registered seller.')
      return
    }
    if (sellerSource === 'UNREGISTERED_SELLER' && !sellerName.trim()) {
      setError('Enter the seller name.')
      return
    }
    if (items.some((item) => !item.product || !Number(item.quantity) || Number(item.quantity) <= 0 || !Number.isFinite(Number(item.unitCost)) || Number(item.unitCost) < 0)) {
      setError('Each item requires a Product, positive quantity, and valid unit cost.')
      return
    }
    const input: CreatePurchaseInput = {
      sellerSource,
      ...(sellerSource === 'REGISTERED_PARTY'
        ? { partyId }
        : { sellerName: sellerName.trim(), sellerPhone: sellerPhone.trim() || undefined, sellerAddress: sellerAddress.trim() || undefined }),
      purchaseDate,
      expectedDeliveryDate: expectedDeliveryDate || undefined,
      notes: notes.trim() || undefined,
      items: items.map((item) => ({
        productId: item.product!.id,
        quantityOrdered: Number(item.quantity),
        purchaseUnit: item.product!.unit === 'kg' ? 'KG' : item.product!.unit === 'qt' ? 'QT' : 'BAG',
        unitCost: Number(item.unitCost),
      })),
    }
    setSaving(true)
    try {
      const purchase = await purchaseService.create(input)
      navigate(`/purchases/${purchase.id}`)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to create purchase.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card className="space-y-4 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-text-primary">Seller Information</h2>
            <p className="text-xs text-text-secondary">Choose a registered party or enter an unregistered seller.</p>
          </div>
        </div>
        <label className="block space-y-1 text-sm font-medium">
          Seller source
          <Select value={sellerSource} onChange={(event) => setSellerSource(event.target.value as typeof sellerSource)}>
            <option value="UNREGISTERED_SELLER">Unregistered seller</option>
            <option value="REGISTERED_PARTY">Registered Party</option>
          </Select>
        </label>

        {sellerSource === 'REGISTERED_PARTY' ? (
          <div className="grid gap-3 md:grid-cols-2">
            <label className="space-y-1 text-sm font-medium">
              Search Parties
              <Input value={partySearch} onChange={(event) => setPartySearch(event.target.value)} placeholder="Search by name or phone" />
            </label>
            <label className="space-y-1 text-sm font-medium">
              Registered seller
              <Select value={partyId} onChange={(event) => setPartyId(event.target.value)}>
                <option value="">Select a Party</option>
                {parties.map((party) => <option key={party.id} value={party.id}>{party.name} · {party.phone}</option>)}
              </Select>
            </label>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            <label className="space-y-1 text-sm font-medium">Seller name<Input value={sellerName} onChange={(event) => setSellerName(event.target.value)} placeholder="Full name" /></label>
            <label className="space-y-1 text-sm font-medium">Phone<Input value={sellerPhone} onChange={(event) => setSellerPhone(event.target.value)} placeholder="Phone number" /></label>
            <label className="space-y-1 text-sm font-medium">Address<Input value={sellerAddress} onChange={(event) => setSellerAddress(event.target.value)} placeholder="Address" /></label>
          </div>
        )}
      </Card>

      <Card className="space-y-4 p-4">
        <h2 className="text-base font-semibold text-text-primary">Purchase Information</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="space-y-1 text-sm font-medium">
            Purchase date
            <Input type="date" value={purchaseDate} onChange={(event) => setPurchaseDate(event.target.value)} />
          </label>
          <label className="space-y-1 text-sm font-medium">
            Expected delivery
            <Input type="date" value={expectedDeliveryDate} onChange={(event) => setExpectedDeliveryDate(event.target.value)} />
          </label>
        </div>
        <label className="block space-y-1 text-sm font-medium">
          Notes
          <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Optional notes" />
        </label>
      </Card>

      <Card className="space-y-4 p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-text-primary">Purchase Items</h2>
          <span className="text-sm text-text-secondary">{items.length} item{items.length !== 1 ? 's' : ''}</span>
        </div>

        <div className="space-y-3">
          {items.map((item, index) => (
            <div key={index} className="grid gap-3 rounded-lg border border-border bg-background p-4 md:grid-cols-[2fr_1fr_1fr_1fr_auto]">
              <ProductPicker
                selected={item.product}
                onSelect={(product) => setItems((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, product } : row))}
              />
              <label className="space-y-1 text-sm font-medium">
                Quantity
                <Input type="number" min="0.001" step="0.001" value={item.quantity} onChange={(event) => setItems((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, quantity: event.target.value } : row))} />
              </label>
              <label className="space-y-1 text-sm font-medium">
                Unit cost
                <Input type="number" min="0" step="0.01" value={item.unitCost} onChange={(event) => setItems((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, unitCost: event.target.value } : row))} />
              </label>
              <div className="text-sm">
                <span className="block font-medium">Line total</span>
                <p className="mt-2 font-medium">{(Number(item.quantity) * Number(item.unitCost) || 0).toFixed(2)} ETB</p>
              </div>
              <div className="flex items-end">
                <Button variant="ghost" size="sm" onClick={() => setItems((current) => current.filter((_, rowIndex) => rowIndex !== index))} disabled={items.length === 1}>
                  Remove
                </Button>
              </div>
            </div>
          ))}
        </div>

        <Button variant="secondary" size="sm" onClick={() => setItems((current) => [...current, { product: null, quantity: '', unitCost: '' }])}>
          + Add item
        </Button>
      </Card>

      <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-text-secondary">Subtotal / Total</p>
          <p className="text-xl font-semibold text-text-primary">{subtotal.toFixed(2)} ETB</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          {error && <p role="alert" className="text-sm text-error">{error}</p>}
          <Button disabled={saving} onClick={() => void submit()} size="lg">
            {saving ? 'Saving…' : 'Submit purchase'}
          </Button>
        </div>
      </Card>
    </div>
  )
}