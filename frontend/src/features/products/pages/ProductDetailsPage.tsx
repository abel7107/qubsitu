import { useParams } from 'react-router-dom'
import { Badge, Card } from '../../../components/ui'
import { products } from '../data/demoData'

const money = (n: number) => n.toFixed(2)

export default function ProductDetailsPage() {
  const { id } = useParams()
  const product = products.find((p) => p.id === id) ?? products[0]

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary">{product.name}</h1>
          <p className="text-text-secondary">Product details and pricing history. Demo data</p>
        </div>
        <Badge variant={product.status === 'active' ? 'success' : 'default'}>{product.status}</Badge>
      </div>

      <div className="flex flex-wrap gap-4 [&>*]:flex-1 [&>*]:min-w-0">
        <Card className="p-4 space-y-2">
          <h2 className="text-base font-semibold text-text-primary">Product Information</h2>
          <p><span className="font-medium">Code:</span> {product.code}</p>
          <p><span className="font-medium">Category:</span> {product.category}</p>
          <p><span className="font-medium">Unit:</span> {product.unit}</p>
          <p><span className="font-medium">Description:</span> {product.description || '-'}</p>
          <p><span className="font-medium">Bag weight:</span> {product.bagWeightKg ? `${product.bagWeightKg} kg` : '-'}</p>
          <p><span className="font-medium">Minimum stock:</span> {product.minimumStock}</p>
        </Card>

        <Card className="p-4 space-y-2">
          <h2 className="text-base font-semibold text-text-primary">Inventory Information</h2>
          <p><span className="font-medium">Current stock:</span> {product.currentStock}</p>
          <p><span className="font-medium">Average cost:</span> {money(product.averageCost)} ETB</p>
          <p><span className="font-medium">Inventory value:</span> {money(product.currentStock * product.averageCost)} ETB</p>
          <p><span className="font-medium">Selling price:</span> {money(product.sellingPrice)} ETB</p>
        </Card>
      </div>

      <Card className="p-4">
        <h2 className="mb-3 text-base font-semibold text-text-primary">Selling Price History</h2>
        <div className="overflow-x-auto">
          <table className="min-w-[360px] w-full text-sm">
            <thead className="border-b border-border text-left text-text-secondary">
              <tr><th className="py-2">Effective date</th><th className="py-2">Price (ETB)</th></tr>
            </thead>
            <tbody>
              {product.priceHistory.map((h, i) => (
                <tr key={i} className="border-b border-border">
                  <td className="py-2">{h.effectiveDate}</td>
                  <td className="py-2">{money(h.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
