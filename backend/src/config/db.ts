import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma: PrismaClient =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}

export async function connectDb(): Promise<void> {
  try {
    await prisma.$connect()
  } catch (err) {
    console.error('Database connection failed; server will start in degraded mode:', err)
  }
}

export async function disconnectDb(): Promise<void> {
  await prisma.$disconnect()
}

export async function checkDbHealth(): Promise<boolean> {
  try {
    await prisma.$queryRawUnsafe('SELECT 1')
    return true
  } catch {
    return false
  }
}
