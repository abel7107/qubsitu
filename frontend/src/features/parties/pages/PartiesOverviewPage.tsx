import { Users, Sprout, ShoppingBag, Building2 } from 'lucide-react'
import { Card } from '../../../components/ui'
import { parties, members, farmers, customers, suppliers } from '../data/demoData'

export default function PartiesOverviewPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-text-primary">Parties Overview</h1>
        <p className="text-text-secondary">Shared party identity and relationship overview. <span className="text-warning">Demo data</span></p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="p-4"><p className="text-sm text-text-secondary">Total Members</p><p className="mt-2 text-2xl font-semibold">{members.length}</p></Card>
        <Card className="p-4"><p className="text-sm text-text-secondary">Total Farmers</p><p className="mt-2 text-2xl font-semibold">{farmers.length}</p></Card>
        <Card className="p-4"><p className="text-sm text-text-secondary">Total Customers</p><p className="mt-2 text-2xl font-semibold">{customers.length}</p></Card>
        <Card className="p-4"><p className="text-sm text-text-secondary">Total Suppliers</p><p className="mt-2 text-2xl font-semibold">{suppliers.length}</p></Card>
        <Card className="p-4"><p className="text-sm text-text-secondary">Active Parties</p><p className="mt-2 text-2xl font-semibold">{parties.length}</p></Card>
        <Card className="p-4"><p className="text-sm text-text-secondary">Inactive Parties</p><p className="mt-2 text-2xl font-semibold">0</p></Card>
      </div>
      <Card className="p-4">
        <h2 className="mb-3 text-base font-semibold">Quick navigation</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Members', to: '/parties/members', icon: Users },
            { label: 'Farmers', to: '/parties/farmers', icon: Sprout },
            { label: 'Customers', to: '/parties/customers', icon: ShoppingBag },
            { label: 'Suppliers', to: '/parties/suppliers', icon: Building2 },
          ].map((x) => {
            const Icon = x.icon
            return (
              <a key={x.to} href={x.to} className="flex items-center gap-2 rounded-md border border-border p-3 hover:bg-background">
                <Icon className="h-5 w-5 text-primary" />
                <span>{x.label}</span>
              </a>
            )
          })}
        </div>
      </Card>
    </div>
  )
}
