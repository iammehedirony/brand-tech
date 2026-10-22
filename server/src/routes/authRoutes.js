import { Router } from 'express'
import { authenticate } from '../middlewares/authMiddleware.js'
import { validateRequest } from '../utils/validateRequest.js'
import {
  addressSchema,
  loginSchema,
  passwordSchema,
  refreshSchema,
  registerSchema,
} from '../validation/authSchemas.js'
import * as controller from '../controllers/authController.js'

const router = Router()

router.post('/register', validateRequest({ body: registerSchema }), controller.register)
router.post('/login', validateRequest({ body: loginSchema }), controller.login)
router.post('/refresh', validateRequest({ body: refreshSchema }), controller.refresh)
router.post('/logout', authenticate, controller.logout)
router.get('/me', authenticate, controller.me)
router.patch('/password', authenticate, validateRequest({ body: passwordSchema }), controller.changePassword)

export default router
