import { Router } from 'express'
import { authenticate } from '../middlewares/authMiddleware.js'
import * as controller from '../controllers/orderController.js'
import { validateRequest } from '../utils/validateRequest.js'
import { checkoutPreviewSchema, orderCreateSchema, orderIdSchema } from '../validation/orderSchemas.js'

const router = Router()
router.use(authenticate)
router.post('/checkout/preview', validateRequest({ body: checkoutPreviewSchema }), controller.preview)
router.post('/orders', validateRequest({ body: orderCreateSchema }), controller.create)
router.get('/orders', controller.list)
router.get('/orders/:id', validateRequest({ params: orderIdSchema }), controller.get)
router.post('/orders/:id/cancel', validateRequest({ params: orderIdSchema }), controller.cancel)

export default router
