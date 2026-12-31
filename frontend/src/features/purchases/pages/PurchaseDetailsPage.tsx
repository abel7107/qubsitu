import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Badge, Button, Card, Input, Select, Textarea } from '../../../components/ui'
import { useAuth } from '../../../contexts/authContext'
import { purchaseService } from '../../../services/purchases/purchaseService'
import type { Purchase } from '../types'

const requestKey = () => crypto.randomUUID()

export default function PurchaseDetailsPage() {
  const { id } = useParams()
  const { role } = useAuth()
  const [purchase, setPurchase] = useState<Purchase | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [receiveKey, setReceiveKey] = useState(requestKey)
  const [receiveQuantities, setReceiveQuantities] = useState<Record<string, string>>({})
  const [paymentAmount, setPaymentAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'BANK_TRANSFER' | 'MOBILE_MONEY'>('CASH')
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10))
  const [paymentReference, setPaymentReference] = useState('')
  const [returnKey, setReturnKey] = useState(requestKey)
  const [returnReason, setReturnReason] = useState('')
  const [returnQuantities, setReturnQuantities] = useState<Record<string, string>>({})
  const savingRef = useRef(false)

  useEffect(() => {
    if (!id) return
    let active = true
    void purchaseService.getById(id)
      .then((next) => {
        if (!active) return
        setPurchase(next)
        setError('')
      })
      .catch((requestError: unknown) => {
        if (!active) return
        setError(requestError instanceof Error ? requestError.message : 'Unable to load purchase.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [id])

  if (loading) return <p className="text-sm text-text-secondary">Loading purchase…</p>
  if (error) return <p role="alert" className="text-sm text-error">{error}</p>
  if (!purchase) return null

  const totalPaid = purchase.payments.reduce((sum, payment) => sum + payment.amount, 0)
  const outstanding = Math.max(0, purchase.total - totalPaid)
  const canReceive = role === 'MANAGER' || role === 'STORE_MANAGER'
  const canPay = role === 'MANAGER' || role === 'CASHIER'
  const canReturn = role === 'MANAGER' || role === 'STORE_MANAGER' || role === 'BUYER'

  const receive = async () => {
    if (savingRef.current) return
    const items = purchase.items
      .map((item) => ({ item, quantityReceived: Number(receiveQuantities[item.id] ?? 0) }))
      .filter(({ quantityReceived }) => quantityReceived > 0)
    if (items.length === 0) {
      setError('Enter at least one positive receiving quantity.')
      return
    }
    savingRef.current = true
    try {
      const updated = await purchaseService.receive(purchase.id, {
        receiptDate: new Date().toISOString().slice(0, 10),
        idempotencyKey: receiveKey,
        items: items.map(({ item, quantityReceived }) => ({ purchaseItemId: item.id, quantityReceived })),
      })
      setPurchase(updated)
      setReceiveQuantities({})
      setReceiveKey(requestKey())
      setMessage('Purchase receiving recorded.')
      setError('')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to record receiving.')
    } finally {
      savingRef.current = false
    }
  }

  const pay = async () => {
    if (savingRef.current) return
    const amount = Number(paymentAmount)
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Payment amount must be greater than zero.')
      return
    }
    savingRef.current = true
    try {
      const updated = await purchaseService.addPayment(purchase.id, {
        amount,
        paymentMethod,
        paymentDate,
        reference: paymentReference.trim() || undefined,
      })
      setPurchase(updated)
      setPaymentAmount('')
      setPaymentReference('')
      setMessage('Payment recorded.')
      setError('')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to record payment.')
    } finally {
      savingRef.current = false
    }
  }

  const createReturn = async () => {
    if (savingRef.current) return
    const items = purchase.items
      .map((item) => ({ item, quantity: Number(returnQuantities[item.id] ?? 0) }))
      .filter(({ quantity }) => quantity > 0)
    if (items.length === 0 || !returnReason.trim()) {
      setError('Enter a return reason and at least one positive return quantity.')
      return
    }
    savingRef.current = true
    try {
      const updated = await purchaseService.createReturn(purchase.id, {
        reason: returnReason.trim(),
        returnDate: new Date().toISOString().slice(0, 10),
        idempotencyKey: returnKey,
        items: items.map(({ item, quantity }) => ({ purchaseItemId: item.id, quantity })),
      })
      setPurchase(updated)
      setReturnQuantities({})
      setReturnReason('')
      setReturnKey(requestKey())
      setMessage('Purchase return recorded.')
      setError('')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to record return.')
    } finally {
      savingRef.current = false
    }
  }

  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-semibold">{purchase.reference}</h1><p className="text-sm text-text-secondary">{purchase.sellerNameSnapshot} · {purchase.purchaseDate.slice(0, 10)}</p></div>
      {message && <p role="status" className="rounded-md bg-primary/10 px-3 py-2 text-sm">{message}</p>}
      {error && <p role="alert" className="rounded-md bg-error/10 px-3 py-2 text-sm text-error">{error}</p>}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-4"><p className="text-sm text-text-secondary">Purchase total</p><p className="text-xl font-semibold">{purchase.total.toFixed(2)} ETB</p></Card>
        <Card className="p-4"><p className="text-sm text-text-secondary">Total paid</p><p className="text-xl font-semibold">{totalPaid.toFixed(2)} ETB</p></Card>
        <Card className="p-4"><p className="text-sm text-text-secondary">Outstanding</p><p className="text-xl font-semibold">{outstanding.toFixed(2)} ETB</p></Card>
      </div>

      <Card className="p-4">
        <h2 className="mb-3 text-base font-semibold">Purchase information</h2>
        <div className="grid gap-2 text-sm md:grid-cols-2">
          <p><span className="font-medium">Seller source:</span> {purchase.sellerSource.replaceAll('_', ' ')}</p>
          <p><span className="font-medium">Registered Party:</span> {purchase.party?.name ?? 'None'}</p>
          <p><span className="font-medium">Phone:</span> {purchase.sellerPhoneSnapshot ?? '-'}</p>
          <p><span className="font-medium">Address:</span> {purchase.sellerAddressSnapshot ?? '-'}</p>
          <p><span className="font-medium">Created by:</span> {purchase.createdBy.fullName}</p>
          <p><span className="font-medium">Expected delivery:</span> {purchase.expectedDeliveryDate?.slice(0, 10) ?? '-'}</p>
          <p><span className="font-medium">Payment:</span> <Badge>{purchase.paymentStatus.replaceAll('_', ' ')}</Badge></p>
          <p><span className="font-medium">Receiving:</span> <Badge>{purchase.receivingStatus.replaceAll('_', ' ')}</Badge></p>
          {purchase.notes && <p className="md:col-span-2"><span className="font-medium">Notes:</span> {purchase.notes}</p>}
        </div>
      </Card>

      <Card className="p-4">
        <h2 className="mb-3 text-base font-semibold">Purchase items</h2>
        <div className="overflow-x-auto"><table className="min-w-[900px] w-full text-sm"><thead className="border-b border-border text-left text-text-secondary"><tr><th className="py-2">Product</th><th>Ordered</th><th>Received</th><th>Remaining</th><th>Returned</th><th>Unit</th><th>Unit cost</th><th>Line total</th></tr></thead><tbody>
          {purchase.items.map((item) => <tr key={item.id} className="border-b border-border"><td className="py-2">{item.productNameSnapshot} · {item.productCodeSnapshot}</td><td>{item.quantityOrdered}</td><td>{item.quantityReceived}</td><td>{Math.max(0, item.quantityOrdered - item.quantityReceived)}</td><td>{item.quantityReturned}</td><td>{item.purchaseUnit}</td><td>{item.unitCost.toFixed(2)} ETB</td><td>{item.lineTotal.toFixed(2)} ETB</td></tr>)}
        </tbody></table></div>
      </Card>

      {canReceive && purchase.receivingStatus !== 'RECEIVED' && (
        <Card className="space-y-3 p-4"><h2 className="text-base font-semibold">Receive goods</h2>
          {purchase.items.map((item) => {
            const remaining = Math.max(0, item.quantityOrdered - item.quantityReceived)
            return <div key={item.id} className="grid items-end gap-2 md:grid-cols-[2fr_1fr]"><div><p className="text-sm font-medium">{item.productNameSnapshot}</p><p className="text-xs text-text-secondary">Remaining: {remaining} {item.purchaseUnit}</p></div><Input type="number" min="0.001" step="0.001" max={remaining} placeholder="Quantity" value={receiveQuantities[item.id] ?? ''} onChange={(event) => setReceiveQuantities((current) => ({ ...current, [item.id]: event.target.value }))} /></div>
          })}
          <Button onClick={() => void receive()}>Confirm receiving</Button>
        </Card>
      )}

      {canPay && (
        <Card className="space-y-3 p-4"><h2 className="text-base font-semibold">Record payment</h2><div className="grid gap-3 md:grid-cols-4"><label className="space-y-1 text-sm font-medium">Amount<Input type="number" min="0.01" step="0.01" value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} /></label><label className="space-y-1 text-sm font-medium">Method<Select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as typeof paymentMethod)}><option value="CASH">Cash</option><option value="BANK_TRANSFER">Bank Transfer</option><option value="MOBILE_MONEY">Mobile Money</option></Select></label><label className="space-y-1 text-sm font-medium">Date<Input type="date" value={paymentDate} onChange={(event) => setPaymentDate(event.target.value)} /></label><label className="space-y-1 text-sm font-medium">Reference<Input value={paymentReference} onChange={(event) => setPaymentReference(event.target.value)} /></label></div><Button onClick={() => void pay()}>Add payment</Button></Card>
      )}

      {canReturn && purchase.receivingStatus !== 'NOT_RECEIVED' && (
        <Card className="space-y-3 p-4"><h2 className="text-base font-semibold">Return goods</h2><label className="block space-y-1 text-sm font-medium">Reason<Textarea value={returnReason} onChange={(event) => setReturnReason(event.target.value)} /></label>{purchase.items.map((item) => {
          const eligible = Math.max(0, item.quantityReceived - item.quantityReturned)
          return <div key={item.id} className="grid items-end gap-2 md:grid-cols-[2fr_1fr]"><div><p className="text-sm font-medium">{item.productNameSnapshot}</p><p className="text-xs text-text-secondary">Eligible: {eligible} {item.purchaseUnit}</p></div><Input type="number" min="0.001" step="0.001" max={eligible} placeholder="Quantity" value={returnQuantities[item.id] ?? ''} onChange={(event) => setReturnQuantities((current) => ({ ...current, [item.id]: event.target.value }))} /></div>
        })}<Button variant="secondary" onClick={() => void createReturn()}>Confirm return</Button></Card>
      )}

      <Card className="p-4"><h2 className="mb-3 text-base font-semibold">Payments</h2>{purchase.payments.length === 0 ? <p className="text-sm text-text-secondary">No payments recorded.</p> : <div className="space-y-2">{purchase.payments.map((payment) => <div key={payment.id} className="flex justify-between border-b border-border py-2 text-sm"><span>{payment.paymentDate.slice(0, 10)} · {payment.paymentMethod.replaceAll('_', ' ')}</span><span>{payment.amount.toFixed(2)} ETB</span></div>)}</div>}</Card>
      <Card className="p-4"><h2 className="mb-3 text-base font-semibold">Receiving history</h2>{purchase.receipts.length === 0 ? <p className="text-sm text-text-secondary">No receiving recorded.</p> : <div className="space-y-2">{purchase.receipts.map((receipt) => <div key={receipt.id} className="border-b border-border py-2 text-sm"><p className="font-medium">{receipt.receiptReference} · {receipt.receiptDate.slice(0, 10)}</p>{receipt.items.map((item) => <p key={item.id} className="text-text-secondary">{item.quantityReceived} received</p>)}</div>)}</div>}</Card>
      <Card className="p-4"><h2 className="mb-3 text-base font-semibold">Returns</h2>{purchase.returns.length === 0 ? <p className="text-sm text-text-secondary">No returns recorded.</p> : <div className="space-y-2">{purchase.returns.map((ret) => <div key={ret.id} className="border-b border-border py-2 text-sm"><p className="font-medium">{ret.reference} · {ret.returnDate.slice(0, 10)} · {ret.totalReturnValue.toFixed(2)} ETB</p><p>{ret.reason}</p></div>)}</div>}</Card>
    </div>
  )
}
