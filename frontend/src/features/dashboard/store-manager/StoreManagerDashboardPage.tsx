import { Package, Warehouse, AlertTriangle, Truck, Sliders, RotateCcw } from 'lucide-react'
import { Badge, Card, Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../../components/ui'
import {
  kpis, goodsReceipts, inventoryAlerts, adjustments, returnInspections, movements,
} from './data/demoData'

const icons = [Package, Warehouse, AlertTriangle, Truck, Sliders, RotateCcw]

export default function StoreManagerDashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary">Warehouse Overview</h1>
          <p className="text-text-secondary">Warehouse and inventory operational summary.</p>
        </div>
        <span className="rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-medium text-warning">Demo data</span>
      </div>

      <div className="flex flex-wrap gap-4 [&>*]:flex-1 [&>*]:min-w-0">
        {kpis.map((kpi, i) => {
          const Icon = icons[i]
          return (
            <Card key={kpi.label} className="flex min-h-[112px] flex-col justify-between p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-text-secondary">{kpi.label}</p>
                <Icon className="h-5 w-5 text-primary" />
              </div>
              <p className="mt-3 text-2xl font-semibold text-text-primary">{kpi.value}</p>
            </Card>
          )
        })}
      </div>

      <Card className="p-4">
        <h2 className="mb-3 text-base font-semibold text-text-primary">Goods receiving</h2>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Purchase reference</TableHead>
                <TableHead>Supplier or farmer</TableHead>
                <TableHead>Purchase date</TableHead>
                <TableHead>Expected quantity</TableHead>
                <TableHead>Receiving status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {goodsReceipts.map((g) => (
                <TableRow key={g.reference}>
                  <TableCell>{g.reference}</TableCell>
                  <TableCell>{g.party}</TableCell>
                  <TableCell>{g.date}</TableCell>
                  <TableCell>{g.expectedQty}</TableCell>
                  <TableCell><Badge variant="warning">{g.status}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Card className="p-4">
        <h2 className="mb-3 text-base font-semibold text-text-primary">Inventory alerts</h2>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product name</TableHead>
                <TableHead>Product code</TableHead>
                <TableHead>Available quantity</TableHead>
                <TableHead>Minimum stock level</TableHead>
                <TableHead>Unit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {inventoryAlerts.map((a) => (
                <TableRow key={a.code}>
                  <TableCell>{a.name}</TableCell>
                  <TableCell>{a.code}</TableCell>
                  <TableCell>{a.available}</TableCell>
                  <TableCell>{a.minimum}</TableCell>
                  <TableCell>{a.unit}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Card className="p-4">
        <h2 className="mb-3 text-base font-semibold text-text-primary">Stock adjustment requests</h2>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Reference</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Adjustment type</TableHead>
                <TableHead>Requested quantity</TableHead>
                <TableHead>Request status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {adjustments.map((a) => (
                <TableRow key={a.reference}>
                  <TableCell>{a.reference}</TableCell>
                  <TableCell>{a.product}</TableCell>
                  <TableCell>{a.type}</TableCell>
                  <TableCell>{a.quantity}</TableCell>
                  <TableCell><Badge variant="warning">{a.status}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Card className="p-4">
        <h2 className="mb-3 text-base font-semibold text-text-primary">Product returns awaiting inspection</h2>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Return reference</TableHead>
                <TableHead>Original sale reference</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Returned quantity</TableHead>
                <TableHead>Inspection status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {returnInspections.map((r) => (
                <TableRow key={r.reference}>
                  <TableCell>{r.reference}</TableCell>
                  <TableCell>{r.saleReference}</TableCell>
                  <TableCell>{r.product}</TableCell>
                  <TableCell>{r.quantity}</TableCell>
                  <TableCell><Badge variant="info">{r.status}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Card className="p-4">
        <h2 className="mb-3 text-base font-semibold text-text-primary">Recent stock movements</h2>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Reference</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Movement type</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {movements.map((m) => (
                <TableRow key={m.reference}>
                  <TableCell>{m.reference}</TableCell>
                  <TableCell>{m.product}</TableCell>
                  <TableCell>{m.type}</TableCell>
                  <TableCell>{m.quantity}</TableCell>
                  <TableCell>{m.date}</TableCell>
                  <TableCell><Badge variant="success">{m.status}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  )
}
