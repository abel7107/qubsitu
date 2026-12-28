export type EmployeeRole = 'Manager' | 'Store Manager' | 'Buyer' | 'Seller' | 'Cashier'
export type EmployeeStatus = 'active' | 'inactive'

export interface Employee {
  id: string
  employeeId: string
  fullName: string
  email: string
  phone: string
  address: string
  role: EmployeeRole
  status: EmployeeStatus
  createdDate: string
}
