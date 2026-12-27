import { useParams } from 'react-router-dom'
import { Card } from '../../../components/ui'
import { sales } from '../data/demoData'

export default function SaleDetailsPage() {
  const { id } = useParams()
  const sale = sales.find((s) => s.id === id) ?? sales[0]
  const paid = sale.payments.reduce((a, p) => a + p.amount, 0)
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold text-text-primary">{sale.reference}</h1>
      <p className="text-text-secondary">Demo data</p>
      <Card className="p-4 space-y-2">
        <p><span className="font-medium">Date:</span> {sale.date}</p>
        <p><span className="font-medium">Customer:</span> {sale.customerName} ({sale.customerType})</p>
        <p><span className="font-medium">Sale status:</span> {sale.saleStatus}</p>
        <p><span className="font-medium">Payment status:</span> {sale.paymentStatus}</p>
        <p><span className="font-medium">Total:</span> {sale.total.toFixed(2)} ETB</p>
        <p><span className="font-medium">Paid:</span> {paid.toFixed(2)} ETB</p>
        <p><span className="font-medium">Outstanding:</span> {(sale.total - paid).toFixed(2)} ETB</p>
        {sale.dueDate && <p><span className="font-medium">Due date:</span> {sale.dueDate}</p>}
      </Card>
      <Card className="p-4">
        <h2 className="mb-2 text-base font-semibold">Items</h2>
        <ul className="space-y-1 text-sm">
          {sale.items.map((i, idx) => (
            <li key={idx}>{i.productName} ({i.productCode}) - {i.quantity} {i.unit} @ {i.unitPrice.toFixed(2)} = {i.lineTotal.toFixed(2)} ETB</li>
          ))}
        </ul>
      </Card>
      <Card className="p-4">
        <h2 className="mb-2 text-base font-semibold">Payment history</h2>
        <ul className="space-y-1 text-sm">
          {sale.payments.map((p, idx) => (
            <li key={idx}>{p.date} - {p.method} - {p.amount.toFixed(2)} ETB - {p.recordedBy}{p.reference ? ` (${p.reference})` : ''}</li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
