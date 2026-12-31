import { useEffect, useState } from 'react'
import { Input, Select } from '../../../components/ui'
import { stockService } from '../../../services/stock/stockService'
import type { Product } from '../../products/types'

interface Props {
  activeOnly?: boolean
  selected: Product | null
  onSelect: (product: Product | null) => void
}

export function ProductPicker({ activeOnly = true, selected, onSelect }: Props) {
  const [search, setSearch] = useState('')
  const [result, setResult] = useState<{
    search: string
    activeOnly: boolean
    products: Product[]
    error?: string
  } | null>(null)

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      void stockService
        .searchProducts(search, activeOnly)
        .then((products) => {
          if (active) setResult({ search, activeOnly, products })
        })
        .catch((error: unknown) => {
          if (active) {
            setResult({
              search,
              activeOnly,
              products: [],
              error:
                error instanceof Error ? error.message : 'Unable to load Products.',
            })
          }
        })
    }, 200)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [search, activeOnly])

  const isLoading =
    !result || result.search !== search || result.activeOnly !== activeOnly
  const products = result?.products ?? []
  const choices =
    selected && !products.some((product) => product.id === selected.id)
      ? [selected, ...products]
      : products

  return (
    <div className="space-y-2">
      <label className="block space-y-1 text-sm font-medium">
        Search Product
        <Input
          value={search}
          placeholder="Search by name or code"
          onChange={(event) => setSearch(event.target.value)}
        />
      </label>
      <label className="block space-y-1 text-sm font-medium">
        Product
        <Select
          value={selected?.id ?? ''}
          onChange={(event) => {
            const product = choices.find((item) => item.id === event.target.value)
            onSelect(product ?? null)
          }}
        >
          <option value="">Select a Product</option>
          {choices.map((product) => (
            <option key={product.id} value={product.id}>
              {product.name} · {product.code} · {product.unit}
              {product.status === 'inactive' ? ' · inactive' : ''}
            </option>
          ))}
        </Select>
      </label>
      {isLoading && <p className="text-xs text-text-secondary">Loading Products…</p>}
      {!isLoading && result?.error && (
        <p role="alert" className="text-sm text-error">{result.error}</p>
      )}
      {!isLoading && !result?.error && products.length === 0 && (
        <p className="text-xs text-text-secondary">No Products found.</p>
      )}
    </div>
  )
}
