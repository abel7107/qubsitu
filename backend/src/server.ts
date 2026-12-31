import http from 'http'
import dotenv from 'dotenv'
import { createApp } from './app'
import { connectDb, disconnectDb } from './config/db'
import { loadEnv } from './config/env'

dotenv.config()

let server: http.Server | null = null

async function start(): Promise<void> {
  const env = loadEnv()
  const app = createApp()

  await connectDb()

  server = app.listen(env.PORT, () => {
    console.log(`Qubsitu backend listening on port ${env.PORT} (${env.NODE_ENV})`)
  })

  const shutdown = async (signal: string) => {
    console.log(`Received ${signal}, shutting down...`)
    const currentServer = server
    if (currentServer) {
      await new Promise<void>((resolve) => currentServer.close(() => resolve()))
      server = null
    }
    await disconnectDb()
    process.exit(0)
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'))
  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('unhandledRejection', (reason: unknown) => {
    console.error('Unhandled Rejection:', reason)
    process.exit(1)
  })
  process.on('uncaughtException', (err: Error) => {
    console.error('Uncaught Exception:', err)
    process.exit(1)
  })
}

start().catch((err: unknown) => {
  console.error('Failed to start server:', err)
  process.exit(1)
})

export { createApp, disconnectDb }
