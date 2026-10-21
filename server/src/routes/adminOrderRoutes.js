import { Router } from 'express'
import { authenticate, requireRole } from '../middlewares/authMiddleware.js'
import * as controller from '../controllers/adminOrderController.js'
import { validateRequest } from '../utils/validateRequest.js'
import { orderIdSchema, orderStatusSchema, paymentStatusSchema } from '../validation/orderSchemas.js'

const router = Router()
router.use(authenticate, requireRole('ADMIN'))
router.get('/orders', controller.list)
router.get('/orders/:id', validateRequest({ params: orderIdSchema }), controller.get)
router.patch('/orders/:id/status', validateRequest({ params: orderIdSchema, body: orderStatusSchema }), controller.updateStatus)
router.patch('/orders/:id/payment-status', validateRequest({ params: orderIdSchema, body: paymentStatusSchema }), controller.updatePaymentStatus)

export default router
