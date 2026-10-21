import { Router } from 'express'
import { optionalAuthenticate } from '../middlewares/authMiddleware.js'
import * as controller from '../controllers/pricingController.js'
import { validateRequest } from '../utils/validateRequest.js'
import { couponValidationSchema, pricingPreviewSchema } from '../validation/pricingSchemas.js'

const router = Router()
router.get('/offers', controller.listOffers)
router.get('/offers/:id', controller.getOffer)
router.post('/coupons/validate', optionalAuthenticate, validateRequest({ body: couponValidationSchema }), controller.validateCouponCode)
router.post('/pricing/preview', optionalAuthenticate, validateRequest({ body: pricingPreviewSchema }), controller.previewPricing)

export default router
