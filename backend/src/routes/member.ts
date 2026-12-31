import { Router } from 'express'
import { memberController } from '../controllers/memberController'
import { authenticate, requireRole } from '../middleware/auth'

const router = Router()

router.use('/members', authenticate, requireRole('MANAGER'))

router.post('/members', memberController.create)
router.get('/members', memberController.list)
router.get('/members/:id', memberController.getById)
router.patch('/members/:id', memberController.update)
router.patch('/members/:id/status', memberController.updateStatus)

export default router
