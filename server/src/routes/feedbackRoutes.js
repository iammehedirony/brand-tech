import { Router } from 'express'
import { authenticate } from '../middlewares/authMiddleware.js'
import * as controller from '../controllers/feedbackController.js'
import { validateRequest } from '../utils/validateRequest.js'
import {
  feedbackIdSchema,
  feedbackProductIdSchema,
  questionCreateSchema,
  reviewCreateSchema,
  reviewUpdateSchema,
} from '../validation/feedbackSchemas.js'

const router = Router()
router.get('/products/:productId/reviews', validateRequest({ params: feedbackProductIdSchema }), controller.listReviews)
router.get('/products/:productId/questions', validateRequest({ params: feedbackProductIdSchema }), controller.listQuestions)

router.post('/products/:productId/reviews', authenticate, validateRequest({ params: feedbackProductIdSchema, body: reviewCreateSchema }), controller.createReview)
router.patch('/reviews/:id', authenticate, validateRequest({ params: feedbackIdSchema, body: reviewUpdateSchema }), controller.updateReview)
router.delete('/reviews/:id', authenticate, validateRequest({ params: feedbackIdSchema }), controller.deleteReview)
router.post('/products/:productId/questions', authenticate, validateRequest({ params: feedbackProductIdSchema, body: questionCreateSchema }), controller.createQuestion)

export default router
