import { useParams } from 'react-router-dom'
import { Card } from '../../../components/ui'
import { products } from '../data/demoData'

export default function ProductDetailsPage() {
  const { id } = useParams()
  const product = products.find((p) => p.id === id) ?? products[0]
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold text-text-primary">{product.name}</h1>
      <p className="text-text-secondary">Demo data</p>
      <Card className="p-4 space-y-2">
        <p><span className="font-medium">Code:</span> {product.code}</p>
        <p><span className="font-medium">Category:</span> {product.category}</p>
        <p><span className="font-medium">Unit:</span> {product.unit}</p>
        <p><span className="font-medium">Minimum stock:</span> {product.minimumStock}</p>
        <p><span className="font-medium">Current stock:</span> {product.currentStock}</p>
        <p><span className="font-medium">Average cost:</span> {product.averageCost.toFixed(2)} ETB</p>
        <p><span className="font-medium">Selling price:</span> {product.sellingPrice.toFixed(2)} ETB</p>
        <p><span className="font-medium">Status:</span> {product.status}</p>
      </Card>
      <Card className="p-4">
        <h2 className="mb-2 text-base font-semibold">Selling price history</h2>
        <ul className="space-y-1 text-sm">
          {product.priceHistory.map((h, i) => (
            <li key={i}>{h.effectiveDate}: {h.price.toFixed(2)} ETB</li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
