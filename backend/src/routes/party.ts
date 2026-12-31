import { Router } from 'express'
import { partyController } from '../controllers/partyController'
import { authenticate, requireRole } from '../middleware/auth'

const router = Router()

router.use('/parties', authenticate, requireRole('MANAGER'))

router.post('/parties', partyController.create)
router.get('/parties', partyController.list)
router.get('/parties/:id', partyController.getById)
router.patch('/parties/:id', partyController.update)
router.patch('/parties/:id/status', partyController.updateStatus)

export default router
