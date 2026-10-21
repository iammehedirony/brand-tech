import { Router } from 'express'
import * as controller from '../controllers/cmsController.js'

const router = Router()
router.get('/banners', controller.banners)

export default router
