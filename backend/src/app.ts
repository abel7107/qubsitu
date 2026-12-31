import express, { Application } from 'express'
import cors from 'cors'
import { errorMiddleware, notFoundMiddleware } from './middleware/error'
import healthRouter from './routes/health'
import authRouter from './routes/auth'
import partyRouter from './routes/party'
import memberRouter from './routes/member'
import customerRouter from './routes/customer'
import supplierRouter from './routes/supplier'
import productRouter from './routes/product'
import productCategoryRouter from './routes/product-category'
import stockRouter from './routes/stock'
import purchaseRouter from './routes/purchase'

export function createApp(): Application {
  const app = express()

  app.set('trust proxy', true)

  app.use(express.json({ limit: '1mb' }))
  app.use(express.urlencoded({ extended: true }))

  const corsOrigin = process.env.CORS_ORIGIN
  if (!corsOrigin) {
    throw new Error('CORS_ORIGIN environment variable is required')
  }
  app.use(cors({ origin: corsOrigin, credentials: true }))

  app.use('/api', healthRouter)
  app.use('/api', authRouter)
  app.use('/api', partyRouter)
  app.use('/api', memberRouter)
  app.use('/api', customerRouter)
  app.use('/api', supplierRouter)
  app.use('/api', productRouter)
  app.use('/api', productCategoryRouter)
  app.use('/api', stockRouter)
  app.use('/api', purchaseRouter)

  app.use(notFoundMiddleware)
  app.use(errorMiddleware)

  return app
}
