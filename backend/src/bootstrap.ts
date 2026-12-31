import { hash } from 'bcryptjs'
import { createError } from './middleware/error'
import { prisma } from './config/db'
import { getEnv } from './config/env'

async function bootstrap(): Promise<void> {
  const env = getEnv()

  const email = process.env.BOOTSTRAP_EMAIL
  const password = process.env.BOOTSTRAP_PASSWORD
  const employeeNumber = process.env.BOOTSTRAP_EMPLOYEE_NUMBER
  const fullName = process.env.BOOTSTRAP_FULL_NAME

  if (!email || !password || !employeeNumber || !fullName) {
    console.error(
      'Bootstrap failed: BOOTSTRAP_EMAIL, BOOTSTRAP_PASSWORD, BOOTSTRAP_EMPLOYEE_NUMBER, and BOOTSTRAP_FULL_NAME are required.'
    )
    process.exit(1)
  }

  if (password.length < 8) {
    console.error('Bootstrap failed: password must be at least 8 characters.')
    process.exit(1)
  }

  try {
    const created = await prisma.$transaction(async (tx) => {
      // Lock the singleton SystemHealth row to serialize concurrent bootstrap attempts.
      await tx.systemHealth.upsert({
        where: { id: 1 },
        update: { updatedAt: new Date() },
        create: { id: 1, updatedAt: new Date() },
      })

      const existingManager = await tx.user.findFirst({
        where: { role: 'MANAGER' },
      })

      if (existingManager) {
        throw createError('A Manager account already exists. Bootstrap refused.', 409)
      }

      const passwordHash = await hash(password, env.BCRYPT_SALT_ROUNDS)

      return tx.user.create({
        data: {
          email,
          passwordHash,
          role: 'MANAGER',
          status: 'ACTIVE',
          tokenVersion: 0,
          employee: {
            create: {
              employeeNumber,
              fullName,
              status: 'ACTIVE',
            },
          },
        },
        include: { employee: true },
      })
    })

    console.log(
      `Bootstrap complete. Manager created: employeeNumber=${created.employee.employeeNumber}, email=${created.email}`
    )
  } catch (err) {
    if (err instanceof Error && err.message.includes('already exists')) {
      console.error(err.message)
      process.exit(1)
    }
    console.error('Bootstrap failed:', err instanceof Error ? err.message : String(err))
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

bootstrap()
