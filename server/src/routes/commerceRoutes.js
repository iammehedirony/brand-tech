import { Router } from 'express'
import { authenticate } from '../middlewares/authMiddleware.js'
import * as controller from '../controllers/commerceController.js'
import { validateRequest } from '../utils/validateRequest.js'
import {
  cartItemSchema,
  cartQuantitySchema,
  commerceProductIdSchema,
  guestCartMergeSchema,
} from '../validation/commerceSchemas.js'

const router = Router()
router.use(authenticate)

router.get('/cart', controller.getCart)
router.post('/cart/items', validateRequest({ body: cartItemSchema }), controller.addCartItem)
router.patch('/cart/items/:productId', validateRequest({ params: commerceProductIdSchema, body: cartQuantitySchema.omit({ productId: true }) }), controller.updateCartItem)
router.delete('/cart/items/:productId', validateRequest({ params: commerceProductIdSchema }), controller.removeCartItem)
router.delete('/cart', controller.clearCart)
router.post('/cart/merge', validateRequest({ body: guestCartMergeSchema }), controller.mergeGuestCart)

router.get('/wishlist', controller.getWishlist)
router.post('/wishlist/:productId', validateRequest({ params: commerceProductIdSchema }), controller.addWishlist)
router.delete('/wishlist/:productId', validateRequest({ params: commerceProductIdSchema }), controller.removeWishlist)

router.get('/compare', controller.getCompare)
router.post('/compare/:productId', validateRequest({ params: commerceProductIdSchema }), controller.addCompare)
router.delete('/compare/:productId', validateRequest({ params: commerceProductIdSchema }), controller.removeCompare)

export default router
