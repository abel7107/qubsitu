import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().transform(Number).default(3001),
  API_PREFIX: z.string().default('/api'),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(1),
  JWT_EXPIRES_IN: z.string().default('24h'),
  JWT_ISSUER: z.string().default('qubsitu'),
  JWT_AUDIENCE: z.string().default('qubsitu-frontend'),
  BCRYPT_SALT_ROUNDS: z
    .string()
    .default('10')
    .transform((val, ctx) => {
      const num = Number(val)
      if (!Number.isInteger(num) || num < 4 || num > 31) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'BCRYPT_SALT_ROUNDS must be an integer between 4 and 31',
        })
        return z.NEVER
      }
      return num
    }),
  CORS_ORIGIN: z.string(),
})

type Env = z.infer<typeof envSchema>

let cachedEnv: Env | null = null

export function loadEnv(): Env {
  if (cachedEnv) return cachedEnv

  const result = envSchema.safeParse(process.env)
  if (!result.success) {
    const missing = Object.keys(result.error.flatten().fieldErrors)
    throw new Error(
      `Missing or invalid required environment variables: ${missing.join(', ')}. ` +
        'Copy .env.example to .env and fill in the required values.',
    )
  }

  cachedEnv = result.data
  return cachedEnv
}

export function getEnv(): Env {
  return cachedEnv ?? loadEnv()
}
