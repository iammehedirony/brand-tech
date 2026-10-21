import { Router } from 'express'
import { authenticate, requireRole } from '../middlewares/authMiddleware.js'
import * as controller from '../controllers/adminFeedbackController.js'
import { validateRequest } from '../utils/validateRequest.js'
import {
  feedbackIdSchema,
  questionUpdateSchema,
  reviewStatusSchema,
} from '../validation/feedbackSchemas.js'

const router = Router()
router.use(authenticate, requireRole('ADMIN'))
router.patch('/reviews/:id/status', validateRequest({ params: feedbackIdSchema, body: reviewStatusSchema }), controller.updateReviewStatus)
router.delete('/reviews/:id', validateRequest({ params: feedbackIdSchema }), controller.deleteReview)
router.patch('/questions/:id', validateRequest({ params: feedbackIdSchema, body: questionUpdateSchema }), controller.updateQuestion)

export default router
