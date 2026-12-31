import { Router } from 'express'
import { supplierController } from '../controllers/supplierController'
import { authenticate, requireRole } from '../middleware/auth'

const router = Router()

router.use('/suppliers', authenticate, requireRole('MANAGER'))

router.post('/suppliers', supplierController.create)
router.get('/suppliers', supplierController.list)
router.get('/suppliers/:id', supplierController.getById)
router.patch('/suppliers/:id', supplierController.update)
router.patch('/suppliers/:id/status', supplierController.updateStatus)

export default router
