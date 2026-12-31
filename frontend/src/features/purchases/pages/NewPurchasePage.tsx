import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../../components/ui'
import PurchaseForm from '../components/PurchaseForm'

export default function NewPurchasePage() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(true)

  const handleClose = () => {
    setOpen(false)
    navigate('/purchases', { replace: true })
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-text-primary">Purchases</h1>
        <p className="text-sm text-text-secondary">Manage purchases</p>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-[800px] rounded-2xl border border-border bg-surface p-6 shadow-lg">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold text-text-primary">New Purchase</h2>
                <p className="text-sm text-text-secondary">Create a purchase without increasing stock until goods are received.</p>
              </div>
              <button type="button" onClick={handleClose} className="text-text-secondary hover:text-text-primary" aria-label="Close">
                ✕
              </button>
            </div>
            <PurchaseForm />
          </div>
        </div>
      )}
    </div>
  )
}
