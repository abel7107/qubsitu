import jwt from 'jsonwebtoken'
import type { StringValue } from 'ms'
import type { JwtPayload } from 'jsonwebtoken'
import { getEnv } from './env'

const { sign, verify } = jwt

const JWT_ALGORITHM = 'HS256'

interface TokenPayload {
  userId: string
  email: string
  role: string
  tokenVersion: number
}

export function signAccessToken(payload: TokenPayload): string {
  const env = getEnv()
  return sign(
    { sub: payload.userId, email: payload.email, role: payload.role, tokenVersion: payload.tokenVersion },
    env.JWT_SECRET,
    {
      algorithm: JWT_ALGORITHM,
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
      expiresIn: env.JWT_EXPIRES_IN as StringValue,
      subject: payload.userId,
    },
  )
}

export interface VerifiedToken extends JwtPayload {
  sub: string
  email: string
  role: string
  tokenVersion: number
}

export function verifyAccessToken(token: string): VerifiedToken | null {
  const env = getEnv()
  try {
    const decoded = verify(token, env.JWT_SECRET, {
      algorithms: [JWT_ALGORITHM],
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
    }) as VerifiedToken
    return decoded
  } catch {
    return null
  }
}

export function extractTokenFromHeader(authHeader: string | undefined): string | null {
  if (!authHeader) return null
  const parts = authHeader.split(' ')
  if (parts.length !== 2 || parts[0] !== 'Bearer') return null
  return parts[1]
}
