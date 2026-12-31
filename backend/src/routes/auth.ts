import { Router } from 'express'
import { authController } from '../controllers/authController'
import { authenticate, requireRole } from '../middleware/auth'

const router = Router()

router.post('/auth/register', authenticate, requireRole('MANAGER'), authController.register)
router.post('/auth/login', authController.login)
router.post('/auth/logout', authenticate, authController.logout)
router.post('/auth/change-password', authenticate, authController.changePassword)
router.get('/auth/me', authenticate, authController.me)

router.post(
  '/auth/employees',
  authenticate,
  requireRole('MANAGER'),
  authController.createEmployee,
)
router.post(
  '/auth/employees/:userId/role',
  authenticate,
  requireRole('MANAGER'),
  authController.changeEmployeeRole,
)
router.post(
  '/auth/employees/:userId/deactivate',
  authenticate,
  requireRole('MANAGER'),
  authController.deactivateEmployeeAccount,
)
router.post(
  '/auth/employees/:userId/activate',
  authenticate,
  requireRole('MANAGER'),
  authController.activateEmployeeAccount,
)

export default router
