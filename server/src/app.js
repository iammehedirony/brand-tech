import cors from 'cors'
import express from 'express'
import { env } from './config/env.js'
import {
  errorHandler,
  notFoundHandler,
} from './middlewares/errorMiddleware.js'
import healthRouter from './routes/healthRoutes.js'

const app = express()

app.disable('x-powered-by')
app.use(cors({ origin: env.clientOrigin }))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.get('/', (_request, response) => {
  response.json({
    success: true,
    message: 'BrandTech API is running.',
  })
})

app.use('/api/health', healthRouter)
app.use(notFoundHandler)
app.use(errorHandler)

export default app
