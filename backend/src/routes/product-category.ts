import { Router } from 'express'
import { productCategoryController } from '../controllers/productCategoryController'
import { authenticate, requireRole } from '../middleware/auth'

const router = Router()

router.use('/product-categories', authenticate)

router.get(
  '/product-categories',
  productCategoryController.list,
)
router.get(
  '/product-categories/:id',
  productCategoryController.getById,
)
router.post(
  '/product-categories',
  requireRole('MANAGER'),
  productCategoryController.create,
)
router.patch(
  '/product-categories/:id',
  requireRole('MANAGER'),
  productCategoryController.update,
)
router.patch(
  '/product-categories/:id/status',
  requireRole('MANAGER'),
  productCategoryController.updateStatus,
)

export default router
