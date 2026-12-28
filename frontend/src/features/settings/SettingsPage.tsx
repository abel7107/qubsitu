import { useState } from 'react'
import { Button, Card, Input, Select, Badge } from '../../components/ui'

const sections = ['General', 'Product & Inventory', 'Expenses', 'Users & Access', 'Notifications', 'Security', 'System Info']

export default function SettingsPage() {
  const [section, setSection] = useState('General')

  const content = () => {
    switch (section) {
      case 'General':
        return (
          <Card className="p-4 space-y-3">
            <h2 className="text-base font-semibold text-text-primary">General Settings</h2>
            <Input placeholder="Cooperative name" defaultValue="Qubsitu Cooperative" />
            <Input placeholder="Contact phone" />
            <Input placeholder="Email address" />
            <Input placeholder="Physical address" />
            <Select defaultValue="Africa/Addis_Ababa"><option>Africa/Addis_Ababa</option></Select>
            <Select defaultValue="DD/MM/YYYY"><option>DD/MM/YYYY</option></Select>
            <Select defaultValue="24-hour"><option>24-hour</option></Select>
            <Select defaultValue="ETB"><option>ETB</option></Select>
            <p className="text-sm text-text-secondary">Currency display: ETB 1,500.00</p>
          </Card>
        )
      case 'Product & Inventory':
        return (
          <Card className="p-4 space-y-3">
            <h2 className="text-base font-semibold text-text-primary">Product & Inventory Settings</h2>
            <p className="text-sm text-text-secondary">Supported units: kg, qt, bag. 1 quintal = 100 kg. Bag weight is product-specific. WAC remains authoritative for inventory valuation.</p>
            <Input placeholder="Central warehouse name" defaultValue="Main Warehouse" />
            <Input type="number" placeholder="Default low-stock threshold" />
          </Card>
        )
      case 'Expenses':
        return (
          <Card className="p-4 space-y-3">
            <h2 className="text-base font-semibold text-text-primary">Expense Categories</h2>
            {['Transportation', 'Salaries', 'Warehouse Rent', 'Loading and Unloading', 'Electricity and Water', 'Office Expenses', 'Maintenance'].map((c) => (
              <Input key={c} defaultValue={c} />
            ))}
          </Card>
        )
      case 'Users & Access':
        return (
          <Card className="p-4 space-y-3">
            <h2 className="text-base font-semibold text-text-primary">Users & Access</h2>
            <p className="text-sm text-text-secondary">Roles: Manager, Store Manager, Buyer, Seller, Cashier. Owner/Board Representative is a separate oversight role.</p>
            <div className="flex flex-wrap gap-2">{['Manager', 'Store Manager', 'Buyer', 'Seller', 'Cashier'].map((r) => <Badge key={r} variant="default">{r}</Badge>)}</div>
          </Card>
        )
      case 'Notifications':
        return (
          <Card className="p-4 space-y-3">
            <h2 className="text-base font-semibold text-text-primary">Notification Preferences</h2>
            <p className="text-sm text-text-secondary">Low-stock notifications, pending approval notifications, and transaction notifications.</p>
          </Card>
        )
      case 'Security':
        return (
          <Card className="p-4 space-y-3">
            <h2 className="text-base font-semibold text-text-primary">Security Settings</h2>
            <p className="text-sm text-text-secondary">Password management and session-related settings are handled by the authentication backend.</p>
          </Card>
        )
      default:
        return (
          <Card className="p-4 space-y-3">
            <h2 className="text-base font-semibold text-text-primary">System Information</h2>
            <p className="text-sm text-text-secondary">Application: Qubsitu Cooperative Inventory Management System</p>
            <p className="text-sm text-text-secondary">Version: 0.0.0</p>
          </Card>
        )
    }
  }

  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-semibold text-text-primary">Settings</h1><p className="text-text-secondary">System configuration and preferences.</p></div>
      <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
        <Card className="p-2">
          <div className="flex flex-wrap gap-1 lg:flex-col">
            {sections.map((s) => (
              <button key={s} type="button" onClick={() => setSection(s)}
                className={`rounded-md px-3 py-2 text-left text-sm ${section === s ? 'bg-primary text-white' : 'text-text-primary hover:bg-background'}`}>
                {s}
              </button>
            ))}
          </div>
        </Card>
        <div className="space-y-4">
          {content()}
          <div className="flex justify-end gap-2">
            <Button variant="secondary">Cancel</Button>
            <Button>Save Changes</Button>
          </div>
        </div>
      </div>
    </div>
  )
}
