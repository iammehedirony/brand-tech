import { Router } from 'express'
import { authenticate, requireRole } from '../middlewares/authMiddleware.js'
import * as controller from '../controllers/adminUserController.js'
import { validateRequest } from '../utils/validateRequest.js'
import {
  activeSchema,
  adminCustomerCreateSchema,
  adminCustomerUpdateSchema,
  userIdSchema,
} from '../validation/authSchemas.js'

const router = Router()
router.use(authenticate, requireRole('ADMIN'))
router.get('/', controller.listUsers)
router.post('/', validateRequest({ body: adminCustomerCreateSchema }), controller.createUser)
router.get('/:id', validateRequest({ params: userIdSchema }), controller.getUser)
router.patch('/:id', validateRequest({ params: userIdSchema, body: adminCustomerUpdateSchema }), controller.updateUser)
router.delete('/:id', validateRequest({ params: userIdSchema }), controller.deleteUser)
router.patch('/:id/status', validateRequest({ params: userIdSchema, body: activeSchema }), controller.updateUserStatus)

export default router
