import { Router } from 'express'
import { authenticate } from '../middlewares/authMiddleware.js'
import * as controller from '../controllers/builderController.js'
import { validateRequest } from '../utils/validateRequest.js'
import {
  buildCreateSchema,
  buildIdSchema,
  buildUpdateSchema,
  builderPartTypeSchema,
  builderSelectionSchema,
} from '../validation/builderSchemas.js'

const router = Router()

router.get('/builder/parts', controller.listParts)
router.get('/builder/parts/:partType', validateRequest({ params: builderPartTypeSchema }), controller.listParts)
router.post('/builder/validate', validateRequest({ body: builderSelectionSchema }), controller.validate)
router.post('/builder/estimate', validateRequest({ body: builderSelectionSchema }), controller.estimate)

router.use(authenticate)
router.get('/users/me/builds', controller.listBuilds)
router.post('/users/me/builds', validateRequest({ body: buildCreateSchema }), controller.createBuild)
router.get('/users/me/builds/:id', validateRequest({ params: buildIdSchema }), controller.getBuild)
router.patch('/users/me/builds/:id', validateRequest({ params: buildIdSchema, body: buildUpdateSchema }), controller.updateBuild)
router.delete('/users/me/builds/:id', validateRequest({ params: buildIdSchema }), controller.deleteBuild)

export default router
