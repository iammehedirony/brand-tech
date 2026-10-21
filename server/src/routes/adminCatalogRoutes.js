import { Router } from 'express'
import { authenticate, requireRole } from '../middlewares/authMiddleware.js'
import * as controller from '../controllers/adminCatalogController.js'
import { validateRequest } from '../utils/validateRequest.js'
import {
  productCreateSchema,
  productIdSchema,
  productUpdateSchema,
  statusSchema,
  taxonomyCreateSchema,
  taxonomyUpdateSchema,
} from '../validation/catalogSchemas.js'

const router = Router()
router.use(authenticate, requireRole('ADMIN'))

router.post('/products', validateRequest({ body: productCreateSchema }), controller.createProduct)
router.patch('/products/:id', validateRequest({ params: productIdSchema, body: productUpdateSchema }), controller.updateProduct)
router.delete('/products/:id', validateRequest({ params: productIdSchema }), controller.deleteProduct)
router.patch('/products/:id/status', validateRequest({ params: productIdSchema, body: statusSchema }), controller.updateProductStatus)

router.post('/categories', validateRequest({ body: taxonomyCreateSchema }), controller.categoryAdmin.create)
router.patch('/categories/:id', validateRequest({ params: productIdSchema, body: taxonomyUpdateSchema }), controller.categoryAdmin.update)
router.delete('/categories/:id', validateRequest({ params: productIdSchema }), controller.categoryAdmin.remove)

router.post('/brands', validateRequest({ body: taxonomyCreateSchema }), controller.brandAdmin.create)
router.patch('/brands/:id', validateRequest({ params: productIdSchema, body: taxonomyUpdateSchema }), controller.brandAdmin.update)
router.delete('/brands/:id', validateRequest({ params: productIdSchema }), controller.brandAdmin.remove)

export default router
