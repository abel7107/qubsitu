import { Router } from 'express'
import { customerController } from '../controllers/customerController'
import { authenticate, requireRole } from '../middleware/auth'

const router = Router()

router.use('/customers', authenticate, requireRole('MANAGER'))

router.post('/customers', customerController.create)
router.get('/customers', customerController.list)
router.get('/customers/:id', customerController.getById)
router.patch('/customers/:id', customerController.update)
router.patch('/customers/:id/status', customerController.updateStatus)

export default router
