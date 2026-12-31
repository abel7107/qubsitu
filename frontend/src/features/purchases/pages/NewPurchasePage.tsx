import PurchaseForm from '../components/PurchaseForm'

export default function NewPurchasePage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-text-primary">New purchase</h1>
        <p className="text-sm text-text-secondary">Create a purchase without increasing stock until goods are received.</p>
      </div>
      <PurchaseForm />
    </div>
  )
}
