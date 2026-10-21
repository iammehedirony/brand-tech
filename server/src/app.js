import cors from 'cors'
import cookieParser from 'cookie-parser'
import express from 'express'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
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
import builderRouter from './routes/builderRoutes.js'
import commerceRouter from './routes/commerceRoutes.js'
import pricingRouter from './routes/pricingRoutes.js'
import adminPricingRouter from './routes/adminPricingRoutes.js'
import orderRouter from './routes/orderRoutes.js'
import adminOrderRouter from './routes/adminOrderRoutes.js'
import feedbackRouter from './routes/feedbackRoutes.js'
import adminFeedbackRouter from './routes/adminFeedbackRoutes.js'
import cmsRouter from './routes/cmsRoutes.js'
import adminCmsRouter from './routes/adminCmsRoutes.js'
import reportRouter from './routes/reportRoutes.js'
import { requestLogger } from './utils/logger.js'
import { sendSuccess } from './utils/response.js'
import { requestContext } from './middlewares/requestContext.js'

const app = express()

app.disable('x-powered-by')
if (env.trustProxy) app.set('trust proxy', 1)
app.use(helmet())
app.use(requestContext)
app.use(cors({
  origin(origin, callback) {
    if (!origin || env.allowedOrigins.includes(origin)) return callback(null, true)
    return callback(new Error('Origin is not allowed by CORS.'))
  },
  credentials: true,
}))
app.use(cookieParser())
app.use(express.json({ limit: env.requestBodyLimit }))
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
app.use('/api/v1', feedbackRouter)
app.use('/api/v1', cmsRouter)
app.use('/api/v1', catalogRouter)
app.use('/api/v1/admin', adminCatalogRouter)
app.use('/api/v1/admin/media', mediaRouter)
app.use('/api/v1', pricingRouter)
app.use('/api/v1', builderRouter)
app.use('/api/v1', commerceRouter)
app.use('/api/v1/admin', adminPricingRouter)
app.use('/api/v1', orderRouter)
app.use('/api/v1/admin', adminOrderRouter)
app.use('/api/v1/admin', adminFeedbackRouter)
app.use('/api/v1/admin', adminCmsRouter)
app.use('/api/v1/admin', reportRouter)
app.use(notFoundHandler)
app.use(errorHandler)

export default app
