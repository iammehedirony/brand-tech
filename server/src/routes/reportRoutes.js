import { Router } from 'express'
import { authenticate, requireRole } from '../middlewares/authMiddleware.js'
import * as controller from '../controllers/reportController.js'
import { validateRequest } from '../utils/validateRequest.js'
import { lowStockQuerySchema, reportQuerySchema } from '../validation/reportSchemas.js'

const router = Router()
router.use(authenticate, requireRole('ADMIN'))
router.get('/dashboard/summary', controller.summary)
router.get('/reports/sales', validateRequest({ query: reportQuerySchema }), controller.sales)
router.get('/reports/orders', validateRequest({ query: reportQuerySchema }), controller.orders)
router.get('/reports/products', validateRequest({ query: reportQuerySchema }), controller.products)
router.get('/products/low-stock', validateRequest({ query: lowStockQuerySchema }), controller.lowStock)

export default router
