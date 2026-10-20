import rateLimit from 'express-rate-limit'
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
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, error: { message: 'Too many login attempts. Try again later.' } },
})

router.post('/register', validateRequest({ body: registerSchema }), controller.register)
router.post('/login', loginLimiter, validateRequest({ body: loginSchema }), controller.login)
router.post('/refresh', validateRequest({ body: refreshSchema }), controller.refresh)
router.post('/logout', authenticate, controller.logout)
router.get('/me', authenticate, controller.me)
router.patch('/password', authenticate, validateRequest({ body: passwordSchema }), controller.changePassword)

export default router
