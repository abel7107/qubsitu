import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Badge, Card } from '../../../components/ui'
import { productService } from '../../../services/products/productService'
import type { Product } from '../types'

const money = (amount: number) => amount.toFixed(2)

export default function ProductDetailsPage() {
  const { id } = useParams()
  const [result, setResult] = useState<{
    id: string
    product?: Product
    error?: string
  } | null>(null)

  useEffect(() => {
    let active = true
    if (!id) return
    void productService
      .getById(id)
      .then((result) => {
        if (active) setResult({ id, product: result })
      })
      .catch((requestError: unknown) => {
        if (active) {
          setResult({
            id,
            error:
              requestError instanceof Error
                ? requestError.message
                : 'Unable to load product details.',
          })
        }
      })
    return () => {
      active = false
    }
  }, [id])

  if (!id) {
    return <p role="alert" className="text-sm text-error">Product id is missing.</p>
  }
  if (!result || result.id !== id) {
    return <p className="text-sm text-text-secondary">Loading product details…</p>
  }
  const product = result.product
  if (result.error || !product) {
    return (
      <div className="space-y-4">
        <p role="alert" className="rounded-md bg-error/10 px-3 py-2 text-sm text-error">
          {result.error || 'Product not found.'}
        </p>
        <Link className="text-sm text-primary hover:underline" to="/products">
          Back to Products
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link className="text-sm text-primary hover:underline" to="/products">
            Products
          </Link>
          <h1 className="mt-1 text-2xl font-semibold text-text-primary">{product.name}</h1>
          <p className="text-text-secondary">Product details and selling price history</p>
        </div>
        <Badge variant={product.status === 'active' ? 'success' : 'default'}>
          {product.status}
        </Badge>
      </div>

      <div className="flex flex-wrap gap-4 [&>*]:flex-1 [&>*]:min-w-0">
        <Card className="space-y-2 p-4">
          <h2 className="text-base font-semibold text-text-primary">Product Information</h2>
          <p><span className="font-medium">Code:</span> {product.code}</p>
          <p><span className="font-medium">Category:</span> {product.categoryName}</p>
          <p><span className="font-medium">Unit:</span> {product.unit}</p>
          {product.unit === 'bag' && (
            <p><span className="font-medium">Bag weight:</span> {product.bagWeightKg} kg</p>
          )}
          <p><span className="font-medium">Minimum stock:</span> {product.minimumStock} {product.unit}</p>
          <p><span className="font-medium">Selling price:</span> {money(product.sellingPrice)} ETB</p>
          <p><span className="font-medium">Description:</span> {product.description || '-'}</p>
        </Card>

        <Card className="space-y-2 p-4">
          <h2 className="text-base font-semibold text-text-primary">Inventory Information</h2>
          <p><span className="font-medium">Current stock:</span> Unavailable</p>
          <p><span className="font-medium">Average cost:</span> Unavailable</p>
          <p><span className="font-medium">Inventory value:</span> Unavailable</p>
          <p className="text-sm text-text-secondary">
            Inventory figures are not supplied by Product Management. Unavailable does not mean zero stock.
          </p>
        </Card>
      </div>

      <Card className="p-4">
        <h2 className="mb-3 text-base font-semibold text-text-primary">Selling Price History</h2>
        {product.priceHistory.length === 0 ? (
          <p className="text-sm text-text-secondary">No price history is available.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-[480px] w-full text-sm">
              <thead className="border-b border-border text-left text-text-secondary">
                <tr>
                  <th className="py-2">Effective date</th>
                  <th className="py-2">Previous price (ETB)</th>
                  <th className="py-2">New price (ETB)</th>
                </tr>
              </thead>
              <tbody>
                {product.priceHistory.map((entry) => (
                  <tr key={entry.id} className="border-b border-border">
                    <td className="py-2">{entry.effectiveDate}</td>
                    <td className="py-2">
                      {entry.previousPrice === null ? '—' : money(entry.previousPrice)}
                    </td>
                    <td className="py-2">{money(entry.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
