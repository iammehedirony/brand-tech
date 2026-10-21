import { Router } from 'express'
import { authenticate, requireRole } from '../middlewares/authMiddleware.js'
import * as controller from '../controllers/adminPricingController.js'
import { validateRequest } from '../utils/validateRequest.js'
import { offerCreateSchema, offerIdSchema, offerUpdateSchema, couponCreateSchema, couponUpdateSchema } from '../validation/pricingSchemas.js'

const router = Router()
router.use(authenticate, requireRole('ADMIN'))
router.post('/offers', validateRequest({ body: offerCreateSchema }), controller.createOffer)
router.patch('/offers/:id', validateRequest({ params: offerIdSchema, body: offerUpdateSchema }), controller.updateOffer)
router.delete('/offers/:id', validateRequest({ params: offerIdSchema }), controller.deleteOffer)
router.post('/coupons', validateRequest({ body: couponCreateSchema }), controller.createCoupon)
router.patch('/coupons/:id', validateRequest({ params: offerIdSchema, body: couponUpdateSchema }), controller.updateCoupon)
router.delete('/coupons/:id', validateRequest({ params: offerIdSchema }), controller.deleteCoupon)

export default router
