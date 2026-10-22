import { Router } from 'express'
import { authenticate, requireRole } from '../middlewares/authMiddleware.js'
import {
  parseMultipart,
  uploadProductImages,
  uploadSingleImage,
} from '../middlewares/uploadMiddleware.js'
import * as controller from '../controllers/adminCatalogController.js'
import * as tagController from '../controllers/adminTagController.js'
import { validateRequest } from '../utils/validateRequest.js'
import {
  brandCreateSchema,
  brandUpdateSchema,
  productCreateSchema,
  productIdSchema,
  productUpdateSchema,
  statusSchema,
  tagCreateSchema,
  tagUpdateSchema,
  taxonomyCreateSchema,
  taxonomyUpdateSchema,
} from '../validation/catalogSchemas.js'

const router = Router()
router.use(authenticate, requireRole('ADMIN'))

router.get('/products', controller.listProducts)
router.post(
  '/products',
  uploadProductImages,
  validateRequest({ body: productCreateSchema }),
  controller.createProduct,
)
router.patch(
  '/products/:id',
  validateRequest({ params: productIdSchema }),
  uploadProductImages,
  validateRequest({ body: productUpdateSchema }),
  controller.updateProduct,
)
router.delete('/products/:id', validateRequest({ params: productIdSchema }), controller.deleteProduct)
router.patch('/products/:id/status', validateRequest({ params: productIdSchema, body: statusSchema }), controller.updateProductStatus)

router.post(
  '/categories',
  parseMultipart,
  validateRequest({ body: taxonomyCreateSchema }),
  controller.categoryAdmin.create,
)
router.patch(
  '/categories/:id',
  parseMultipart,
  validateRequest({ params: productIdSchema }),
  validateRequest({ body: taxonomyUpdateSchema }),
  controller.categoryAdmin.update,
)
router.delete('/categories/:id', validateRequest({ params: productIdSchema }), controller.categoryAdmin.remove)

router.post(
  '/brands',
  uploadSingleImage,
  validateRequest({ body: brandCreateSchema }),
  controller.brandAdmin.create,
)
router.patch(
  '/brands/:id',
  validateRequest({ params: productIdSchema }),
  uploadSingleImage,
  validateRequest({ body: brandUpdateSchema }),
  controller.brandAdmin.update,
)
router.delete('/brands/:id', validateRequest({ params: productIdSchema }), controller.brandAdmin.remove)

router.get('/tags', tagController.listTags)
router.post('/tags', validateRequest({ body: tagCreateSchema }), tagController.createTag)
router.patch(
  '/tags/:id/status',
  validateRequest({ params: productIdSchema, body: statusSchema }),
  tagController.updateTagStatus,
)
router.patch(
  '/tags/:id',
  validateRequest({ params: productIdSchema, body: tagUpdateSchema }),
  tagController.updateTag,
)
router.delete('/tags/:id', validateRequest({ params: productIdSchema }), tagController.deleteTag)

export default router
