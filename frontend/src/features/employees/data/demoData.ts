import type { Employee } from '../types'

export const initialEmployees: Employee[] = [
  { id: 'e1', employeeId: 'EMP-001', fullName: 'Mekonnen Alemu', email: 'mekonnen@qubsitu.com', phone: '0911000010', address: 'Adama', role: 'Manager', status: 'active', createdDate: '2025-01-05' },
  { id: 'e2', employeeId: 'EMP-002', fullName: 'Sara Tesfaye', email: 'sara@qubsitu.com', phone: '0911000011', address: 'Bishoftu', role: 'Store Manager', status: 'active', createdDate: '2025-02-10' },
  { id: 'e3', employeeId: 'EMP-003', fullName: 'Daniel Bekele', email: 'daniel@qubsitu.com', phone: '0911000012', address: 'Addis Ababa', role: 'Seller', status: 'inactive', createdDate: '2025-03-12' },
]
