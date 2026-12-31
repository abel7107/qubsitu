import { Router } from 'express'
import { purchaseController } from '../controllers/purchaseController'
import { authenticate, requireRole } from '../middleware/auth'

const router = Router()

router.use('/purchases', authenticate)

router.post(
  '/purchases',
  requireRole('MANAGER', 'BUYER'),
  purchaseController.create,
)
router.get('/purchases', purchaseController.list)
router.get('/purchases/:id', purchaseController.getById)
router.post(
  '/purchases/:id/receive',
  requireRole('MANAGER', 'STORE_MANAGER'),
  purchaseController.receive,
)
router.post(
  '/purchases/:id/payments',
  requireRole('MANAGER', 'CASHIER'),
  purchaseController.addPayment,
)
router.get('/purchases/:id/payments', purchaseController.listPayments)
router.post(
  '/purchases/:id/returns',
  requireRole('MANAGER', 'STORE_MANAGER', 'BUYER'),
  purchaseController.createReturn,
)
router.get('/purchases/:id/returns', purchaseController.listReturns)

export default router
