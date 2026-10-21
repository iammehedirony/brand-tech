import { Router } from 'express'
import { authenticate, requireRole } from '../middlewares/authMiddleware.js'
import { uploadSingleImage } from '../middlewares/uploadMiddleware.js'
import * as controller from '../controllers/adminCmsController.js'
import { validateRequest } from '../utils/validateRequest.js'
import {
  bannerCreateSchema,
  bannerUpdateSchema,
  cmsIdSchema,
  faqCreateSchema,
  faqUpdateSchema,
  settingsSchema,
} from '../validation/cmsSchemas.js'

const router = Router()
router.use(authenticate, requireRole('ADMIN'))
router.post(
  '/banners',
  uploadSingleImage,
  validateRequest({ body: bannerCreateSchema }),
  controller.createBanner,
)
router.patch(
  '/banners/:id',
  uploadSingleImage,
  validateRequest({ params: cmsIdSchema, body: bannerUpdateSchema }),
  controller.updateBanner,
)
router.delete('/banners/:id', validateRequest({ params: cmsIdSchema }), controller.deleteBanner)
router.post('/faqs', validateRequest({ body: faqCreateSchema }), controller.createFaq)
router.patch('/faqs/:id', validateRequest({ params: cmsIdSchema, body: faqUpdateSchema }), controller.updateFaq)
router.delete('/faqs/:id', validateRequest({ params: cmsIdSchema }), controller.deleteFaq)
router.get('/settings', controller.getSettings)
router.patch('/settings', validateRequest({ body: settingsSchema }), controller.updateSettings)

export default router
