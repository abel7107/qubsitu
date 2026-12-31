import { Router } from 'express'
import { stockController } from '../controllers/stockController'
import { authenticate, requireRole } from '../middleware/auth'

const router = Router()

router.use('/stock', authenticate)

router.get('/stock/balances', stockController.listBalances)
router.get('/stock/balances/:productId', stockController.getBalance)
router.post(
  '/stock/in',
  requireRole('MANAGER', 'STORE_MANAGER'),
  stockController.stockIn,
)
router.post(
  '/stock/out',
  requireRole('MANAGER', 'STORE_MANAGER'),
  stockController.stockOut,
)
router.get('/stock/movements', stockController.listMovements)
router.get('/stock/movements/:id', stockController.getMovement)
router.get('/stock/adjustments', stockController.listAdjustments)
router.post(
  '/stock/adjustments',
  requireRole('STORE_MANAGER'),
  stockController.createAdjustment,
)
router.patch(
  '/stock/adjustments/:id/approve',
  requireRole('MANAGER'),
  stockController.approveAdjustment,
)
router.patch(
  '/stock/adjustments/:id/reject',
  requireRole('MANAGER'),
  stockController.rejectAdjustment,
)

export default router
