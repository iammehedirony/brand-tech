import cors from 'cors'
import express from 'express'
import rateLimit from 'express-rate-limit'
import { env } from './config/env.js'
import {
  errorHandler,
  notFoundHandler,
} from './middlewares/errorMiddleware.js'
import healthRouter from './routes/healthRoutes.js'
import authRouter from './routes/authRoutes.js'
import userRouter from './routes/userRoutes.js'
import adminUserRouter from './routes/adminUserRoutes.js'
import catalogRouter from './routes/catalogRoutes.js'
import adminCatalogRouter from './routes/adminCatalogRoutes.js'
import mediaRouter from './routes/mediaRoutes.js'
import { requestLogger } from './utils/logger.js'
import { sendSuccess } from './utils/response.js'

const app = express()

app.disable('x-powered-by')
app.use(cors({ origin: env.clientOrigin }))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(requestLogger)
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
      success: false,
      error: {
        message: 'Too many requests. Please try again later.',
      },
    },
  }),
)

app.get('/', (_request, response) => {
  return sendSuccess(response, { message: 'BrandTech API is running.' })
})

app.use('/api/health', healthRouter)
app.use('/api/v1/auth', authRouter)
app.use('/api/v1/users', userRouter)
app.use('/api/v1/admin/users', adminUserRouter)
app.use('/api/v1', catalogRouter)
app.use('/api/v1/admin', adminCatalogRouter)
app.use('/api/v1/admin/media', mediaRouter)
app.use(notFoundHandler)
app.use(errorHandler)

export default app
