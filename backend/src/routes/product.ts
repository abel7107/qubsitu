import { Router } from 'express'
import { productController } from '../controllers/productController'
import { authenticate, requireRole } from '../middleware/auth'

const router = Router()

router.use('/products', authenticate)

router.get('/products', productController.list)
router.get('/products/:id/prices', productController.listPrices)
router.get('/products/:id', productController.getById)

router.post('/products', requireRole('MANAGER'), productController.create)
router.patch('/products/:id', requireRole('MANAGER'), productController.update)
router.patch('/products/:id/status', requireRole('MANAGER'), productController.updateStatus)

export default router
