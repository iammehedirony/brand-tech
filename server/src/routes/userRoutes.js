import { Router } from 'express'
import { authenticate } from '../middlewares/authMiddleware.js'
import * as controller from '../controllers/userController.js'
import { validateRequest } from '../utils/validateRequest.js'
import { addressIdSchema, addressSchema, profileSchema } from '../validation/authSchemas.js'

const router = Router()
router.use(authenticate)
router.get('/me', controller.getProfile)
router.patch('/me', validateRequest({ body: profileSchema }), controller.updateProfile)
router.get('/me/addresses', controller.listAddresses)
router.post('/me/addresses', validateRequest({ body: addressSchema }), controller.createAddress)
router.patch('/me/addresses/:id', validateRequest({ params: addressIdSchema, body: addressSchema.partial() }), controller.updateAddress)
router.delete('/me/addresses/:id', validateRequest({ params: addressIdSchema }), controller.deleteAddress)

export default router
