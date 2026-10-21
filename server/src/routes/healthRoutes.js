import { Router } from 'express'
import { getHealth, getReadiness } from '../controllers/healthController.js'

const healthRouter = Router()

healthRouter.get('/', getHealth)
healthRouter.get('/ready', getReadiness)

export default healthRouter
