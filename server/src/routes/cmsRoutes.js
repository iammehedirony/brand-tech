import { Router } from 'express'
import * as controller from '../controllers/cmsController.js'
import { validateRequest } from '../utils/validateRequest.js'
import { pageSlugSchema } from '../validation/cmsSchemas.js'

const router = Router()
router.get('/home', controller.home)
router.get('/banners', controller.banners)
router.get('/faqs', controller.faqs)
router.get('/pages/:slug', validateRequest({ params: pageSlugSchema }), controller.page)
router.get('/showrooms', controller.showrooms)

export default router
