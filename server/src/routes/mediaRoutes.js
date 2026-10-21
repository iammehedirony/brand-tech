import { Router } from 'express'
import { authenticate, requireRole } from '../middlewares/authMiddleware.js'
import {
  uploadProductImages,
  uploadSingleImage,
} from '../middlewares/uploadMiddleware.js'
import * as controller from '../controllers/mediaController.js'
import { validateRequest } from '../utils/validateRequest.js'
import { productIdSchema } from '../validation/catalogSchemas.js'

const router = Router()
router.use(authenticate, requireRole('ADMIN'))

router.post(
  '/products/:id/images',
  validateRequest({ params: productIdSchema }),
  uploadProductImages,
  controller.uploadProductImages,
)
router.post(
  '/categories/:id/image',
  validateRequest({ params: productIdSchema }),
  uploadSingleImage,
  controller.uploadCategoryImage,
)
router.post(
  '/brands/:id/image',
  validateRequest({ params: productIdSchema }),
  uploadSingleImage,
  controller.uploadBrandImage,
)

export default router
