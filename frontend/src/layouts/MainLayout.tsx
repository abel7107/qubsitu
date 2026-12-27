import { Package } from 'lucide-react'

function MainLayout() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="text-center">
        <Package className="mx-auto mb-4 h-12 w-12 text-slate-700" />
        <h1 className="text-2xl font-semibold text-slate-900">
          Qubsitu Cooperative Inventory Management System
        </h1>
        <p className="mt-2 text-slate-500">Application is running.</p>
      </div>
    </main>
  )
}

export default MainLayout
